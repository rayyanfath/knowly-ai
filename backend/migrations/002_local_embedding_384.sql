-- Knowly AI: Adjust embedding vector dimension.
-- {{EMBEDDING_DIM}} is substituted dynamically by app.db.migrate.

ALTER TABLE document_chunks ALTER COLUMN embedding TYPE vector({{EMBEDDING_DIM}});
