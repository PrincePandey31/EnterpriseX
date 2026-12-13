export type Role='admin'|'finance'|'procurement'|'warehouse'|'sales'|'manager';
export const roleLabels:Record<Role,string>={admin:'ERP administrator',finance:'Finance officer',procurement:'Procurement officer',warehouse:'Warehouse operator',sales:'Sales user',manager:'Department manager'};
export type ModuleLink={id:string;title:string};
export type ModuleData={title:string;metrics:{label:string;value:string}[];rows:{id:string;name:string;status:string;detail:string}[]};
export async function api<T>(role:Role,path:string,signal?:AbortSignal,body?:unknown):Promise<T>{const res=await fetch('/api/v1'+path,{method:body===undefined?'GET':'POST',headers:{'x-demo-role':role,...(body===undefined?{}:{'Content-Type':'application/json'})},signal,body:body===undefined?undefined:JSON.stringify(body)});if(!res.ok)throw new Error(`Request failed (${res.status})`);const json=await res.json();return json.data as T;}
export function filterRows(rows:ModuleData['rows'],query:string){const term=query.trim().toLowerCase();return rows.filter(row=>Object.values(row).some(value=>value.toLowerCase().includes(term)));}
