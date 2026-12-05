export function localParts(date, timezone) {
  const parts = Object.fromEntries(new Intl.DateTimeFormat('en-CA', {timeZone:timezone, year:'numeric', month:'2-digit', day:'2-digit', hour:'2-digit', minute:'2-digit', hourCycle:'h23', weekday:'short'}).formatToParts(date).map(p=>[p.type,p.value]));
  return {...parts, day:`${parts.year}-${parts.month}-${parts.day}`, weekday:['Sun','Mon','Tue','Wed','Thu','Fri','Sat'].indexOf(parts.weekday), minute:Number(parts.hour)*60+Number(parts.minute)};
}
const minutes = time => Number(time.slice(0,2))*60+Number(time.slice(3));
export function availability(store, now=new Date()) {
  const local=localParts(now,store.timezone);
  const today=store.schedule.filter(s=>s.day===local.weekday);
  const open=today.some(s=>local.minute>=minutes(s.open)&&local.minute<minutes(s.close));
  const days=['domingo','segunda-feira','terça-feira','quarta-feira','quinta-feira','sexta-feira','sábado'];
  const next=Array.from({length:8},(_,offset)=>({offset, periods:store.schedule.filter(s=>s.day===(local.weekday+offset)%7 && (offset>0 || minutes(s.open)>local.minute))})).find(x=>x.periods.length);
  const nextText=next ? `${next.offset===0?'hoje':days[(local.weekday+next.offset)%7]}, ${next.periods.sort((a,b)=>a.open.localeCompare(b.open))[0].open}`:'a confirmar';
  const slots=store.schedule.map(s=>`${days[s.day]} (${s.open}–${s.close})`).join(', ');
  let message=today.length?store.messages.closedHours.replace('{PROXIMO}',nextText):store.messages.closedDay.replace('{DIAS}',slots||'dias a confirmar').replace('{ABERTURA}',store.schedule[0]?.open||'a confirmar').replace('{ENCERRAMENTO}',store.schedule[0]?.close||'a confirmar');
  if(!store.orderingEnabled)message=store.messages.pending;
  return {open:store.orderingEnabled&&open, message, next:nextText};
}
export function priceOrder(store, input) {
  const fail=message=>{throw new Error(message)};
  if(!Array.isArray(input.items)||!input.items.length||input.items.length>100)fail('Escolha os produtos.');
  const ids=new Set();
  const items=input.items.map(item=>{
    const product=store.products.find(p=>p.id===item.id);
    if(!product||ids.has(item.id)||!Number.isInteger(item.quantity)||item.quantity<1||item.quantity>99)fail('Produto ou quantidade inválida.');
    ids.add(item.id);
    if(!Number.isSafeInteger(product.priceCents)||product.priceCents<0)fail('Há produtos com preço sob consulta.');
    return {id:product.id,name:product.name,quantity:item.quantity,unitCents:product.priceCents,lineCents:product.priceCents*item.quantity};
  });
  if(input.mode==='table'){const name=typeof input.address?.name==='string'?input.address.name.trim():'';const table=typeof input.table==='string'?input.table.trim():'';if(!name||name.length>200)fail('Informe o nome do cliente.');if(!/^[1-9][0-9]{0,3}$/.test(table))fail('Informe o número da mesa.');if(typeof input.notes!=='string'||input.notes.length>1000)fail('Observações devem ter até 1000 caracteres.');const subtotalCents=items.reduce((n,p)=>n+p.lineCents,0);if(!Number.isSafeInteger(subtotalCents))fail('Total inválido.');return {mode:'table',channel:'local',table,items,subtotalCents,deliveryCents:0,totalCents:subtotalCents,address:{name,street:'Mesa',number:table,district:'No local',city:'',reference:'',location:'',noNumber:false},notes:input.notes,payment:{method:'pending',needsChange:false,changeCents:null}};}
  const address=input.address||{};if(address.phone!==undefined&&!/^[1-9][0-9][0-9]{8,9}$/.test(String(address.phone)))fail('Informe WhatsApp válido com DDD.');
  for(const key of ['name','street','district','city'])if(typeof address[key]!=='string'||!address[key].trim()||address[key].length>200)fail('Preencha nome, rua, bairro e cidade.');
  if(address.noNumber ? !address.reference?.trim() : !address.number?.trim())fail('Informe número ou referência para endereço sem número.');
  for(const key of ['number','reference','location'])if(address[key]&&(typeof address[key]!=='string'||address[key].length>500))fail('Endereço inválido.');
  if(address.location&&!/^https:\/\/(www\.)?(google\.com\/maps|maps\.google\.com|maps\.app\.goo\.gl)\//.test(address.location))fail('Informe um link válido do Google Maps.');
  const delivery=store.deliveries.find(d=>d.city.toLocaleLowerCase()===address.city.trim().toLocaleLowerCase());
  if(!delivery||!Number.isSafeInteger(delivery.feeCents)||delivery.feeCents<0)fail('Cidade sem entrega configurada.');
  const subtotalCents=items.reduce((n,p)=>n+p.lineCents,0), totalCents=subtotalCents+delivery.feeCents;
  if(!Number.isSafeInteger(totalCents))fail('Total inválido.');
  const payment=input.payment||{};
  if(!store.payments.includes(payment.method))fail('Selecione o pagamento.');
  if(payment.method==='pix'&&!store.pixKey)fail('Chave PIX ainda não configurada.');
  if(payment.method==='cash'&&payment.needsChange&&(!Number.isSafeInteger(payment.changeCents)||payment.changeCents<totalCents))fail('O valor para troco deve cobrir o total.');
  if(typeof input.notes!=='string'||input.notes.length>1000)fail('Observações devem ter até 1000 caracteres.');
  return {items,subtotalCents,deliveryCents:delivery.feeCents,totalCents,address,notes:input.notes,payment};
}
export const money=cents=>new Intl.NumberFormat('pt-BR',{style:'currency',currency:'BRL'}).format(cents/100);
export function whatsapp(store,order) {
  const a=order.address,p=order.payment;
  const clean=value=>String(value||'').replace(/[*_~`]/g,'');
  const pay={pix:'PIX — comprovante a enviar',cash:'Dinheiro',debit:'Cartão de débito na entrega',credit:'Cartão de crédito na entrega'}[p.method];
  return `*${clean(store.name)}*\nPedido ${order.id}\n\n*PRODUTOS*\n${order.items.map(i=>`${i.quantity} × ${clean(i.name)} — ${money(i.lineCents)}`).join('\n')}\n\nEntrega: ${money(order.deliveryCents)}\n*TOTAL DO PEDIDO: ${money(order.totalCents)}*\n\nObservações: ${clean(order.notes)||'Nenhuma'}\nCliente: ${clean(a.name)}\nEndereço: ${clean(a.street)}, ${a.noNumber?'S/N':clean(a.number)} — ${clean(a.district)}, ${clean(a.city)}\nReferência: ${clean(a.reference)||'Não informada'}${a.location?'\nLocalização: '+a.location:''}\nPagamento: ${pay}${p.method==='cash'?'\nTroco: '+(p.needsChange?'para '+money(p.changeCents):'não precisa'):''}`;
}
