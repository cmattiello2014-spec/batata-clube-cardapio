import {test} from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {generateKeyPairSync} from 'node:crypto';
import {api} from '../worker/api.mjs';
import {database} from './d1.mjs';
const config=JSON.parse(fs.readFileSync(new URL('../worker/store.json',import.meta.url)));
config.schedule=Array.from({length:7},(_,day)=>({day,open:'00:00',close:'23:59'}));
const request=(path,value,owner=false,key=crypto.randomUUID())=>new Request('https://test.example'+path,{method:'POST',headers:{origin:'https://test.example','Content-Type':'application/json','Idempotency-Key':key,...(owner?{'oai-authenticated-user-id':'owner-test','oai-authenticated-user-email':'cmattiello2014@gmail.com'}:{})},body:JSON.stringify(value)});
test('push cadastra apenas navegador autorizado e envia somente um aviso por pedido',async()=>{
 const DB=database(),keys=generateKeyPairSync('ec',{namedCurve:'prime256v1'}),pub=keys.publicKey.export({format:'jwk'});
 const env={DB,PUSH_PRIVATE_JWK:JSON.stringify(keys.privateKey.export({format:'jwk'})),PUSH_PUBLIC_KEY:Buffer.concat([Buffer.from([4]),Buffer.from(pub.x,'base64url'),Buffer.from(pub.y,'base64url')]).toString('base64url')};
 const endpoint='https://fcm.googleapis.com/fcm/send/test-subscription';
 assert.equal((await api(request('/api/admin/push-subscribe',{endpoint}),env,config)).status,403);
 assert.equal((await api(request('/api/admin/push-subscribe',{endpoint:'https://example.com/no'},true),env,config)).status,400);
 assert.equal((await api(request('/api/admin/push-subscribe',{endpoint},true),env,config)).status,200);
 const sent=[],originalFetch=globalThis.fetch;globalThis.fetch=async(url,options)=>{sent.push({url,options});return new Response(null,{status:201})};
 try{const key=crypto.randomUUID(),input={items:[{id:config.products[0].id,quantity:1}],address:{name:'Cliente Teste',street:'Rua Teste',number:'1',district:'Centro',city:'Campina da Lagoa',reference:'',location:'',noNumber:false},notes:'',payment:{method:'cash',needsChange:false}};
 assert.equal((await api(request('/api/orders',input,false,key),env,config)).status,201);
 assert.equal((await api(request('/api/orders',input,false,key),env,config)).status,200);
 assert.equal(sent.length,1);assert.equal(sent[0].url,endpoint);assert.match(sent[0].options.headers.Authorization,/^vapid t=/);assert.equal(sent[0].options.headers.Urgency,'high');
 }finally{globalThis.fetch=originalFetch}
});
