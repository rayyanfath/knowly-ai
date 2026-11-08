-- Migration 003_subscriptions.sql
-- Adds subscription tier, credit quota tracking, and billing invoice logs

ALTER TABLE users 
ADD COLUMN IF NOT EXISTS tier text NOT NULL DEFAULT 'free' CHECK (tier IN ('free', 'pro', 'unlimited')),
ADD COLUMN IF NOT EXISTS credits_balance integer NOT NULL DEFAULT 50 CHECK (credits_balance >= 0),
ADD COLUMN IF NOT EXISTS credits_total integer NOT NULL DEFAULT 50 CHECK (credits_total >= 0),
ADD COLUMN IF NOT EXISTS subscription_status text NOT NULL DEFAULT 'active' CHECK (subscription_status IN ('active', 'past_due', 'canceled', 'expired')),
ADD COLUMN IF NOT EXISTS subscription_period_end timestamptz;

-- Subscription Invoices Table for Auditing & Billing History
CREATE TABLE IF NOT EXISTS subscription_invoices (
    id             uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id        uuid NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    tier           text NOT NULL CHECK (tier IN ('free', 'pro', 'unlimited')),
    amount         integer NOT NULL CHECK (amount >= 0),
    currency       text NOT NULL DEFAULT 'IDR',
    billing_cycle  text NOT NULL DEFAULT 'monthly' CHECK (billing_cycle IN ('monthly', 'yearly')),
    status         text NOT NULL DEFAULT 'paid' CHECK (status IN ('pending', 'paid', 'failed')),
    created_at     timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS subscription_invoices_user_idx ON subscription_invoices (user_id, created_at DESC);
