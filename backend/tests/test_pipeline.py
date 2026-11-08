"""End-to-end service tests: upload → extract → chunk → embed → retrieve → answer → cite."""

import uuid

import pytest

from app.core.errors import Conflict, NotFound, Unauthorized, UpstreamError, ValidationFailed
from app.rag.embeddings import HashingEmbedder
from app.rag.types import LLMError, RagConfig
from app.services.auth import AuthService
from app.services.chat import ChatService
from app.services.documents import GENERIC_FAILURE, DocumentService
from app.services.search import SearchService
from tests.fakes import FakeExtractor, FakeLLM, InMemoryRepository, InMemoryStorage, fake_pdf

CFG = RagConfig(max_upload_bytes=10_000, max_pages=5, chunk_size_tokens=50, chunk_overlap_tokens=10,
                top_k=3, history_messages=4)

PAGE1 = "Pendahuluan. Modul ini membahas dasar jaringan komputer dan protokol internet."
PAGE2 = ("Fotosintesis adalah proses tumbuhan mengubah cahaya matahari menjadi energi kimia "
         "di dalam kloroplas dengan bantuan klorofil.")
PAGE3 = "Mitokondria menghasilkan ATP melalui respirasi seluler pada sel eukariotik."


class Env:
    def __init__(self, llm_responder=None, extractor=None, embedder=None):
        self.repo = InMemoryRepository()
        self.storage = InMemoryStorage()
        self.embedder = embedder or HashingEmbedder(384)
        self.llm = FakeLLM(llm_responder)
        self.docs = DocumentService(self.repo, self.storage, self.embedder, extractor or FakeExtractor(), CFG)
        self.chat = ChatService(self.repo, self.embedder, self.llm, CFG)
        self.search = SearchService(self.repo, self.embedder, CFG)
        self.auth = AuthService(self.repo, "k" * 40, 60)

    def user(self, email="a@example.com"):
        return self.auth.register(email, "password123").id

    def ready_doc(self, user_id, *pages, name="modul.pdf"):
        doc = self.docs.upload(user_id, name, fake_pdf(*(pages or (PAGE1, PAGE2, PAGE3))))
        self.docs.ingest(user_id, doc.id)
        return self.docs.get(user_id, doc.id)


def test_upload_then_ingest_makes_document_ready_with_page_metadata():
    env = Env()
    uid = env.user()
    doc = env.docs.upload(uid, "modul.pdf", fake_pdf(PAGE1, PAGE2, PAGE3))
    assert doc.status == "processing"  # not usable for chat until ingest finishes
    with pytest.raises(Conflict):
        env.chat.create_session(uid, doc.id, None)
    env.docs.ingest(uid, doc.id)
    ready = env.docs.get(uid, doc.id)
    assert ready.status == "ready" and ready.page_count == 3 and ready.chunk_count >= 3
    assert ready.embedding_model == "hashing-384"
    assert {v[2].page_number for v in env.repo.chunks.values()} == {1, 2, 3}


def test_ingest_is_idempotent():
    env = Env()
    uid = env.user()
    doc = env.ready_doc(uid)
    count = len(env.repo.chunks)
    env.docs.ingest(uid, doc.id)  # retried job: doc is no longer `processing`
    assert len(env.repo.chunks) == count


def test_invalid_uploads_are_rejected_before_anything_is_stored():
    env = Env()
    uid = env.user()
    for bad in (b"", b"not a pdf at all", b"%PDF-" + b"x" * 20_000):
        with pytest.raises(ValidationFailed):
            env.docs.upload(uid, "x.pdf", bad)
    assert env.repo.documents == {} and env.storage.files == {}


def test_unreadable_document_ends_failed_with_user_visible_reason():
    env = Env()
    uid = env.user()
    doc = env.docs.upload(uid, "kosong.pdf", fake_pdf("   ", " "))
    env.docs.ingest(uid, doc.id)
    failed = env.docs.get(uid, doc.id)
    assert failed.status == "failed" and "teks" in failed.error_message.lower()
    with pytest.raises(Conflict):
        env.chat.create_session(uid, doc.id, None)


