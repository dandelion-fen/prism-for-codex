import test from 'node:test';
import assert from 'node:assert/strict';
import {diagnosticStatus} from './diagnostics.js';
test('diagnostic report whitelists aggregate status and omits sensitive fields',()=>{
  const report=diagnosticStatus({version:'test',enabled:true,sessions:new Map([['private-target',{}]]),scanning:false,scanMetrics:{lastDurationMs:2},quotas:{activeId:'secret-id',accounts:[{status:'error',name:'PRIVATE-NAME',key:'PRIVATE-KEY',baseUrl:'PRIVATE-URL',data:{tokens:999}}]},pricing:{status:'partial',checkedAt:'date',models:{'PRIVATE-MODEL':1}}});
  assert.equal(report.quota.errors,1);assert.equal(report.connection.attachedPages,1);
  assert.doesNotMatch(JSON.stringify(report),/PRIVATE|secret-id|private-target|999/);
});
