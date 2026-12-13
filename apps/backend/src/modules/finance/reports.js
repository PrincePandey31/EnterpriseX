import {scope} from '../security/policy.js';
import {processing} from './client.js';
const specs={finance:['invoices','branch'],procurement:['purchase_orders','department'],sales:['sales_orders','department'],inventory:['stock_movements','warehouse']};
export async function metrics(db,actor,module){
 const [table,kind]=specs[module];const s=scope(actor,'r',kind);
 const sql=module==='inventory'?`SELECT CASE WHEN qty<20 THEN 'LOW' ELSE 'AVAILABLE' END status,count(*)::text count,0::text amount_minor FROM (SELECT sum(quantity_delta) qty FROM stock_movements r WHERE ${s.where} GROUP BY warehouse_id,product_id) x GROUP BY 1`:`SELECT status,count(*)::text count,COALESCE(sum(total_minor),0)::text amount_minor FROM ${table} r WHERE ${s.where} GROUP BY status`;
 const {rows}=await db.query(sql,s.values);const clean=rows.map(r=>({status:r.status,count:Number(r.count),amount_minor:Number(r.amount_minor)}));if(clean.some(r=>!Number.isSafeInteger(r.amount_minor)||!Number.isSafeInteger(r.count))||!Number.isSafeInteger(clean.reduce((n,r)=>n+r.amount_minor,0)))throw new Error('REPORT_RANGE');return clean;
}
export async function businessReport(db,actor,module){return processing('/v1/report',{module,rows:await metrics(db,actor,module)});}
export function reportCsv(data){return ['status,count,amount_minor',...data.rows.map(r=>`${r.status},${r.count},${r.amount_minor}`)].join('\n')+'\n';}