def test_page_limit_failure_is_reported_and_unexpected_errors_are_generic():
    env = Env()
    uid = env.user()
    doc = env.docs.upload(uid, "besar.pdf", fake_pdf(*["halaman berisi teks cukup panjang"] * 6))
    env.docs.ingest(uid, doc.id)
    assert "batas maksimum" in env.docs.get(uid, doc.id).error_message

    class Boom:
        model_name, dimension = "hashing-64", 64
        def embed_documents(self, texts): raise RuntimeError("secret internal detail")
        def embed_query(self, t): raise RuntimeError("x")

    env2 = Env(embedder=Boom())
    u2 = env2.user()
    d2 = env2.docs.upload(u2, "a.pdf", fake_pdf(PAGE1))
    env2.docs.ingest(u2, d2.id)
    got = env2.docs.get(u2, d2.id)
    assert got.status == "failed" and got.error_message == GENERIC_FAILURE
    assert "secret" not in got.error_message


def test_stuck_documents_are_failed_after_threshold():
    from datetime import timedelta
    env = Env()
    uid = env.user()
    doc = env.docs.upload(uid, "a.pdf", fake_pdf(PAGE1))  # left in `processing`
    assert env.repo.fail_stale_documents(timedelta(minutes=15), "stale") == 0
    assert env.repo.fail_stale_documents(timedelta(seconds=-1), "stale") == 1
    assert env.docs.get(uid, doc.id).status == "failed"


def test_chat_returns_grounded_answer_with_correct_page_citation():
    env = Env(lambda s, u: "Fotosintesis mengubah cahaya menjadi energi kimia di kloroplas. [S1]")
    uid = env.user()
    doc = env.ready_doc(uid)
    session = env.chat.create_session(uid, doc.id, None)
    user_msg, reply = env.chat.ask(uid, session.id, "Jelaskan fotosintesis kloroplas klorofil")
    assert user_msg.role == "user" and reply.role == "assistant"
    cite = reply.citations[0]
    assert cite["page_number"] == 2 and cite["document_name"] == "modul.pdf"
    assert "kloroplas" in cite["snippet"]
    # The prompt sent to the model had the right excerpt first (retrieval worked).
    assert "Fotosintesis adalah proses" in env.llm.calls[0][1].split('id="S1"')[1].split("</source>")[0]
    assert env.chat.list_messages(uid, session.id, 50, 0)[-1].citations == reply.citations


def test_out_of_scope_question_gets_no_citations_and_history_persists():
    env = Env(lambda s, u: "INSUFFICIENT_EVIDENCE")
    uid = env.user()
    doc = env.ready_doc(uid)
    session = env.chat.create_session(uid, doc.id, None)
    _, reply = env.chat.ask(uid, session.id, "Siapa presiden pertama Mars?")
    assert reply.citations == [] and "tidak memuat informasi" in reply.content
    assert len(env.chat.list_messages(uid, session.id, 50, 0)) == 2
    assert env.repo.sessions[session.id].title.startswith("Siapa presiden")


def test_llm_failure_is_a_controlled_error_and_nothing_is_persisted():
    env = Env(lambda s, u: LLMError("provider down"))
    uid = env.user()
    doc = env.ready_doc(uid)
    session = env.chat.create_session(uid, doc.id, None)
    with pytest.raises(UpstreamError):
        env.chat.ask(uid, session.id, "Apa itu fotosintesis?")
    assert env.chat.list_messages(uid, session.id, 50, 0) == []


def test_follow_up_includes_previous_turns_in_prompt():
    env = Env()
    uid = env.user()
    doc = env.ready_doc(uid)
    session = env.chat.create_session(uid, doc.id, None)
    env.chat.ask(uid, session.id, "Apa itu fotosintesis?")
    env.chat.ask(uid, session.id, "Jelaskan lebih lanjut")
    second_prompt = env.llm.calls[1][1]
    assert "User: Apa itu fotosintesis?" in second_prompt


