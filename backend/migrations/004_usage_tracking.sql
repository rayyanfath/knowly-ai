-- Usage tracking for daily/monthly quota enforcement

CREATE TABLE IF NOT EXISTS usage_tracking (
    id             uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id        uuid NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    date           date NOT NULL DEFAULT CURRENT_DATE,
    questions_used integer NOT NULL DEFAULT 0,
    uploads_used   integer NOT NULL DEFAULT 0,
    UNIQUE (user_id, date)
);

CREATE INDEX IF NOT EXISTS usage_tracking_user_date_idx ON usage_tracking (user_id, date DESC);
