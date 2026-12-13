export type Role='admin'|'finance'|'procurement'|'warehouse'|'sales'|'manager';
export const roleLabels:Record<Role,string>={admin:'ERP administrator',finance:'Finance officer',procurement:'Procurement officer',warehouse:'Warehouse operator',sales:'Sales user',manager:'Department manager'};
export type ModuleLink={id:string;title:string};
export type ModuleData={title:string;metrics:{label:string;value:string}[];rows:{id:string;name:string;status:string;detail:string}[]};
export async function api<T>(token:string,path:string,signal?:AbortSignal,body?:unknown):Promise<T>{const res=await fetch('/api/v1'+path,{method:body===undefined?'GET':'POST',headers:{Authorization:`Bearer ${token}`,...(body===undefined?{}:{'Content-Type':'application/json'})},signal,body:body===undefined?undefined:JSON.stringify(body)});if(!res.ok)throw new Error(`Request failed (${res.status})`);const json=await res.json();return json.data as T;}
export function filterRows(rows:ModuleData['rows'],query:string){const term=query.trim().toLowerCase();return rows.filter(row=>Object.values(row).some(value=>value.toLowerCase().includes(term)));}

export type Session={accessToken:string;user:{id:string;email:string;name:string;role:Role}};
let refreshInFlight:Promise<Session>|null=null;
export function authRequest(path:string,body:unknown={}):Promise<Session>{const run=async()=>{const res=await fetch('/api/v1'+path,{method:'POST',headers:{'Content-Type':'application/json','x-erp-client':'web'},body:JSON.stringify(body),credentials:'same-origin'});if(!res.ok)throw new Error('Authentication failed');return (await res.json()).data as Session;};if(path!=='/auth/refresh')return run();if(!refreshInFlight)refreshInFlight=run().finally(()=>{refreshInFlight=null;});return refreshInFlight;}