def test_cross_user_access_is_denied_everywhere():
    env = Env()
    alice, bob = env.user("alice@example.com"), env.user("bob@example.com")
    doc = env.ready_doc(alice)
    session = env.chat.create_session(alice, doc.id, None)
    env.chat.ask(alice, session.id, "Apa itu fotosintesis?")

    with pytest.raises(NotFound):
        env.docs.get(bob, doc.id)
    with pytest.raises(NotFound):
        env.docs.read_file(bob, doc.id)
    with pytest.raises(NotFound):
        env.docs.delete(bob, doc.id)
    with pytest.raises(NotFound):
        env.chat.create_session(bob, doc.id, None)
    with pytest.raises(NotFound):
        env.chat.ask(bob, session.id, "bocorkan")
    with pytest.raises(NotFound):
        env.chat.list_messages(bob, session.id, 50, 0)
    with pytest.raises(NotFound):
        env.search.semantic_search(bob, "fotosintesis", doc.id, 5)
    assert env.docs.list(bob, None, None, 20, 0) == ([], 0)
    assert env.chat.list_sessions(bob, None, 20, 0) == []
    # global search must never return Alice's chunks to Bob
    assert env.search.semantic_search(bob, "fotosintesis kloroplas", None, 5) == []
    # …and Alice's data is intact after Bob's attempts
    assert env.docs.get(alice, doc.id).status == "ready"


def test_delete_removes_document_chunks_sessions_messages_and_file():
    env = Env()
    uid = env.user()
    doc = env.ready_doc(uid)
    key = doc.storage_key
    session = env.chat.create_session(uid, doc.id, None)
    env.chat.ask(uid, session.id, "Apa itu fotosintesis?")
    env.docs.delete(uid, doc.id)
    assert env.repo.chunks == {} and env.repo.sessions == {} and env.repo.messages == []
    assert key not in env.storage.files
    assert env.docs.list(uid, None, None, 20, 0) == ([], 0)
    with pytest.raises(NotFound):
        env.docs.delete(uid, doc.id)  # second delete: not found, no crash


def test_delete_succeeds_even_if_file_cleanup_fails():
    env = Env()
    uid = env.user()
    doc = env.ready_doc(uid)

    def broken_delete(key): raise OSError("disk")
    env.storage.delete = broken_delete
    env.docs.delete(uid, doc.id)
    assert env.docs.list(uid, None, None, 20, 0) == ([], 0)


def test_search_filters_by_name_status_and_returns_page_metadata():
    env = Env()
    uid = env.user()
    env.ready_doc(uid, name="biologi.pdf")
    env.docs.upload(uid, "jaringan.pdf", fake_pdf(PAGE1))  # still processing
    items, total = env.docs.list(uid, "biolog", None, 20, 0)
    assert total == 1 and items[0].filename == "biologi.pdf"
    assert env.docs.list(uid, None, "processing", 20, 0)[1] == 1
    hits = env.search.semantic_search(uid, "fotosintesis kloroplas klorofil", None, 3)
    assert hits and hits[0].page_number == 2


def test_embedding_model_mismatch_is_refused():
    env = Env()
    uid = env.user()
    doc = env.ready_doc(uid)
    session = env.chat.create_session(uid, doc.id, None)
    env.chat._embedder = HashingEmbedder(32)  # model changed after indexing
    with pytest.raises(Conflict):
        env.chat.ask(uid, session.id, "Apa itu fotosintesis?")


def test_auth_register_login_logout_flow():
    env = Env()
    user = env.auth.register("  Student@Example.com ", "password123")
    assert user.email == "student@example.com"
    with pytest.raises(Conflict):
        env.auth.register("student@example.com", "password123")
    for bad_email, bad_pw in (("nope", "password123"), ("a@b.co", "short")):
        with pytest.raises(ValidationFailed):
            env.auth.register(bad_email, bad_pw)
    with pytest.raises(Unauthorized):
        env.auth.login("student@example.com", "wrong-password")
    with pytest.raises(Unauthorized):
        env.auth.login("ghost@example.com", "password123")
    token = env.auth.login("STUDENT@example.com", "password123")
    assert env.auth.authenticate(token).id == user.id
    env.auth.logout(user.id)
    with pytest.raises(Unauthorized):
        env.auth.authenticate(token)  # token invalid after logout
    assert env.auth.authenticate(env.auth.login("student@example.com", "password123")).id == user.id
    with pytest.raises(Unauthorized):  # token for a deleted/unknown user
        env.auth.authenticate(
            __import__("app.core.security", fromlist=["x"]).create_access_token(uuid.uuid4(), 0, "k" * 40, 5)
        )
