CREATE INDEX IF NOT EXISTS workflow_outbox_due_idx ON workflow_outbox(next_at,org_id,id) WHERE status='PENDING';
CREATE TABLE workflow_worker_events (
 id uuid PRIMARY KEY DEFAULT gen_random_uuid(), org_id uuid NOT NULL, outbox_id uuid NOT NULL,
 action text NOT NULL CHECK(action IN ('DELIVERED','PENDING','FAILED','REQUEUED')),
 attempts integer NOT NULL CHECK(attempts BETWEEN 0 AND 3), reason text NOT NULL,
 created_at timestamptz NOT NULL DEFAULT now(),
 FOREIGN KEY(org_id,outbox_id) REFERENCES workflow_outbox(org_id,id)
);
CREATE INDEX workflow_worker_events_scope_idx ON workflow_worker_events(org_id,outbox_id,created_at);
