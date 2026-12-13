import {modules} from '../catalog.js';
import {scope} from '../security/policy.js';
const money=value=>{const n=BigInt(value||0);return `INR ${n/100n}.${String(n%100n).padStart(2,'0')}`;};
const specs={
 finance:{kind:'branch',sql:`SELECT i.reference AS id,i.reference AS name,i.status,i.total_minor AS amount FROM invoices i`,alias:'i'},
 procurement:{kind:'department',sql:`SELECT p.reference AS id,v.name,p.status,p.total_minor AS amount FROM purchase_orders p JOIN vendors v ON v.org_id=p.org_id AND v.id=p.vendor_id`,alias:'p'},
 sales:{kind:'department',sql:`SELECT s.reference AS id,c.name,s.status,s.total_minor AS amount FROM sales_orders s JOIN customers c ON c.org_id=s.org_id AND c.id=s.customer_id`,alias:'s'},
 vendors:{kind:'branch',sql:`SELECT v.code AS id,v.name,v.status,'Vendor' AS detail FROM vendors v`,alias:'v'},
 approvals:{kind:'department',sql:`SELECT a.id::text AS id,p.reference AS name,a.status,p.total_minor AS amount FROM approvals a JOIN purchase_orders p ON p.org_id=a.org_id AND p.id=a.purchase_order_id`,alias:'p'},
 inventory:{kind:'warehouse',sql:`SELECT p.sku AS id,p.name,CASE WHEN sum(s.quantity_delta)<20 THEN 'LOW STOCK' ELSE 'AVAILABLE' END AS status,sum(s.quantity_delta)::text||' units' AS detail FROM stock_movements s JOIN products p ON p.org_id=s.org_id AND p.id=s.product_id`,alias:'s',group:' GROUP BY p.sku,p.name'},
 executive:{kind:'department',sql:`SELECT p.reference AS id,v.name,p.status,p.total_minor AS amount FROM purchase_orders p JOIN vendors v ON v.org_id=p.org_id AND v.id=p.vendor_id`,alias:'p'}
};
export async function dashboard(db,actor,module){const spec=specs[module];const s=scope(actor,spec.alias,spec.kind);const {rows}=await db.query(`${spec.sql} WHERE ${s.where}${spec.group||''} ORDER BY id LIMIT 100`,s.values);const result=rows.map(({id,name,status,detail,amount})=>({id,name,status,detail:amount==null?detail:money(amount)}));return {title:modules[module].title,metrics:[{label:'Displayed records',value:String(result.length)},{label:'Pending in view',value:String(result.filter(r=>r.status==='PENDING').length)},{label:'Scope',value:actor.role==='admin'?'Organization':'Assigned access'}],rows:result};}
