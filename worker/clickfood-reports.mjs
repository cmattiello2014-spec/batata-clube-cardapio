const json=(value,status=200)=>new Response(JSON.stringify(value),{status,headers:{'Content-Type':'application/json; charset=utf-8','Cache-Control':'no-store'}});
export async function monthlyReport(req,env){

 const month=new URL(req.url).searchParams.get('month')||'';
 if(!/^\d{4}-(0[1-9]|1[0-2])$/.test(month))return json({error:'Mês inválido.'},400);
 const [year,m]=month.split('-').map(Number),count=new Date(Date.UTC(year,m,0)).getUTCDate(),days=Array.from({length:count},(_,i)=>({day:month+'-'+String(i+1).padStart(2,'0'),value:0,units:0,orders:0,products:Object.create(null)})),products=Object.create(null);
 const rows=await env.DB.prepare("SELECT day,snapshot FROM orders WHERE day>=? AND day<=? AND status='completed'").bind(days[0].day,days.at(-1).day).all();
 for(const row of rows.results){const d=days[Number(row.day.slice(-2))-1];if(!d)continue;let o;try{o=JSON.parse(row.snapshot)}catch{continue}d.orders++;const seen=new Set();for(const item of o.items||[]){const name=String(item.name||'Produto').split(/ — (?:Sabores|Adicionais):/)[0],units=Number(item.quantity)||0,value=Number(item.lineCents)||0;if(units<0||value<0)continue;d.units+=units;d.value+=value;const p=d.products[name]??={units:0,value:0,orders:0},all=products[name]??={units:0,value:0,orders:0};p.units+=units;p.value+=value;all.units+=units;all.value+=value;if(!seen.has(name)){seen.add(name);p.orders++;all.orders++}}}
 return json({month,days,products});
}

const openTableRows = `FROM orders WHERE status <> 'cancelled'
 AND json_extract(snapshot,'$.mode')='table'
 AND json_extract(snapshot,'$.tableClosedAt') IS NULL
 AND trim(json_extract(snapshot,'$.address.number'))=?`;

export async function tableAccount(req,env){

 const closing=req.method==='POST';
 if(closing && req.headers.get('origin')!==new URL(req.url).origin)return json({error:'Origem inválida.'},403);
 const input=closing?await req.json():Object.fromEntries(new URL(req.url).searchParams);
 const table=String(input.table||'').trim();
 if(!table||table.length>50)return json({error:'Informe a mesa.'},400);
 if(closing){
  if(!['pix','cash','credit','debit'].includes(input.method)||!Array.isArray(input.ids)||!input.ids.length)return json({error:'Confira os pedidos e o pagamento.'},400);
  const now=new Date().toISOString();
  const result=await env.DB.prepare(`WITH bill AS MATERIALIZED (SELECT id ${openTableRows})
   UPDATE orders SET snapshot=json_set(snapshot,'$.tableClosedAt',?,'$.payment.method',?,'$.status','completed'),status='completed',updated_at=?,pix_checked=CASE WHEN ?='pix' THEN 1 ELSE pix_checked END
   WHERE id IN (SELECT id FROM bill) AND (SELECT count(*) FROM bill)=?
   AND NOT EXISTS (SELECT id FROM bill EXCEPT SELECT value FROM json_each(?))`)
   .bind(table,now,input.method,now,input.method,input.ids.length,JSON.stringify(input.ids)).run();
  if(!result.meta.changes)return json({error:'A conta mudou. Consulte a mesa novamente antes de confirmar.'},409);
  return json({ok:true});
 }
 const rows=await env.DB.prepare('SELECT snapshot '+openTableRows+' ORDER BY created_at').bind(table).all();
 return json({orders:rows.results.map(row=>JSON.parse(row.snapshot))});
}
