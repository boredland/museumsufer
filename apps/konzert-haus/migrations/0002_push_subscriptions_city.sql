-- City whose digest a subscription receives. Rows from before this column
-- always linked to Frankfurt, so they stay there.
ALTER TABLE push_subscriptions ADD COLUMN city TEXT NOT NULL DEFAULT 'frankfurt';
