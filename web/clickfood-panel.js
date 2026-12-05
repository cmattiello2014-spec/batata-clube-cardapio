(()=>{
 const panel=document.getElementById('panel');
 const box=document.createElement('section');box.className='notice';
 box.innerHTML='<div class="toolbar"><h2>Modalidade de atendimento</h2><button id="newLocal" type="button">＋ Pedido no local</button></div><div class="toolbar"><label>Canal <select id="orderChannel"><option value="all">Todos os pedidos</option><option value="online">Delivery</option><option value="local">Mesa / balcão / retirada</option></select></label></div><p>Registre pedidos no local, consulte o relatório do dia e imprima comandas.</p>';
 panel.prepend(box);
 const test=document.createElement('button');test.type='button';test.textContent='🔔 Testar som e aviso';test.className='secondary';box.querySelector('.toolbar').append(test);
 test.onclick=async()=>{soundOn=true;try{localStorage.setItem('batataPanelSoundV2','on')}catch{}updateSound();await unlockSound();beep();const toast=showNewOrderToast({id:'TESTE000',day:today(),status:'new',totalCents:0});toast.querySelector('strong').textContent='Notificação de teste';toast.querySelector('p').textContent='O aviso aparece aqui quando um novo pedido chega.';const open=toast.querySelector('button');open.textContent='Fechar teste';open.onclick=()=>toast.remove();toastArea.prepend(toast);setTimeout(()=>toast.remove(),12000)};
 const dialog=document.createElement('dialog');dialog.innerHTML='<form id="localOrderForm"><h2>Novo pedido no local</h2><label>Atendimento <select name="mode"><option value="Mesa">Mesa</option><option value="Balcão">Balcão</option><option value="Retirada">Retirada</option></select></label><label>Mesa / identificação <input name="table" maxlength="50" required></label><label>Cliente (opcional) <input name="customer" maxlength="100"></label><label>Pagamento <select name="payment"><option value="pending">A pagar no local</option><option value="pix">PIX</option><option value="cash">Dinheiro</option><option value="debit">Débito</option><option value="credit">Crédito</option></select></label><div id="localLines"></div><button type="button" id="addLocalLine">＋ Adicionar item</button><label>Observações <textarea name="notes" maxlength="500"></textarea></label><p id="localMessage" role="status"></p><div class="toolbar"><button type="button" id="closeLocal">Fechar</button><button type="submit">Registrar pedido</button></div></form>';document.body.append(dialog);
 let catalog=[];const lines=document.getElementById('localLines');
 function appendLine(){const row=document.createElement('div');row.className='toolbar';const select=document.createElement('select');select.setAttribute('aria-label','Produto');for(const p of catalog){const opt=document.createElement('option');opt.value=p.id;opt.textContent=p.name+' · '+money(p.priceCents);select.append(opt)}const qty=document.createElement('input');qty.type='number';qty.min='1';qty.max='99';qty.value='1';qty.required=true;qty.setAttribute('aria-label','Quantidade');const del=document.createElement('button');del.type='button';del.textContent='Remover';del.onclick=()=>row.remove();row.append(select,qty,del);lines.append(row)}
 document.getElementById('newLocal').onclick=async()=>{try{catalog=(await api('/api/config')).products.filter(p=>Number.isSafeInteger(p.priceCents));lines.replaceChildren();appendLine();document.getElementById('localMessage').textContent='';dialog.dataset.requestId=crypto.randomUUID();dialog.showModal()}catch(e){document.getElementById('error').textContent=e.message}};
 document.getElementById('addLocalLine').onclick=appendLine;document.getElementById('closeLocal').onclick=()=>dialog.close();
 document.getElementById('localOrderForm').onsubmit=async e=>{e.preventDefault();const f=e.currentTarget,send=f.querySelector('[type=submit]');send.disabled=true;try{const fields=Object.fromEntries(new FormData(f));const items=[...lines.children].map(row=>({id:row.querySelector('select').value,quantity:Number(row.querySelector('input').value)}));await post('local-order',{...fields,items,requestId:dialog.dataset.requestId});dialog.close();f.reset();await refresh()}catch(err){document.getElementById('localMessage').textContent=err.message}finally{send.disabled=false}};
 const originalRender=render;render=function(){const all=orders,channel=document.getElementById('orderChannel').value;if(channel!=='all')orders=all.filter(o=>channel==='local'?o.channel==='local':o.channel!=='local');try{originalRender()}finally{orders=all}};document.getElementById('orderChannel').onchange=render;
})();

