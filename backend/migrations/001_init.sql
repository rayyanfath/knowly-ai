-- Knowly AI initial schema. {{EMBEDDING_DIM}} is substituted by app.db.migrate.
-- Changing the embedding model/dimension later requires a new migration and re-indexing.

CREATE EXTENSION IF NOT EXISTS vector;

CREATE TABLE users (
    id             uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    email          text NOT NULL UNIQUE CHECK (email = lower(email)),
    password_hash  text NOT NULL,
    token_version  integer NOT NULL DEFAULT 0,
    created_at     timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE documents (
    id               uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id          uuid NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    filename         text NOT NULL,
    storage_key      text NOT NULL UNIQUE,
    status           text NOT NULL CHECK (status IN ('uploading', 'processing', 'ready', 'failed')),
    size_bytes       bigint NOT NULL,
    page_count       integer,
    chunk_count      integer NOT NULL DEFAULT 0,
    error_message    text,
    embedding_model  text,
    embedding_dim    integer,
    created_at       timestamptz NOT NULL DEFAULT now(),
    updated_at       timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX documents_user_created_idx ON documents (user_id, created_at DESC);
CREATE INDEX documents_status_updated_idx ON documents (status, updated_at);

CREATE TABLE document_chunks (
    id           uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    document_id  uuid NOT NULL REFERENCES documents(id) ON DELETE CASCADE,
    user_id      uuid NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    chunk_index  integer NOT NULL,
    page_number  integer NOT NULL CHECK (page_number >= 1),
    content      text NOT NULL,
    embedding    vector({{EMBEDDING_DIM}}) NOT NULL,
    created_at   timestamptz NOT NULL DEFAULT now(),
    UNIQUE (document_id, chunk_index)
);
CREATE INDEX document_chunks_user_idx ON document_chunks (user_id);
-- No ANN (HNSW/IVFFlat) index yet: exact search is fine at MVP scale. Add one after
-- measuring retrieval quality and latency (see design.md section 11).

CREATE TABLE chat_sessions (
    id           uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id      uuid NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    document_id  uuid NOT NULL REFERENCES documents(id) ON DELETE CASCADE,
    title        text NOT NULL,
    created_at   timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX chat_sessions_user_created_idx ON chat_sessions (user_id, created_at DESC);
CREATE INDEX chat_sessions_document_idx ON chat_sessions (document_id);

CREATE TABLE chat_messages (
    id          uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    seq         bigint GENERATED ALWAYS AS IDENTITY,
    session_id  uuid NOT NULL REFERENCES chat_sessions(id) ON DELETE CASCADE,
    role        text NOT NULL CHECK (role IN ('user', 'assistant')),
    content     text NOT NULL,
    citations   jsonb NOT NULL DEFAULT '[]'::jsonb,
    created_at  timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX chat_messages_session_seq_idx ON chat_messages (session_id, seq);
