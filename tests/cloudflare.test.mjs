import test from 'node:test';
import assert from 'node:assert/strict';
import {handle} from '../worker.mjs';
const origin='https://example.org';
const req=(body={url:origin,consent:true},source=origin)=>new Request(origin+'/api/check',{method:'POST',headers:{'CF-Connecting-IP':'192.0.2.5',origin:source,'content-type':'application/json'},body:JSON.stringify(body)});
test('reject GET',async()=>assert.equal((await handle(new Request(origin+'/api/check'),{})).status,405));
test('reject cross origin',async()=>assert.equal((await handle(req(undefined,'https://example.net'),{})).status,403));
test('require consent',async()=>assert.equal((await handle(req({url:origin}),{})).status,400));
test('bound streamed body',async()=>assert.equal((await handle(req('a'.repeat(17000)),{})).status,413));
test('missing secrets',async()=>assert.equal((await handle(req(),{CHECK_LIMIT:{limit:async()=>({success:true})}})).status,503));
for(const [status,code] of [['listed',200],['not-listed',200],['limited',429]]) test(status,async()=>{
 const res=await handle(req(),{CHECK_LIMIT:{limit:async()=>({success:true})}},async()=>({status}));
 assert.equal(res.status,code);assert.deepEqual(await res.json(),{status});
});

test('short limit stops the call before Redis and Google',async()=>{
 let calls=0,key;
 const env={CHECK_LIMIT:{limit:async o=>{key=o.key;return {success:false}}}};
 const r=await handle(req(),env,async()=>{calls++});
 assert.equal(r.status,429);
 assert.equal(r.headers.get('Retry-After'),'60');
 assert.equal(key,'pg042:192.0.2.5');
 assert.equal(r.headers.get('Cache-Control'),'no-store');
 assert.deepEqual(await r.json(),{status:'rate-limited'});
 assert.equal(calls,0);
});
test('missing or broken limiter does not consume upstream quota',async()=>{
 let calls=0;
 for(const env of [{},{CHECK_LIMIT:{limit:async()=>{throw Error()}}},{CHECK_LIMIT:{limit:async()=>({})}}]){
   assert.equal((await handle(req(),env,async()=>{calls++})).status,503);
 }
 assert.equal(calls,0);
});
test('requests without consent never use the rate limiter',async()=>{
 let calls=0;
 await handle(req({url:origin,consent:false}),{CHECK_LIMIT:{limit:async()=>{calls++}}});
 assert.equal(calls,0);
});
test('worker only allows exact lookup route',async()=>{
 for(const path of ['/api/other','/api/check?q=x']){
   const response=await handle(new Request(origin+path),{});
   assert.equal(response.status,404);
   assert.equal(response.headers.get('Referrer-Policy'),'no-referrer');
 }
});
