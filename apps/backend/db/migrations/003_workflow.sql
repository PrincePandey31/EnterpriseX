-- Preserve previously applied migrations; extend stock valuation and enforce one full receipt/invoice/payment.
ALTER TABLE stock_movements ADD COLUMN value_delta_minor bigint;
UPDATE stock_movements SET value_delta_minor=quantity_delta::bigint*unit_minor;
ALTER TABLE stock_movements ALTER COLUMN value_delta_minor SET NOT NULL;
ALTER TABLE stock_movements ADD CHECK ((quantity_delta>0 AND value_delta_minor>=0) OR (quantity_delta<0 AND value_delta_minor<=0));
CREATE FUNCTION default_stock_value() RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN IF NEW.value_delta_minor IS NULL THEN NEW.value_delta_minor=NEW.quantity_delta::bigint*NEW.unit_minor; END IF; RETURN NEW; END $$;
CREATE TRIGGER stock_value_default BEFORE INSERT ON stock_movements FOR EACH ROW EXECUTE FUNCTION default_stock_value();
CREATE UNIQUE INDEX full_receipt_per_order ON goods_receipts(org_id,order_id);
CREATE UNIQUE INDEX purchase_invoice_once ON invoices(org_id,purchase_order_id) WHERE purchase_order_id IS NOT NULL;
CREATE UNIQUE INDEX sales_invoice_once ON invoices(org_id,sales_order_id) WHERE sales_order_id IS NOT NULL;
CREATE UNIQUE INDEX posted_payment_once ON payments(org_id,invoice_id) WHERE status='POSTED';
-- Additional accounts for receipt accrual and credit sales.
INSERT INTO accounts(org_id,id,code,name,kind)
SELECT id,gen_random_uuid(),'2100','Goods received not invoiced','LIABILITY' FROM organizations ON CONFLICT(org_id,code) DO NOTHING;
INSERT INTO accounts(org_id,id,code,name,kind)
SELECT id,gen_random_uuid(),'1100','Accounts receivable','ASSET' FROM organizations ON CONFLICT(org_id,code) DO NOTHING;
CREATE TABLE workflow_requests (
 org_id uuid NOT NULL, user_id uuid NOT NULL, request_key uuid NOT NULL,
 fingerprint text NOT NULL, result jsonb, created_at timestamptz NOT NULL DEFAULT now(),
 PRIMARY KEY(org_id,user_id,request_key), FOREIGN KEY(user_id,org_id) REFERENCES memberships
);
CREATE TABLE workflow_outbox (
 org_id uuid NOT NULL REFERENCES organizations, id uuid NOT NULL, branch_id uuid NOT NULL,
 source_key text NOT NULL, kind text NOT NULL CHECK(kind IN ('EMAIL_MOCK','VENDOR_MOCK')),
 payload jsonb NOT NULL, status text NOT NULL DEFAULT 'PENDING' CHECK(status IN ('PENDING','DELIVERED','FAILED')),
 attempts integer NOT NULL DEFAULT 0 CHECK(attempts BETWEEN 0 AND 3), next_at timestamptz NOT NULL DEFAULT now(),
 created_at timestamptz NOT NULL DEFAULT now(), PRIMARY KEY(org_id,id), UNIQUE(org_id,source_key), FOREIGN KEY(org_id,branch_id) REFERENCES branches
);
CREATE TABLE workflow_agent_runs (
 org_id uuid NOT NULL, id uuid NOT NULL, user_id uuid NOT NULL, branch_id uuid NOT NULL,
 order_id uuid NOT NULL, state text NOT NULL CHECK(state IN ('AWAITING_APPROVAL','COMPLETED','FAILED','REJECTED')),
 proposal jsonb NOT NULL, result jsonb, approved_by uuid REFERENCES users, created_at timestamptz NOT NULL DEFAULT now(),
 PRIMARY KEY(org_id,id), FOREIGN KEY(user_id,org_id) REFERENCES memberships, FOREIGN KEY(org_id,branch_id) REFERENCES branches,
 FOREIGN KEY(org_id,order_id) REFERENCES purchase_orders
);
CREATE TABLE workflow_documents (
 org_id uuid NOT NULL, id uuid NOT NULL, user_id uuid NOT NULL, branch_id uuid NOT NULL,
 title text NOT NULL, content text NOT NULL, digest text NOT NULL, created_at timestamptz NOT NULL DEFAULT now(),
 PRIMARY KEY(org_id,id), UNIQUE(org_id,user_id,digest), FOREIGN KEY(user_id,org_id) REFERENCES memberships, FOREIGN KEY(org_id,branch_id) REFERENCES branches
);
CREATE FUNCTION workflow_default_accounts() RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN
 INSERT INTO accounts(org_id,id,code,name,kind) VALUES(NEW.id,gen_random_uuid(),'2100','Goods received not invoiced','LIABILITY'),(NEW.id,gen_random_uuid(),'1100','Accounts receivable','ASSET') ON CONFLICT(org_id,code) DO NOTHING;
 RETURN NEW;
END $$;
CREATE TRIGGER workflow_org_accounts AFTER INSERT ON organizations FOR EACH ROW EXECUTE FUNCTION workflow_default_accounts();
