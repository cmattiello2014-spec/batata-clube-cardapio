import {priceOrder,localParts} from './domain.mjs';
const json=(value,status=200)=>new Response(JSON.stringify(value),{status,headers:{'Content-Type':'application/json; charset=utf-8','Cache-Control':'no-store'}});
export async function localOrder(input,env,store){
 if(!['Mesa','Balcão','Retirada'].includes(input.mode))return json({error:'Selecione a modalidade.'},400);
 if(typeof input.table!=='string'||!input.table.trim()||input.table.length>50)return json({error:'Informe a mesa ou identificação.'},400);
 if(input.mode==='Mesa'&&!/^[1-9][0-9]{0,3}$/.test(input.table.trim()))return json({error:'Informe uma mesa de 1 a 9999.'},400);
 if(input.customer!==undefined&&(typeof input.customer!=='string'||input.customer.length>100))return json({error:'Nome inválido.'},400);
 if(!['pending','pix','cash','debit','credit'].includes(input.payment))return json({error:'Selecione o pagamento.'},400);
 if(!/^[a-f0-9-]{36}$/.test(input.requestId||''))return json({error:'Identificador do pedido inválido. Reabra o formulário.'},400);
 const priced=priceOrder(store,{mode:'table',table:input.mode==='Mesa'?input.table.trim():'1',address:{name:input.customer?.trim()||'Cliente no local'},items:input.items,notes:input.notes||''});
 const now=new Date(),createdAt=now.toISOString(),day=localParts(now,store.timezone).day;
 const order={...priced,id:crypto.randomUUID(),day,createdAt,status:'new',mode:input.mode==='Mesa'?'table':input.mode==='Balcão'?'counter':'pickup',channel:'local',table:input.mode==='Mesa'?input.table.trim():null,serviceLabel:input.mode,payment:{method:input.payment,needsChange:false,changeCents:null},address:{...priced.address,street:input.mode,number:input.table.trim()}};
 const hash=Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',new TextEncoder().encode(JSON.stringify(input)))),b=>b.toString(16).padStart(2,'0')).join('');
 const key='local:'+input.requestId;
 await env.DB.prepare('INSERT INTO orders(id,request_key,request_hash,tracking_token,created_at,updated_at,day,snapshot) VALUES(?,?,?,?,?,?,?,?) ON CONFLICT(request_key) DO NOTHING').bind(order.id,key,hash,crypto.randomUUID(),createdAt,createdAt,day,JSON.stringify(order)).run();
 const saved=await env.DB.prepare('SELECT id,request_hash,status FROM orders WHERE request_key=?').bind(key).first();
 if(saved.request_hash!==hash)return json({error:'O pedido foi alterado após o envio. Reabra o formulário.'},409);
 return json({id:saved.id,status:saved.status},201);
}
