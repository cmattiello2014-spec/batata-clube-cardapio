import test from 'node:test';
import assert from 'node:assert/strict';
import {api} from '../worker/api.mjs';
import {database} from './d1.mjs';
const store={timezone:'America/Sao_Paulo',products:[{id:'batata',name:'Batata do Cheff',priceCents:4200}],schedule:[],deliveries:[],payments:[]};
const owner={'oai-authenticated-user-id':'owner','oai-authenticated-user-email':'cmattiello2014@gmail.com'};
const call=(DB,path,data,authorized=true)=>api(new Request('https://test.site/api/admin/'+path,{method:data?'POST':'GET',headers:{...authorized?owner:{},origin:'https://test.site','Content-Type':'application/json'},...data?{body:JSON.stringify(data)}:{}}),{DB},store);
const input=()=>({mode:'Mesa',table:'7',customer:'Cliente teste',payment:'pending',notes:'Sem cebola',items:[{id:'batata',quantity:2}],requestId:crypto.randomUUID()});
test('novas rotas continuam restritas e validam preços no servidor',async()=>{
 const DB=database();assert.equal((await call(DB,'monthly?month=2026-12',null,false)).status,403);assert.equal((await call(DB,'table?table=7',null,false)).status,403);assert.equal((await call(DB,'local-order',input(),false)).status,403);
 assert.equal((await call(DB,'local-order',{...input(),items:[{id:'inexistente',quantity:1}]})).status,400);
 const order=input(),r=await call(DB,'local-order',order);assert.equal(r.status,201);const id=(await r.json()).id;
 assert.equal((await (await call(DB,'local-order',order)).json()).id,id);
 assert.equal((await call(DB,'local-order',{...order,notes:'Alterado'})).status,409);
 const saved=JSON.parse(DB.sqlite.prepare('SELECT snapshot FROM orders WHERE id=?').get(id).snapshot);assert.equal(saved.totalCents,8400);assert.equal(saved.deliveryCents,0);assert.equal(saved.notes,'Sem cebola');
});
test('fechamento da mesa exige a lista atual e entra no relatório mensal uma única vez',async()=>{
 const DB=database(),one=await (await call(DB,'local-order',input())).json();const initial=await (await call(DB,'table?table=7')).json();assert.equal(initial.orders.length,1);
 const two=await (await call(DB,'local-order',input())).json();assert.equal((await call(DB,'table',{table:'7',ids:[one.id],method:'cash'})).status,409);
 assert.equal((await call(DB,'table',{table:'7',ids:[one.id,two.id],method:'pix'})).status,200);assert.equal((await (await call(DB,'table?table=7')).json()).orders.length,0);
 const day=DB.sqlite.prepare('SELECT day FROM orders LIMIT 1').get().day;const report=await (await call(DB,'monthly?month='+day.slice(0,7))).json();assert.equal(report.products['Batata do Cheff'].value,16800);assert.equal(report.products['Batata do Cheff'].units,4);
 assert.equal((await call(DB,'table',{table:'7',ids:[one.id,two.id],method:'pix'})).status,409);
});
test('balcão e retirada podem concluir sem entrar em rota de entrega',async()=>{
 const DB=database();for(const mode of ['Balcão','Retirada']){const r=await (await call(DB,'local-order',{...input(),mode,table:'Cliente A',payment:'cash'})).json();assert.equal((await call(DB,'status',{id:r.id,status:'preparing'})).status,200);assert.equal((await call(DB,'status',{id:r.id,status:'completed'})).status,200);}
});
