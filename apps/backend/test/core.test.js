import test from 'node:test';import assert from 'node:assert/strict';
import {allowed,contextFor} from '../src/modules/catalog.js';
import {mockAnswer,validateAnswer} from '../src/modules/ai/core.js';
import {answerQuestion} from '../src/modules/ai/provider.js';
test('module boundary denies finance to warehouse',()=>{assert.equal(allowed('warehouse','finance'),false);assert.deepEqual(contextFor('warehouse','finance'),[]);assert.equal(allowed('toString','finance'),false);});
test('mock returns only authorized IDs',()=>{const rows=contextFor('warehouse','inventory');assert.equal(mockAnswer(rows).sourceIds.length,3);assert.deepEqual(validateAnswer(mockAnswer(rows),rows),mockAnswer(rows));});
test('rejects invented IDs and malformed output',()=>{assert.throws(()=>validateAnswer({answer:'a',sourceIds:['INV-001']},contextFor('warehouse','inventory')));assert.throws(()=>validateAnswer(null,[]));});
test('disabled and missing model fail safely',async()=>{const signal=new AbortController().signal;await assert.rejects(answerQuestion('test',[],{enabled:false},signal),/AI_DISABLED/);await assert.rejects(answerQuestion('test',[],{enabled:true,provider:'openai-compatible'},signal),/AI_NOT_CONFIGURED/);});
