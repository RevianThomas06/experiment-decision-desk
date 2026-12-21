'use strict';
const assert=require('node:assert/strict');
const {test}=require('node:test');
const d=require('./engine.js');
for(const [scenario,verdict] of Object.entries({win:'Ship candidate',harm:'Do not ship',mismatch:'Investigate',early:'Keep testing',quality:'Investigate'})){
 test(scenario+' produces '+verdict,()=>assert.equal(d.run(d.ingest(d.demo(scenario))).decision,verdict));
}
test('quoted CSV, BOM and duplicate rejection',()=>{const r=d.ingest('\uFEFFuser_id,variant,converted,guardrail,segment\r\n"1",a,1,0,"Mobile, Web"\r\n1,A,1,0,x\r\n2,B,0,1,y');assert.equal(r.valid[0].segment,'Mobile, Web');assert.match(r.bad[0].reason,/Duplicate/);assert.equal(r.valid.length,2);});
test('invalid outcomes, invalid dates and missing schema',()=>{const r=d.ingest('user_id,variant,converted,guardrail,assigned_date\n1,A,1,0,2026-02-31\n2,B,yes,0,');assert.equal(r.bad.length,2);assert.throws(()=>d.ingest('x,y\n1,2'),/Missing required/);});
test('arm absent does not create a fake zero lift',()=>{const r=d.run(d.ingest('user_id,variant,converted,guardrail\n1,A,1,0'));assert.equal(r.lift,null);assert.equal(r.decision,'Keep testing');});
test('valid custom planned allocation is used',()=>{const ds=d.ingest(d.demo('mismatch'));assert.ok(d.run(ds).srm<.01);assert.ok(d.run(ds,{expectedB:.35}).srm>.99);});
test('extreme rates still have bounded intervals',()=>{const i=d.diff(0,100,100,100);assert.equal(i.value,1);assert.equal(i.hi,1);assert.ok(i.lo<1&&i.lo>.90);});
test('policy and malformed quote validation',()=>{assert.throws(()=>d.run({valid:[],bad:[]},{expectedB:1}),/thresholds/);assert.throws(()=>d.parse('a\n"b"x'),/closing quote/);});

test('margins use the conservative bounds and suppress invalid splits',()=>{
 const run=key=>d.run(d.ingest(d.demo(key)));
 assert.equal(d.margins(run('mismatch')),null);
 assert.ok(d.margins(run('harm')).harm<0);
 const win=run('win');
 assert.equal(d.margins(win).lift,win.lift.lo-win.p.mde);
});