(()=>{
 const root=document.createElement('section');root.className='daily-summary';root.innerHTML='<h2>Relatório mensal de vendas</h2><div class="toolbar"><label>Mês <input type="month" id="reportMonth"></label><button type="button" id="reportLoad">Consultar mês</button><label>Gráfico <select id="reportMetric"><option value="value">Valor dos produtos</option><option value="units">Unidades vendidas</option><option value="orders">Pedidos</option></select></label><label>Produto <select id="reportProduct"><option value="">Todos os produtos</option></select></label></div><p id="reportStatus" role="status"></p><div id="reportTotals" class="daily-grid"></div><h3>Vendas dia a dia</h3><div id="reportChart" class="month-chart"></div><h3>Produtos mais vendidos</h3><div id="reportRanking" class="month-ranking"></div><p class="daily-note">Pedidos concluídos, sem cancelados. Valores dos produtos, sem taxa de entrega.</p>';dailyPanel.after(root);
 const month=$('reportMonth'),metric=$('reportMetric'),product=$('reportProduct');month.value=today().slice(0,7);let data=null;
 const make=(tag,txt,cls)=>el(tag,txt,cls);
 function renderReport(){if(!data)return;const selected=product.value,filtered=selected?data.days.map(d=>({day:d.day,value:d.products[selected]?.value||0,units:d.products[selected]?.units||0,orders:d.products[selected]?.orders||0})):data.days;
 const totals=filtered.reduce((a,d)=>({value:a.value+d.value,units:a.units+d.units,orders:a.orders+d.orders}),{value:0,units:0,orders:0});$('reportTotals').replaceChildren(...[['Valor dos produtos',money(totals.value)],['Unidades vendidas',totals.units],['Pedidos concluídos',totals.orders]].map(([label,v])=>{const c=make('div',undefined,'daily-card');c.append(make('span',label),make('strong',v));return c}));
 const key=metric.value,max=Math.max(1,...filtered.map(d=>d[key]));$('reportChart').replaceChildren(...filtered.map(d=>{const c=make('div',undefined,'month-bar'),value=key==='value'?money(d[key]):String(d[key]);const bar=make('div',undefined,'month-fill');bar.style.height=(d[key]/max*100)+'%';c.title=d.day+' — '+value;c.append(make('span',value,'month-value'),bar,make('small',d.day.slice(-2)));return c}));
 const list=$('reportRanking'),rank=Object.entries(data.products).sort((a,b)=>b[1].units-a[1].units||b[1].value-a[1].value);list.replaceChildren(...rank.map(([name,p],i)=>{const r=make('div',undefined,'rank-row');r.append(make('span',(i+1)+'. '+name),make('strong',p.units+' un.'),make('span',money(p.value)));return r}));if(!rank.length)list.append(make('p','Nenhum produto vendido no mês.'));
 }
 async function load(){const current=month.value;if(!/^\d{4}-\d{2}$/.test(current))return;$('reportStatus').textContent='Carregando relatório…';try{const result=await api('/api/admin/monthly?month='+encodeURIComponent(current));if(month.value!==current)return;data=result;const prior=product.value;product.replaceChildren(new Option('Todos os produtos',''),...Object.keys(data.products).sort((a,b)=>a.localeCompare(b,'pt-BR')).map(n=>new Option(n,n)));if(Object.hasOwn(data.products,prior))product.value=prior;renderReport();$('reportStatus').textContent='Relatório atualizado.'}catch(e){$('reportStatus').textContent=e.message}}
 $('reportLoad').onclick=load;month.onchange=load;metric.onchange=renderReport;product.onchange=renderReport;
})();

(() => {
 const open=el('button','Fechar conta da mesa');
 $('newLocal').after(open);
 const dialog=document.createElement('dialog');
 const title=el('h2','Fechar conta da mesa'), label=el('label','Número da mesa'), table=el('input'), find=el('button','Consultar mesa'), details=el('div'), back=el('button','Voltar');
 dialog.className='table-bill';title.id='bill-title';dialog.setAttribute('aria-labelledby',title.id);const search=el('div',undefined,'bill-search');search.append(label,find);back.className='bill-back'; table.inputMode='numeric';label.append(table);dialog.append(title,search,details,back);document.body.append(dialog);
 open.onclick=()=>{table.value='';details.replaceChildren();dialog.showModal();table.focus()};
 back.onclick=()=>dialog.close();
 table.oninput=()=>details.replaceChildren();
 find.onclick=async()=>{
  const number=table.value.trim();details.replaceChildren();find.disabled=true;
  try{
   const result=await api('/api/admin/table?table='+encodeURIComponent(number));
   if(!dialog.open||number!==table.value.trim())return;
   if(!result.orders.length){details.append(el('p','Nenhum pedido em aberto nesta mesa.'));return}
   const groups=new Map();let total=0;
   for(const order of result.orders){
    const name=order.address.name.trim(),key=name.toLocaleLowerCase('pt-BR');
    if(!groups.has(key))groups.set(key,{name,orders:[]});
    groups.get(key).orders.push(order);total+=order.totalCents;
   }
   for(const group of groups.values()){
    const card=el('section',undefined,'bill-client'),heading=el('h3');heading.append(el('small','CLIENTE:'),document.createTextNode(group.name));card.append(heading);details.append(card);let subtotal=0;
    for(const order of group.orders){
     card.append(el('small','#'+order.id.slice(0,8).toUpperCase()+' · '+new Date(order.createdAt).toLocaleString('pt-BR',{dateStyle:'short',timeStyle:'short'})));
     const list=el('ul');for(const item of order.items){const row=el('li');row.append(el('span',item.quantity+' × '+item.name),el('b',money(item.lineCents)));list.append(row)}
     card.append(list);subtotal+=order.totalCents;
    }
    const sub=el('p',undefined,'bill-sub');sub.append(el('span','Subtotal'),el('b',money(subtotal)));card.append(sub);
   }
   const pay=el('select'), payLabel=el('label','Pagamento recebido');
   for(const [value,text] of [['','Selecione'],['pix','PIX'],['cash','Dinheiro'],['credit','Crédito'],['debit','Débito']])pay.add(new Option(text,value));
   payLabel.append(pay);const confirm=el('button','Confirmar recebimento e fechar mesa');confirm.disabled=true;pay.onchange=()=>confirm.disabled=!pay.value;
   const sum=el('div',undefined,'bill-total');sum.append(el('span','Total da mesa '+number),el('strong',money(total)));confirm.className='bill-confirm';details.append(sum,payLabel,confirm);
   confirm.onclick=async()=>{confirm.disabled=true;try{await post('table',{table:number,ids:result.orders.map(o=>o.id),method:pay.value});details.replaceChildren(el('p','Conta da mesa '+number+' fechada.'));await refresh()}catch(e){details.replaceChildren(el('p',e.message))}};
  }catch(e){details.append(el('p',e.message))}finally{find.disabled=false}
 };
})();
