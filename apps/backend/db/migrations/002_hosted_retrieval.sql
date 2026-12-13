CREATE TABLE knowledge_hosted_chunks (
 org_id uuid NOT NULL, document_id uuid NOT NULL, ordinal integer NOT NULL,
 document_version integer NOT NULL, embedding_version text NOT NULL,
 content_digest text NOT NULL, embedding vector(768) NOT NULL,
 PRIMARY KEY(org_id,document_id,ordinal,embedding_version),
 FOREIGN KEY(org_id,document_id,ordinal) REFERENCES knowledge_chunks(org_id,document_id,ordinal) ON DELETE CASCADE
);
CREATE INDEX hosted_document_scope ON knowledge_hosted_chunks(org_id,document_id,embedding_version);
CREATE INDEX invoice_report_scope ON invoices(org_id,branch_id,status);
CREATE INDEX purchase_report_scope ON purchase_orders(org_id,branch_id,department_id,status);
CREATE INDEX sales_report_scope ON sales_orders(org_id,branch_id,department_id,status);
CREATE INDEX stock_report_scope ON stock_movements(org_id,warehouse_id,product_id);
