const test = require('node:test');
const assert = require('node:assert/strict');
const health = require('./health.js');
const m = {p:'p',id:'id',n:'name',in:0,out:0,ctx:128000,traits:{china:false,openWeights:false},
  release:{date:'2026-02',source:'https://example.org'},
  tasks:[{id:'text-generation',inputs:['text'],outputs:['text'],source:'https://example.org'}]};
const check = (...models) => health({models,providers:[{name:'p'},{name:'zai'}]});
const part = (result,id) => result.parts.find(p=>p.id===id);
test('complete records, false flags and zero prices pass; invalid dates fail',()=>{
  assert.equal(check(m).score,100);
  assert.equal(check({...m,release:{...m.release,date:'2026-02-30'}}).score,85);
  assert.equal(check().score,null);
});
test('duplicate pairs flag both records, same ID across channels is allowed',()=>{
  assert.equal(part(check(m,m),'identity').issues.length,2);
  assert.equal(check(m,{...m,p:'zai'}).score,100);
});
test('non-token quotes, excluded subscriptions and inapplicable context',()=>{
  const music = {...m,ctx:null,in:null,out:null,source:'https://example.org',description:'$0.04 per clip',
    tasks:[{...m.tasks[0],id:'music-generation',outputs:['audio']}]};
  assert.equal(check(music).score,100);
  assert.equal(part(check(music),'context').total,0);
  assert.equal(part(check({...m,p:'zai',in:null,out:null}),'price').total,0);
  assert.equal(part(check({...music,description:'see details'}),'price').passed,0);
  assert.equal(check({...m,in:-1}).score,80);
});
test('weights, incomplete task paths and missing traits',()=>{
  assert.equal(check(m,{...m,id:'2',traits:null}).score,95);
  assert.equal(part(check({...m,tasks:[{id:'tts'}]}),'tasks').passed,0);
});
