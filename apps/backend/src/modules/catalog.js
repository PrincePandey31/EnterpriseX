export const roles = {
  admin: ['executive','finance','procurement','inventory','sales','vendors','approvals'],
  finance: ['finance','approvals'], procurement: ['procurement','vendors','approvals'],
  warehouse: ['inventory'], sales: ['sales'], manager: ['executive','approvals','procurement','sales']
};
const make = (title, metrics, rows) => ({title, metrics: metrics.map(([label,value])=>({label,value})), rows: rows.map(([id,name,status,detail])=>({id,name,status,detail}))});
export const modules = {
 executive: make('Executive overview',[['Purchase pipeline','₹84,000'],['Sales pipeline','₹1,26,000'],['Open approvals','2']], [['EX-001','December operating review','In review','Synthetic overview; not posted ledger balances']]),
 finance: make('Finance',[['Invoice value','₹42,000'],['Paid invoices','₹18,000'],['Pending reconciliation','1']], [['INV-001','Office supplies invoice','Pending','₹24,000'],['INV-002','Equipment invoice','Paid','₹18,000']]),
 procurement: make('Procurement',[['Purchase orders','3'],['Open order value','₹84,000'],['Awaiting approval','2']], [['PO-001','Office supplies','Pending','₹24,000'],['PO-002','IT equipment','Approved','₹36,000'],['PO-003','Packaging supplies','Pending','₹24,000']]),
 inventory: make('Inventory',[['Products','3'],['Units on hand','235'],['Low stock items','1']], [['SKU-001','Paper cartons','Available','120 units'],['SKU-002','USB keyboards','Low stock','15 units'],['SKU-003','Packaging tape','Available','100 units']]),
 sales: make('Sales',[['Sales orders','2'],['Order value','₹1,26,000'],['Open orders','1']], [['SO-001','Northwind demo customer','Confirmed','₹72,000'],['SO-002','BluePeak demo customer','Pending','₹54,000']]),
 vendors: make('Vendors',[['Active vendors','2'],['Pending review','1'],['Total vendors','3']], [['V-001','Atlas Office Supply','Active','Office materials'],['V-002','Metro IT Trading','Active','IT equipment'],['V-003','GreenPack Demo','Pending','Packaging']]),
 approvals: make('Approvals',[['Pending requests','2'],['Approved requests','1'],['Rejected requests','0']], [['AP-001','Purchase order PO-001','Pending','Manager review'],['AP-002','Purchase order PO-003','Pending','Manager review'],['AP-003','Purchase order PO-002','Approved','Synthetic approval record']])
};
export function allowed(role, module) { return Object.hasOwn(roles, role) && roles[role].includes(module); }
export function contextFor(role,module) { return allowed(role,module) ? modules[module].rows : []; }
