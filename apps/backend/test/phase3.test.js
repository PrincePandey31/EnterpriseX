import {test} from 'node:test';
import assert from 'node:assert/strict';
import {metrics,reportCsv} from '../src/modules/finance/reports.js';
import {phase3Retrieve,validVector} from '../src/modules/finance/retrieval.js';
const actor={org_id:'org-one',role:'finance',branch_id:'branch-one',department_id:'dept-one',warehouse_id:'warehouse-one'};
test('report is restricted to organization and branch',async()=>{
 const db={query:async(sql,params)=>{assert.match(sql,/r.org_id=\$1 AND r.branch_id=\$2/);assert.deepEqual(params,['org-one','branch-one']);return {rows:[{status:'POSTED',count:'2',amount_minor:'1234'}]};}};
 assert.deepEqual(await metrics(db,actor,'finance'),[{status:'POSTED',count:2,amount_minor:1234}]);
});
test('report rejects unsafe amount',async()=>{await assert.rejects(metrics({query:async()=>({rows:[{status:'POSTED',count:'1',amount_minor:'999999999999999999'}]})},actor,'finance'),/REPORT_RANGE/);});
test('csv has stable header',()=>assert.equal(reportCsv({rows:[{status:'POSTED',count:2,amount_minor:1234}]}),'status,count,amount_minor\nPOSTED,2,1234\n'));
test('unauthorized retrieval does not query database',async()=>{assert.deepEqual(await phase3Retrieve({query:async()=>{throw Error('must not query');}},actor,'inventory','secret'),[]);});
test('vectors require correct dimension and finite values',()=>{assert.equal(validVector(Array(768).fill(1)),true);assert.equal(validVector(Array(32).fill(1)),false);assert.equal(validVector(Array(768).fill(0)),false);});
