import {createHash} from 'node:crypto';
import {scope,allowedModule} from '../security/policy.js';
import {retrieve} from '../data/knowledge.js';
import {processing} from './client.js';
export const digest=text=>createHash('sha256').update(text).digest('hex');
export function validVector(v){return Array.isArray(v)&&v.length===768&&v.every(Number.isFinite)&&v.some(n=>n!==0);}
export async function phase3Retrieve(db,actor,module,question){
 if(!allowedModule(actor,module))return [];
 if(process.env.HOSTED_RETRIEVAL!=='true'||process.env.ALLOW_SYNTHETIC_HOSTED_INDEX!=='true')return retrieve(db,actor,module,question);
 try{
 const result=await processing('/v1/knowledge/query',{text:question});if(!validVector(result.embedding)||!/^gemini:/.test(result.version))throw new Error('INVALID_EMBEDDING');
 const s=scope(actor,'d',module==='inventory'?'warehouse':module==='finance'||module==='vendors'?'branch':'department');const n=s.values.length;
 const {rows}=await db.query(`SELECT d.source_ref||':'||c.ordinal AS id,d.title AS name,'Reference' AS status,left(c.content,500) AS detail FROM knowledge_documents d JOIN knowledge_chunks c ON c.org_id=d.org_id AND c.document_id=d.id JOIN knowledge_hosted_chunks h ON h.org_id=c.org_id AND h.document_id=c.document_id AND h.ordinal=c.ordinal WHERE ${s.where} AND d.module=$${n+1} AND d.revoked_at IS NULL AND d.retain_until>now() AND h.document_version=d.version AND h.embedding_version=$${n+2} ORDER BY h.embedding <=> $${n+3}::vector,d.id,c.ordinal LIMIT 5`,[...s.values,module,result.version,`[${result.embedding.join(',')}]`]);
 if(rows.length)return rows;
 }catch{console.warn(JSON.stringify({event:'hosted_retrieval_fallback'}));}
 return retrieve(db,actor,module,question);
}
