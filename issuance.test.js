const assert=require('node:assert/strict');
const fs=require('node:fs');

function browserPools(){
 const vm=require('node:vm'),local=new Map([['ibang-sim-db',JSON.stringify({serials:{old:9},counter:9})]]);
 const location=new URL('https://knmseo.github.io/ibang/');
 const env={location,localStorage:{getItem:k=>local.get(k)??null,setItem:(k,v)=>local.set(k,v)}};
 env.window=env;
 vm.runInNewContext(fs.readFileSync(__dirname+'/common.js','utf8'),env);
 const IB=env.window.IB;
 assert.equal(IB.issuancePool('group','live'),'test');
 assert.equal(IB.issuancePool('upload',undefined),'test');
 assert.equal(IB.issuancePool('upload','live'),'live');
 assert.equal(IB.loadDB('test').counter,9);
 assert.equal(IB.loadDB('live').counter,38411);
 IB.saveDB({serials:{sample:10},counter:10},'test');
 assert.equal(IB.loadDB('live').counter,38411);
 IB.saveDB({serials:{real:38412},counter:38412},'live');
 assert.equal(IB.loadDB('test').counter,10);
 location.href='https://preview.invalid/ibang/';
 assert.equal(IB.issuancePool('upload','live'),'test');
 assert.equal(IB.loadDB('live').counter,10);
 assert.equal(local.get('ibang-sim-db'),JSON.stringify({serials:{old:9},counter:9}));
 console.log('Browser issuance pools isolate demos, legacy data and preview builds');
}

browserPools();
