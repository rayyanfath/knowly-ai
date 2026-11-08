-- Row Level Security (RLS) policies for Knowly AI.
-- Defense-in-depth: Even if application-level queries have a bug, the database enforces
-- tenant isolation based on the session variable `app.current_user_id`.

-- 1. Enable RLS on user-scoped tables
ALTER TABLE documents ENABLE ROW LEVEL SECURITY;
ALTER TABLE document_chunks ENABLE ROW LEVEL SECURITY;
ALTER TABLE chat_sessions ENABLE ROW LEVEL SECURITY;
ALTER TABLE chat_messages ENABLE ROW LEVEL SECURITY;

-- 2. Define policies for documents (Deny by default; allow only matching user_id)
DROP POLICY IF EXISTS documents_tenant_isolation ON documents;
CREATE POLICY documents_tenant_isolation ON documents
    FOR ALL
    USING (user_id = NULLIF(current_setting('app.current_user_id', true), '')::uuid)
    WITH CHECK (user_id = NULLIF(current_setting('app.current_user_id', true), '')::uuid);

-- 3. Define policies for document_chunks
DROP POLICY IF EXISTS chunks_tenant_isolation ON document_chunks;
CREATE POLICY chunks_tenant_isolation ON document_chunks
    FOR ALL
    USING (user_id = NULLIF(current_setting('app.current_user_id', true), '')::uuid)
    WITH CHECK (user_id = NULLIF(current_setting('app.current_user_id', true), '')::uuid);

-- 4. Define policies for chat_sessions
DROP POLICY IF EXISTS sessions_tenant_isolation ON chat_sessions;
CREATE POLICY sessions_tenant_isolation ON chat_sessions
    FOR ALL
    USING (user_id = NULLIF(current_setting('app.current_user_id', true), '')::uuid)
    WITH CHECK (user_id = NULLIF(current_setting('app.current_user_id', true), '')::uuid);

-- 5. Define policies for chat_messages (via session ownership)
DROP POLICY IF EXISTS messages_tenant_isolation ON chat_messages;
CREATE POLICY messages_tenant_isolation ON chat_messages
    FOR ALL
    USING (
        EXISTS (
            SELECT 1 FROM chat_sessions s
            WHERE s.id = chat_messages.session_id
              AND s.user_id = NULLIF(current_setting('app.current_user_id', true), '')::uuid
        )
    )
    WITH CHECK (
        EXISTS (
            SELECT 1 FROM chat_sessions s
            WHERE s.id = chat_messages.session_id
              AND s.user_id = NULLIF(current_setting('app.current_user_id', true), '')::uuid
        )
    );
