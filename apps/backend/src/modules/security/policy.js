import {roles} from '../catalog.js';
export function allowedModule(actor,module){return !!actor && Object.hasOwn(roles,actor.role) && roles[actor.role].includes(module);}
export function canApprove(actor,order){return !!actor && actor.org_id===order.org_id && (actor.role==='admin'||(actor.role==='manager'&&actor.branch_id===order.branch_id&&actor.department_id===order.department_id)) && BigInt(order.total_minor)<=BigInt(actor.approval_limit);}
export function scope(actor,alias,kind='department'){
 const values=[actor.org_id];const clauses=[`${alias}.org_id=$1`];
 if(actor.role!=='admin'){
  if(kind==='warehouse'){values.push(actor.warehouse_id);clauses.push(`${alias}.warehouse_id=$2`);}
  else {values.push(actor.branch_id);clauses.push(`${alias}.branch_id=$2`);if(kind==='department'){values.push(actor.department_id);clauses.push(`${alias}.department_id=$3`);}}
 }
 return {where:clauses.join(' AND '),values};
}
