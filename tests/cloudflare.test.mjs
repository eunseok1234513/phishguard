import test from 'node:test';
import assert from 'node:assert/strict';
import {handle} from '../worker.mjs';
const origin='https://example.org';
const req=(body={url:origin,consent:true},source=origin)=>new Request(origin+'/api/check',{method:'POST',headers:{origin:source,'content-type':'application/json'},body:JSON.stringify(body)});
test('reject GET',async()=>assert.equal((await handle(new Request(origin+'/api/check'),{})).status,405));
test('reject cross origin',async()=>assert.equal((await handle(req(undefined,'https://example.net'),{})).status,403));
test('require consent',async()=>assert.equal((await handle(req({url:origin}),{})).status,400));
test('bound streamed body',async()=>assert.equal((await handle(req('a'.repeat(17000)),{})).status,413));
test('missing secrets',async()=>assert.equal((await handle(req(),{})).status,503));
for(const [status,code] of [['listed',200],['not-listed',200],['limited',429]]) test(status,async()=>{
 const res=await handle(req(),{},async()=>({status}));
 assert.equal(res.status,code);assert.deepEqual(await res.json(),{status});
});
