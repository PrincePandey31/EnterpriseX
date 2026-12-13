export class WorkflowError extends Error {
 constructor(code,status=409){super(code);this.status=status;this.code=code;}
}
export const reject=(code,status)=>{throw new WorkflowError(code,status);};
export const requireRole=(actor,roles)=>{if(!actor||!['admin',...roles].includes(actor.role))reject('FORBIDDEN',403);};
export function assertScope(actor,row,kind){
 if(!row||actor.org_id!==row.org_id)reject('NOT_FOUND',404);
 if(actor.role==='admin')return;
 if(actor.branch_id!==row.branch_id||(kind==='department'&&actor.department_id!==row.department_id)||(kind==='warehouse'&&actor.warehouse_id!==row.warehouse_id))reject('NOT_FOUND',404);
}
export function lineTotal(lines){
 if(!lines.length)reject('EMPTY_ORDER');
 let total=0n;const seen=new Set();
 for(const row of lines){if(!Number.isSafeInteger(row.quantity)||row.quantity<=0||BigInt(row.unit_minor)<0n||seen.has(row.product_id))reject('INVALID_ORDER_LINES');seen.add(row.product_id);total+=BigInt(row.quantity)*BigInt(row.unit_minor);}
 if(total<=0n||total>9223372036854775807n)reject('ORDER_VALUE_RANGE');return total;
}
export function issueCost(quantity,available,value){
 const q=BigInt(quantity),a=BigInt(available),v=BigInt(value);
 if(q<=0n||a<q)reject('INSUFFICIENT_STOCK');if(v<0n)reject('INVALID_STOCK_VALUE');
 return q===a?v:(v*q+a/2n)/a;
}
export function checkMatch(order,lines,receiptLines,amount){
 if(lineTotal(lines)!==BigInt(order.total_minor)||BigInt(amount)!==BigInt(order.total_minor))reject('INVOICE_AMOUNT_MISMATCH');
 const received=new Map(receiptLines.map(l=>[l.product_id,l.quantity]));
 if(received.size!==receiptLines.length||received.size!==lines.length||lines.some(l=>received.get(l.product_id)!==l.quantity))reject('RECEIPT_MISMATCH');
}
export function nextRetry(attempts,failed){return failed?(attempts>=3?'FAILED':'PENDING'):'DELIVERED';}
export function agentTransition(state,decision){if(state!=='AWAITING_APPROVAL')reject('AGENT_ALREADY_DECIDED');return decision==='approve'?'COMPLETED':decision==='reject'?'REJECTED':reject('INVALID_DECISION',400);}
