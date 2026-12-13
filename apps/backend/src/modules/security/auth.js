import jwt from 'jsonwebtoken';
import {randomUUID} from 'node:crypto';
import {hashPassword,verifyPassword,newRefresh,digest} from './crypto.js';
import {transaction} from '../data/db.js';
const issuer='enterprisex',audience='erp-api';
const actorSelect=`SELECT u.id AS user_id,u.email,u.name,m.org_id,m.role,m.branch_id,m.department_id,m.warehouse_id,m.approval_limit FROM users u JOIN memberships m ON m.user_id=u.id`;
const dummy=await hashPassword(newRefresh());
export const publicActor=a=>({id:a.user_id,email:a.email,name:a.name,role:a.role,organizationId:a.org_id,branchId:a.branch_id,departmentId:a.department_id,warehouseId:a.warehouse_id});
export async function auditEvent(db,actor,action,resource,requestId,metadata={}){await db.query('INSERT INTO audit_events(id,org_id,user_id,action,resource_id,request_id,metadata) VALUES($1,$2,$3,$4,$5,$6,$7)',[randomUUID(),actor.org_id,actor.user_id,action,resource,requestId,JSON.stringify(metadata)]);}
export function createAuth(pool,secret){if(typeof secret!=='string'||secret.length<32)throw new Error('JWT_SECRET must be at least 32 characters');
 function token(actor,sid){return jwt.sign({sid,org:actor.org_id},secret,{algorithm:'HS256',subject:actor.user_id,issuer,audience,expiresIn:'10m'});}
 async function session(db,actor,requestId){const sid=randomUUID(),refresh=newRefresh();await db.query(`INSERT INTO sessions(id,user_id,org_id,refresh_hash,expires_at) VALUES($1,$2,$3,$4,now()+interval '7 days')`,[sid,actor.user_id,actor.org_id,digest(refresh)]);await auditEvent(db,actor,'auth.session_created',sid,requestId);return {accessToken:token(actor,sid),refresh,user:publicActor(actor)};}
 return {
 async login(email,password,requestId){const {rows}=await pool.query(`${actorSelect} WHERE u.email=$1 AND u.active ORDER BY m.org_id LIMIT 1`,[email]);const a=rows[0];const hash=a?(await pool.query('SELECT password_hash FROM users WHERE id=$1',[a.user_id])).rows[0]?.password_hash:dummy;const valid=await verifyPassword(password,hash||dummy);if(!a||!valid)return null;return transaction(pool,db=>session(db,a,requestId));},
 async authenticate(raw){let claims;try{claims=jwt.verify(raw,secret,{algorithms:['HS256'],issuer,audience});}catch{return null;}if(typeof claims!=='object'||typeof claims.sub!=='string'||typeof claims.sid!=='string'||typeof claims.org!=='string')return null;const {rows}=await pool.query(`${actorSelect} JOIN sessions s ON s.user_id=u.id AND s.org_id=m.org_id WHERE u.active AND u.id=$1 AND s.id=$2 AND m.org_id=$3 AND s.revoked_at IS NULL AND s.expires_at>now()`,[claims.sub,claims.sid,claims.org]);return rows[0]?{...rows[0],session_id:claims.sid}:null;},
 async refresh(raw,requestId){if(!raw)return null;return transaction(pool,async db=>{const {rows}=await db.query(`${actorSelect} JOIN sessions s ON s.user_id=u.id AND s.org_id=m.org_id WHERE u.active AND s.refresh_hash=$1 AND s.revoked_at IS NULL AND s.expires_at>now() FOR UPDATE OF s`,[digest(raw)]);const a=rows[0];if(!a)return null;await db.query('UPDATE sessions SET revoked_at=now() WHERE refresh_hash=$1',[digest(raw)]);return session(db,a,requestId);});},
 async logout(raw,requestId){if(!raw)return;await transaction(pool,async db=>{const {rows}=await db.query(`${actorSelect} JOIN sessions s ON s.user_id=u.id AND s.org_id=m.org_id WHERE s.refresh_hash=$1 FOR UPDATE OF s`,[digest(raw)]);if(!rows[0])return;await db.query('UPDATE sessions SET revoked_at=now() WHERE refresh_hash=$1',[digest(raw)]);await auditEvent(db,rows[0],'auth.logout',null,requestId);});}
 };
}
