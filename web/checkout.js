let sending=false,sent=false,lastPayload='',trackingTimer;
const statusText={new:'Novo — aguardando o restaurante aceitar',preparing:'Em preparo',delivery:'Saiu para entrega',completed:'Concluído',cancelled:'Cancelado pelo restaurante'};
function receiptView(order){
 sent=true;try{localStorage.setItem('batataLastOrder',JSON.stringify(order));}catch{}
 drawBag();document.querySelectorAll('[data-step]').forEach(n=>n.hidden=true);$('back').hidden=true;$('continue').hidden=true;
 $('stepLabel').textContent='Pedido enviado';$('stepTitle').textContent='Recebemos seu pedido!';$('error').textContent='';
 let receipt=$('directReceipt');if(!receipt){receipt=el('section');receipt.id='directReceipt';$('orderForm').append(receipt)}
 receipt.replaceChildren(el('h3','Pedido #'+order.id.slice(0,8).toUpperCase()),el('p','Total: '+money(order.totalCents)),el('p','Aguarde o restaurante aceitar seu pedido.'));
 const state=el('p',statusText[order.status]||'Novo');state.setAttribute('role','status');state.style.fontWeight='bold';receipt.append(state);
 const track=async()=>{try{const r=await api('/api/track/'+order.token);state.textContent=statusText[r.status];if(['completed','cancelled'].includes(r.status))clearInterval(trackingTimer)}catch{state.textContent='Não foi possível atualizar o status. Seu pedido já foi enviado.'}};
 clearInterval(trackingTimer);track();trackingTimer=setInterval(track,10000);
}
$('orderForm').onsubmit=async event=>{
 event.preventDefault();if(sending||sent)return;
 try{validate();if(step===0){const state=await api('/api/availability');if(!state.open){info('Atendimento',state.message);return}}if(step<2){showStep(step+1);if(step===2)summary();return}
  const data=JSON.stringify(payload());if(data!==lastPayload){requestKey=crypto.randomUUID();lastPayload=data;}
  sending=true;$('continue').disabled=true;$('continue').textContent='Enviando pedido…';
  const order=await api('/api/orders',{method:'POST',headers:{'Content-Type':'application/json','Idempotency-Key':requestKey},body:data});cart={};try{localStorage.removeItem('batataCartV3')}catch{}receiptView(order);
 }catch(e){$('error').textContent=e.message}finally{sending=false;$('continue').disabled=false;if(!sent)$('continue').textContent=step===2?'Enviar pedido ao restaurante':'Continuar'}
};
const previousShowStep=showStep;
document.querySelector('[data-step="2"]').append($('summary'));
$('orderForm').addEventListener('input',()=>{if(step===2&&!sent)summary()});
$('orderForm').addEventListener('change',()=>{if(step===2&&!sent)summary()});
showStep=function(n){previousShowStep(n);$('sendWhatsapp').hidden=true;$('paymentWhatsapp').hidden=true;if(n===2){$('continue').textContent='Enviar pedido ao restaurante';summary();$('summary').hidden=false}};
$('review').onclick=()=>{const old=$('directReceipt');if(old)old.remove();sent=false;clearInterval(trackingTimer);drawBag();showStep(0);$('checkout').showModal()};
const rememberButton=el('button','Acompanhar último pedido');rememberButton.type='button';rememberButton.onclick=()=>{try{const old=JSON.parse(localStorage.getItem('batataLastOrder'));if(!old)return info('Pedido','Você ainda não enviou um pedido neste navegador.');$('checkout').showModal();receiptView(old)}catch{info('Pedido','Pedido não encontrado neste navegador.')}};document.querySelector('footer').append(rememberButton);
