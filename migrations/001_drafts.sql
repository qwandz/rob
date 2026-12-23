BEGIN;
CREATE TABLE rob_owners (id uuid PRIMARY KEY);
CREATE TABLE rob_batches (
 id uuid PRIMARY KEY, owner_id uuid NOT NULL REFERENCES rob_owners,
 created_at timestamptz NOT NULL DEFAULT now(),
 budget_cents integer NOT NULL DEFAULT 0 CHECK (budget_cents = 0)
);
CREATE TABLE rob_drafts (
 batch_id uuid REFERENCES rob_batches ON DELETE CASCADE,
 card_index integer CHECK (card_index >= 0),
 concept text NOT NULL, storyboard jsonb NOT NULL,
 PRIMARY KEY (batch_id, card_index)
);
COMMIT;
