import {availability,localParts,priceOrder} from './domain.mjs';
import {monthlyReport,tableAccount} from './clickfood-reports.mjs';
import {localOrder} from './clickfood-local.mjs';
export const labels={new:'Novo',preparing:'Em preparo',delivery:'Saiu para entrega',completed:'Concluído',cancelled:'Cancelado'};
const transitions={new:['preparing','cancelled'],preparing:['delivery','cancelled'],delivery:['completed','cancelled'],completed:[],cancelled:[]};
const orderingState=(store,env)=>env.TEST_ORDERING_ENABLED==='true'?{open:true,message:'Pedidos liberados para testes.',next:'Disponível agora'}:availability(store);
const json=(value,status=200)=>new Response(JSON.stringify(value),{status,headers:{'Content-Type':'application/json; charset=utf-8','Cache-Control':'no-store','X-Content-Type-Options':'nosniff'}});
const digest=async text=>Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',new TextEncoder().encode(text))),b=>b.toString(16).padStart(2,'0')).join('');
export function isOwner(req,env){return !!req.headers.get('oai-authenticated-user-id')&&req.headers.get('oai-authenticated-user-email')?.toLowerCase()===(env.OWNER_EMAIL||'cmattiello2014@gmail.com').toLowerCase();}
export const restaurantEmail='impedabatata@gmail.com';
const randomToken=()=>Array.from(crypto.getRandomValues(new Uint8Array(32)),b=>b.toString(16).padStart(2,'0')).join('');
async function passwordHash(password,salt){const key=await crypto.subtle.importKey('raw',new TextEncoder().encode(password),'PBKDF2',false,['deriveBits']);const bits=await crypto.subtle.deriveBits({name:'PBKDF2',hash:'SHA-256',salt:new TextEncoder().encode(salt),iterations:100000},key,256);return Array.from(new Uint8Array(bits),b=>b.toString(16).padStart(2,'0')).join('');}
function constantEqual(a,b){if(typeof a!=='string'||typeof b!=='string'||a.length!==b.length)return false;let difference=0;for(let i=0;i<a.length;i++)difference|=a.charCodeAt(i)^b.charCodeAt(i);return difference===0;}
const sessionToken=req=>(req.headers.get('cookie')||'').split(';').map(x=>x.trim()).find(x=>x.startsWith('__Host-batata_session='))?.slice('__Host-batata_session='.length);
async function sessionUser(req,env){const token=sessionToken(req);if(!/^[a-f0-9]{64}$/.test(token||'')||!env.DB)return null;const row=await env.DB.prepare('SELECT email FROM restaurant_sessions WHERE token_hash=? AND expires>?').bind(await digest(token),Date.now()).first();return row?.email===restaurantEmail?row.email:null;}
async function loginSession(env,email){const token=randomToken();await env.DB.prepare('DELETE FROM restaurant_sessions WHERE expires<?').bind(Date.now()).run();await env.DB.prepare('INSERT INTO restaurant_sessions VALUES(?,?,?)').bind(await digest(token),email,Date.now()+8*3600000).run();const response=json({ok:true});response.headers.set('Set-Cookie','__Host-batata_session='+token+'; Path=/; HttpOnly; Secure; SameSite=Strict; Max-Age=28800');return response;}
async function authLimit(req,env){const bucket='login:'+(await digest(req.headers.get('cf-connecting-ip')||'unknown'))+':'+Math.floor(Date.now()/900000);const row=await env.DB.prepare('INSERT INTO request_limits(bucket,count) VALUES(?,1) ON CONFLICT(bucket) DO UPDATE SET count=count+1 RETURNING count').bind(bucket).first();return row.count<=10;}
async function body(req){if(Number(req.headers.get('content-length')||0)>30000)throw Error('Pedido muito grande.');const text=await req.text();if(text.length>30000)throw Error('Pedido muito grande.');return JSON.parse(text);}
const pushB64=bytes=>btoa(String.fromCharCode(...new Uint8Array(bytes))).replaceAll('+','-').replaceAll('/','_').replace(/=+$/,'');
const pushText=value=>pushB64(new TextEncoder().encode(value));
function validPushEndpoint(value){try{const u=new URL(value);return typeof value==='string'&&value.length<=2048&&u.protocol==='https:'&&!u.username&&!u.password&&!u.port&&!u.hash&&(['fcm.googleapis.com','updates.push.services.mozilla.com','web.push.apple.com'].includes(u.hostname)||u.hostname.endsWith('.notify.windows.com'))&&u.pathname.length>1}catch{return false}}
async function sendOrderPush(env){if(!env.PUSH_PUBLIC_KEY||!env.PUSH_PRIVATE_JWK||!env.DB)return;try{const privateKey=await crypto.subtle.importKey('jwk',JSON.parse(env.PUSH_PRIVATE_JWK),{name:'ECDSA',namedCurve:'P-256'},false,['sign']);const rows=await env.DB.prepare('SELECT endpoint FROM push_subscriptions WHERE updated_at>? LIMIT 100').bind(Date.now()-90*86400000).all();await Promise.allSettled(rows.results.map(async ({endpoint})=>{if(!validPushEndpoint(endpoint))return;const u=new URL(endpoint);const jwt=pushText(JSON.stringify({typ:'JWT',alg:'ES256'}))+'.'+pushText(JSON.stringify({aud:u.origin,exp:Math.floor(Date.now()/1000)+3600,sub:'mailto:impedabatata@gmail.com'}));const signature=await crypto.subtle.sign({name:'ECDSA',hash:'SHA-256'},privateKey,new TextEncoder().encode(jwt));const response=await fetch(endpoint,{method:'POST',redirect:'error',headers:{Authorization:'vapid t='+jwt+'.'+pushB64(signature)+', k='+env.PUSH_PUBLIC_KEY,TTL:'3600',Urgency:'high'}});if(response.status===404||response.status===410)await env.DB.prepare('DELETE FROM push_subscriptions WHERE endpoint=?').bind(endpoint).run();}));}catch{console.error('Não foi possível enviar alerta push.')}}
export async function api(req,env,store,ctx){
 const url=new URL(req.url),route=url.pathname;
 try{
  if(req.method==='POST'&&req.headers.get('origin')!==url.origin)return json({error:'Origem inválida.'},403);
  if(route==='/api/config'&&req.method==='GET')return json(store);
  if(route==='/api/availability'&&req.method==='GET')return json({...orderingState(store,env),serverTime:new Date().toISOString()});
  if(route.startsWith('/api/auth/')){
   if(!env.DB)return json({error:'Acesso temporariamente indisponível.'},503);
   if(route==='/api/auth/logout'&&req.method==='POST'){
    const token=sessionToken(req);if(token)await env.DB.prepare('DELETE FROM restaurant_sessions WHERE token_hash=?').bind(await digest(token)).run();const response=json({ok:true});response.headers.set('Set-Cookie','__Host-batata_session=; Path=/; HttpOnly; Secure; SameSite=Strict; Max-Age=0');return response;
   }
   if(!['/api/auth/login','/api/auth/setup'].includes(route)||req.method!=='POST')return json({error:'Rota inexistente.'},404);
   if(!await authLimit(req,env))return json({error:'Muitas tentativas. Aguarde 15 minutos.'},429);
   const input=await body(req),email=String(input.email||'').trim().toLowerCase(),password=input.password;
   if(typeof password!=='string'||password.length<12||password.length>128)return json({error:'Use uma senha de 12 a 128 caracteres.'},400);
   const row=await env.DB.prepare('SELECT * FROM restaurant_access WHERE email=?').bind(restaurantEmail).first();
   if(route==='/api/auth/setup'){
    if(email!==restaurantEmail||!row||row.password_hash||!row.invite_hash||row.invite_expires<Date.now()||!constantEqual(await digest(String(input.token||'')),row.invite_hash))return json({error:'Link inválido, expirado ou já utilizado. Peça um novo acesso ao responsável.'},403);
    const salt=randomToken(),hash=await passwordHash(password,salt);
    const result=await env.DB.prepare('UPDATE restaurant_access SET password_hash=?,salt=?,invite_hash=NULL,invite_expires=NULL,updated_at=? WHERE email=? AND password_hash IS NULL AND invite_hash=?').bind(hash,salt,new Date().toISOString(),restaurantEmail,row.invite_hash).run();
    if(!result.meta.changes)return json({error:'Este acesso já foi ativado.'},409);
    return loginSession(env,restaurantEmail);
   }
   const computed=await passwordHash(password,row?.salt||'not-configured-salt');
   if(email!==restaurantEmail||!row?.password_hash||!constantEqual(computed,row.password_hash))return json({error:'E-mail ou senha incorretos.'},401);
   return loginSession(env,restaurantEmail);
  }
  if(route.startsWith('/api/admin/')){
   const owner=isOwner(req,env),email=owner?req.headers.get('oai-authenticated-user-email'):await sessionUser(req,env);
   if(!email)return json({error:'Entre com o e-mail e a senha do restaurante.'},403);
   if(route==='/api/admin/me')return json({email,owner});
   if(!env.DB)return json({error:'Banco de pedidos indisponível. Tente novamente.'},503);
   if(route==='/api/admin/monthly'&&req.method==='GET')return await monthlyReport(req,env);
   if(route==='/api/admin/table'&&['GET','POST'].includes(req.method))return await tableAccount(req,env);
   if(route==='/api/admin/local-order'&&req.method==='POST')return await localOrder(await body(req),env,store);
   if(route==='/api/admin/change-password'&&req.method==='POST'){
    if(!await authLimit(req,env))return json({error:'Muitas tentativas. Aguarde 15 minutos.'},429);
    const {newPassword}=await body(req);
    if(typeof newPassword!=='string'||newPassword.length<12||newPassword.length>128)return json({error:'Use uma senha de 12 a 128 caracteres.'},400);
    const row=await env.DB.prepare('SELECT password_hash,salt FROM restaurant_access WHERE email=?').bind(restaurantEmail).first();
    if(!row?.password_hash)return json({error:'A conta do restaurante ainda não foi ativada.'},409);
    if(constantEqual(await passwordHash(newPassword,row.salt),row.password_hash))return json({error:'Escolha uma senha diferente da atual.'},400);
    const salt=randomToken(),hash=await passwordHash(newPassword,salt);
    const result=await env.DB.prepare('UPDATE restaurant_access SET password_hash=?,salt=?,updated_at=? WHERE email=? AND password_hash=?').bind(hash,salt,new Date().toISOString(),restaurantEmail,row.password_hash).run();
    if(!result.meta.changes)return json({error:'A senha já foi alterada. Tente novamente.'},409);
    const token=sessionToken(req);await env.DB.prepare('DELETE FROM restaurant_sessions WHERE email=? AND token_hash<>?').bind(restaurantEmail,token?await digest(token):'').run();
    return json({ok:true});
   }
   if(route==='/api/admin/invite'&&req.method==='POST'){
    if(!owner)return json({error:'Somente o proprietário pode preparar o primeiro acesso.'},403);
    const existing=await env.DB.prepare('SELECT password_hash FROM restaurant_access WHERE email=?').bind(restaurantEmail).first();
    if(existing?.password_hash)return json({error:'O restaurante já definiu a senha. Use o login normal.'},409);
    const token=randomToken(),expires=Date.now()+7*86400000;
    await env.DB.prepare('INSERT INTO restaurant_access(email,invite_hash,invite_expires,updated_at) VALUES(?,?,?,?) ON CONFLICT(email) DO UPDATE SET invite_hash=excluded.invite_hash,invite_expires=excluded.invite_expires,updated_at=excluded.updated_at WHERE restaurant_access.password_hash IS NULL').bind(restaurantEmail,await digest(token),expires,new Date().toISOString()).run();
    return json({url:url.origin+'/primeiro-acesso#'+token,email:restaurantEmail,expires});
   }
   if(route==='/api/admin/push-key'&&req.method==='GET')return json({publicKey:env.PUSH_PUBLIC_KEY||null});
   if(route==='/api/admin/push-subscribe'&&req.method==='POST'){
    const input=await body(req);if(!env.PUSH_PUBLIC_KEY||!validPushEndpoint(input.endpoint))return json({error:'Notificação push indisponível neste navegador.'},400);
    await env.DB.prepare('INSERT INTO push_subscriptions(endpoint,updated_at) VALUES(?,?) ON CONFLICT(endpoint) DO UPDATE SET updated_at=excluded.updated_at').bind(input.endpoint,Date.now()).run();return json({ok:true});
   }
   if(route==='/api/admin/push-unsubscribe'&&req.method==='POST'){
    const input=await body(req);if(validPushEndpoint(input.endpoint))await env.DB.prepare('DELETE FROM push_subscriptions WHERE endpoint=?').bind(input.endpoint).run();return json({ok:true});
   }
   if(route==='/api/admin/orders'&&req.method==='GET'){
    const day=url.searchParams.get('day')||localParts(new Date(),store.timezone).day;
    if(!/^\d{4}-\d{2}-\d{2}$/.test(day))throw Error('Data inválida.');
    const rows=await env.DB.prepare('SELECT * FROM orders WHERE day=? ORDER BY created_at DESC LIMIT 500').bind(day).all();
    const grouped=await env.DB.prepare("SELECT status, COUNT(*) AS count, COALESCE(SUM(CAST(json_extract(snapshot,'$.totalCents') AS INTEGER)),0) AS totalCents FROM orders WHERE day=? AND (status<>'cancelled' OR COALESCE(json_extract(snapshot,'$.cancelledArchived'),0)=0) GROUP BY status").bind(day).all();
    const dailySummary={totalCents:0,completedCents:0,pendingCents:0,cancelledCents:0,totalCount:0,completedCount:0,pendingCount:0,cancelledCount:0};
    for(const group of grouped.results){const cents=Number(group.totalCents),count=Number(group.count);if(group.status==='cancelled'){dailySummary.cancelledCents+=cents;dailySummary.cancelledCount+=count;continue}dailySummary.totalCents+=cents;dailySummary.totalCount+=count;if(group.status==='completed'){dailySummary.completedCents+=cents;dailySummary.completedCount+=count}else{dailySummary.pendingCents+=cents;dailySummary.pendingCount+=count}}
    const active=await env.DB.prepare("SELECT id,day,status,created_at,snapshot FROM orders WHERE status IN ('new','preparing','delivery') ORDER BY created_at DESC").all();
    return json({orders:rows.results.map(r=>({...JSON.parse(r.snapshot),status:r.status,pixChecked:!!r.pix_checked,updatedAt:r.updated_at})),dailySummary,activeOrders:active.results.map(r=>({id:r.id,day:r.day,status:r.status,createdAt:r.created_at,totalCents:JSON.parse(r.snapshot).totalCents}))});
   }
   if(route==='/api/admin/clear-cancelled'&&req.method==='POST'){
    const {day}=await body(req);
    if(typeof day!=='string'||!/^\d{4}-\d{2}-\d{2}$/.test(day))return json({error:'Data inválida.'},400);
    const result=await env.DB.prepare("UPDATE orders SET snapshot=json_set(snapshot,'$.cancelledArchived',1) WHERE day=? AND status='cancelled' AND COALESCE(json_extract(snapshot,'$.cancelledArchived'),0)=0").bind(day).run();
    return json({ok:true,archived:result.meta.changes});
   }
   if(route==='/api/admin/status'&&req.method==='POST'){
    const input=await body(req),row=await env.DB.prepare('SELECT status,snapshot FROM orders WHERE id=?').bind(input.id).first();
    if(!row)return json({error:'Pedido não encontrado.'},404);
    if(!(row.status==='preparing'&&input.status==='completed'&&(JSON.parse(row.snapshot||'{}').mode==='table'||JSON.parse(row.snapshot||'{}').channel==='local'))&&!transitions[row.status]?.includes(input.status))return json({error:'O pedido já mudou de status. Atualize o painel.'},409);
    const result=await env.DB.prepare('UPDATE orders SET status=?,updated_at=? WHERE id=? AND status=?').bind(input.status,new Date().toISOString(),input.id,row.status).run();
    if(!result.meta.changes)return json({error:'Outro operador atualizou o pedido.'},409);
    return json({ok:true});
   }
   if(route==='/api/admin/payment'&&req.method==='POST'){
    const input=await body(req),row=await env.DB.prepare('SELECT snapshot FROM orders WHERE id=?').bind(input.id).first();
    if(!row||JSON.parse(row.snapshot).payment.method!=='pix')throw Error('Pedido PIX não encontrado.');
    await env.DB.prepare('UPDATE orders SET pix_checked=1,updated_at=? WHERE id=?').bind(new Date().toISOString(),input.id).run();return json({ok:true});
   }
   return json({error:'Rota inexistente.'},404);
  }
  if(route.startsWith('/api/track/')&&req.method==='GET'){
   const token=route.split('/').pop();if(!/^[a-f0-9]{64}$/.test(token))return json({error:'Pedido não encontrado.'},404);
   const row=await env.DB.prepare('SELECT id,status,updated_at FROM orders WHERE tracking_token=?').bind(token).first();
   return row?json({id:row.id,status:row.status,label:labels[row.status],updatedAt:row.updated_at}):json({error:'Pedido não encontrado.'},404);
  }
  if(route==='/api/orders'&&req.method==='POST'){
   if(!env.DB)return json({error:'Banco de pedidos indisponível. Seu pedido não foi enviado; tente novamente.'},503);
   const input=await body(req),key=req.headers.get('idempotency-key');
   if(!/^[a-f0-9-]{36}$/.test(key||''))throw Error('Identificador inválido. Atualize a página.');
   const hash=await digest(JSON.stringify(input));
   const existing=await env.DB.prepare('SELECT * FROM orders WHERE request_key=?').bind(key).first();
   if(existing){if(existing.request_hash!==hash)return json({error:'Pedido alterado. Revise novamente.'},409);return json({id:existing.id,token:existing.tracking_token,status:existing.status,totalCents:JSON.parse(existing.snapshot).totalCents});}
   const priced=priceOrder(store,input);
   if(priced.mode!=='table'&&priced.address.name.trim().split(/\s+/).length<2)throw Error('Informe nome e sobrenome.');
   if(!orderingState(store,env).open)return json({error:orderingState(store,env).message},409);
   const ip=req.headers.get('cf-connecting-ip')||'unknown',bucket=(await digest(ip))+':'+Math.floor(Date.now()/3600000);
   const limited=await env.DB.prepare('INSERT INTO request_limits(bucket,count) VALUES(?,1) ON CONFLICT(bucket) DO UPDATE SET count=count+1 RETURNING count').bind(bucket).first();
   if(limited.count>60)return json({error:'Muitas tentativas. Aguarde antes de enviar outro pedido.'},429);
   const now=new Date(),id=crypto.randomUUID(),token=(await digest(crypto.randomUUID()+crypto.randomUUID())),order={...priced,id,createdAt:now.toISOString()};
   await env.DB.prepare('INSERT INTO orders(id,request_key,request_hash,tracking_token,created_at,updated_at,day,snapshot) VALUES(?,?,?,?,?,?,?,?) ON CONFLICT(request_key) DO NOTHING').bind(id,key,hash,token,order.createdAt,order.createdAt,localParts(now,store.timezone).day,JSON.stringify(order)).run();
   const saved=await env.DB.prepare('SELECT id,request_hash,tracking_token,status FROM orders WHERE request_key=?').bind(key).first();
   if(saved.request_hash!==hash)return json({error:'Pedido alterado. Revise novamente.'},409);
   if(saved.id===id&&env.PUSH_PUBLIC_KEY&&env.PUSH_PRIVATE_JWK){const delivery=sendOrderPush(env);if(ctx?.waitUntil)ctx.waitUntil(delivery);else await delivery;}
   return json({id:saved.id,token:saved.tracking_token,status:saved.status,totalCents:order.totalCents},201);
  }
  return json({error:'Rota inexistente.'},404);
 }catch(e){console.error('Order API failure',e?.message);return json({error:e instanceof SyntaxError?'Dados inválidos.':/SQLITE|D1_|database|binding/i.test(e.message)?'Não foi possível salvar o pedido. Tente novamente.':e.message},400);}
}
