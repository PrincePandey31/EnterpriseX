import {config} from '../src/config.js';
import {connect,transaction} from '../src/modules/data/db.js';
import {processing} from '../src/modules/finance/client.js';
import {validVector,digest} from '../src/modules/finance/retrieval.js';
if(process.env.NODE_ENV==='production'||process.env.ALLOW_SYNTHETIC_HOSTED_INDEX!=='true')throw new Error('Explicit synthetic-data opt-in required');
const pool=connect(config.databaseUrl);let indexed=0,failed=0,skipped=0;
try{
 const {rows}=await pool.query(`SELECT d.org_id,d.id,c.ordinal,c.content,d.version FROM knowledge_documents d JOIN knowledge_chunks c ON c.org_id=d.org_id AND c.document_id=d.id WHERE d.revoked_at IS NULL AND d.retain_until>now() AND d.source_ref LIKE 'DOC-%' AND d.org_id IN ('00000001-0000-4000-8000-000000000001','00000002-0000-4000-8000-000000000001') ORDER BY d.org_id,d.id,c.ordinal LIMIT 500`);
 for(const r of rows){try{
 const hash=digest(r.content);const current=await pool.query('SELECT 1 FROM knowledge_hosted_chunks WHERE org_id=$1 AND document_id=$2 AND ordinal=$3 AND document_version=$4 AND content_digest=$5 AND embedding_version=$6',[r.org_id,r.id,r.ordinal,r.version,hash,process.env.HOSTED_EMBED_VERSION||'']);if(current.rowCount){skipped++;continue;}
 // Existing chunks are at most 100 words. Prepare returns one matching chunk.
 const result=await processing('/v1/knowledge/prepare',{text:r.content});if(!/^gemini:/.test(result.version)||result.chunks.length!==1||!validVector(result.chunks[0].embedding)||result.chunks[0].content!==r.content)throw new Error('INVALID_EMBEDDING');
 await transaction(pool,async db=>{const check=await db.query(`SELECT c.content,d.version FROM knowledge_documents d JOIN knowledge_chunks c ON c.org_id=d.org_id AND c.document_id=d.id WHERE d.org_id=$1 AND d.id=$2 AND c.ordinal=$3 AND d.revoked_at IS NULL AND d.retain_until>now() FOR UPDATE OF d,c`,[r.org_id,r.id,r.ordinal]);if(check.rows[0]?.content!==r.content||check.rows[0]?.version!==r.version)throw new Error('STALE_DOCUMENT');await db.query(`INSERT INTO knowledge_hosted_chunks(org_id,document_id,ordinal,document_version,embedding_version,content_digest,embedding) VALUES($1,$2,$3,$4,$5,$6,$7::vector) ON CONFLICT(org_id,document_id,ordinal,embedding_version) DO UPDATE SET document_version=EXCLUDED.document_version,content_digest=EXCLUDED.content_digest,embedding=EXCLUDED.embedding`,[r.org_id,r.id,r.ordinal,r.version,result.version,hash,`[${result.chunks[0].embedding.join(',')}]`]);});indexed++;
 }catch{failed++;}}
 console.log(JSON.stringify({indexed,skipped,failed}));if(failed)process.exitCode=1;
}finally{await pool.end();}
