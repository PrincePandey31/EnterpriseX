import {config} from './apps/backend/src/config.js';
import {connect} from './apps/backend/src/modules/data/db.js';
const pool=connect(config.databaseUrl);let db;
try{db=await pool.connect();await db.query('BEGIN ISOLATION LEVEL REPEATABLE READ READ ONLY');const report=await audit(db);await db.query('COMMIT');console.log('ERP_REPORT '+JSON.stringify(report));if(report.status!=='PASS')process.exitCode=1;}finally{if(db){try{await db.query('ROLLBACK');}finally{db.release();}}await pool.end();}
