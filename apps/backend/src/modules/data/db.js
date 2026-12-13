import pg from 'pg';
export function connect(url){if(!url)throw new Error('DATABASE_URL required');return new pg.Pool({connectionString:url,max:5,connectionTimeoutMillis:3000,statement_timeout:10000});}
export async function transaction(pool,fn){const client=await pool.connect();try{await client.query('BEGIN');const result=await fn(client);await client.query('COMMIT');return result;}catch(e){await client.query('ROLLBACK');throw e;}finally{client.release();}}
