import fs from 'node:fs';
import path from 'node:path';
const read=p=>fs.readFileSync(p,'utf8');
let html=read('web/original.html');
let js=[...html.matchAll(/<script\b[^>]*>([\s\S]*?)<\/script>/g)][0][1];
const configStart=js.indexOf("if(url==='/api/config')return ")+"if(url==='/api/config')return ".length;
const configEnd=js.indexOf(";if(url==='/api/availability')",configStart);
const config=JSON.parse(js.slice(configStart,configEnd));
config.deliveries=config.deliveries.map(delivery=>({...delivery,feeCents:500}));
const deliveryFeeLabel=(config.deliveries[0].feeCents/100).toLocaleString('pt-BR',{style:'currency',currency:'BRL'}).replace(/\u00a0/g,' ');
html=html.replaceAll('R$ 4,00',deliveryFeeLabel);
const descriptions={
  'costela':'Recheio com costela desfiada temperada ao molho de cerveja.',
  'massa-bolonhesa':'Molho de carne moída com tomate.',
  'massa-frango':'Macarrão com molho de frango desfiado com tomate e creme de leite.',
  'massa-calabresa':'Macarrão com calabresa picada, alho, cebola e molho branco.',
  'massa-4queijos':'Macarrão com molho de 4 queijos (Cheddar, Muçarela, Cream Cheese e Catupiry) com tempero do chefe.',
  'massa-alho':'Macarrão temperado ao molho de alho italiano.',
  'esfiha-carne-seca':'Esfiha de carne seca com cebola crispy.',
  'esfiha-frango':'Esfiha com frango cremoso e cebola crispy.',
  'esfiha-carne-limao':'Esfiha de carne moída com toque de limão.',
  'esfiha-calabresa':'Esfiha de calabresa.',
  'esfiha-calabresa-acebolada':'Esfiha de calabresa acebolada.',
  'esfiha-4queijos':'Esfiha de 4 queijos (Cheddar, Muçarela, Cream Cheese e Catupiry) com tempero do chefe.'
};
const sweets=[
  ['doce-morango-branco','Morango Nevado','Morango com chocolate branco.',990],
  ['doce-morango-preto','Sensação Dupla','Morango com chocolate preto.',990],
  ['doce-chocolates','Esfiha Duo','Chocolate preto e branco.',899],
  ['doce-mm','Confete Crocante','M&M com chocolate preto.',899],
  ['doce-negresco','Negresco Branco','Negresco com chocolate branco.',899],
  ['doce-prestigio','Prestígio Cremoso','Prestígio com chocolate preto.',899],
  ['doce-uva-verde','Fondue de Uva Verde','Uva verde sem caroço e chocolate preto.',990],
  ['doce-romeu-julieta','Romeu e Julieta','Muçarela, Cream Cheese e goiabada.',899]
];
for(const p of config.products)if(descriptions[p.id])p.description=descriptions[p.id];
const sweetPlaceholder='data:image/svg+xml;base64,'+Buffer.from('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 640 400"><rect width="640" height="400" fill="#211b17"/><circle cx="320" cy="160" r="70" fill="#d6a353"/><circle cx="320" cy="160" r="52" fill="#6c3926"/><text x="320" y="285" text-anchor="middle" fill="#fff2d9" font-family="sans-serif" font-size="25">Foto em breve</text></svg>').toString('base64');
for(const [id,name,description,priceCents] of sweets){
  const previous=config.products.find(p=>p.id===id);
  if(previous)Object.assign(previous,{name,description,priceCents,category:'Esfihas Doces'});
  else config.products.push({id,name,description,priceCents,category:'Esfihas Doces',image:sweetPlaceholder,illustrative:true,imageLabel:'Foto em breve',featured:false});
}
const savoryPlaceholder=sweetPlaceholder;
for(const [id,name,description] of [
  ['esfiha-costela','Costela','Recheio com costela desfiada temperada ao molho de cerveja.'],
  ['esfiha-strogonoff-carne','Estrogonofe de Carne','Patinho picado temperado com molho do chefe, purê de batata, queijo muçarela, bacon e batata palha.']
])config.products.push({id,name,description,priceCents:899,category:'Esfihas Salgadas',image:savoryPlaceholder,illustrative:true,imageLabel:'Foto em breve',featured:false});
const beverages=JSON.parse(read('web/beverages.json'));
const additions={
  'Macarrão no Pote':[
    ['massa-cheff','Macarrão do Cheff',3890,'Macarrão com molho italiano com manjericão, tiras de carne e bacon, tomates descascados, tempero do cheff, finalizado com rodelas de tomate temperadas no vinagre balsâmico e queijo muçarela.']
  ],
  'Sobremesas':[
    ['sob-mini-churros','Mini Churros',1200,'24 unidades.'],
    ['sob-mini-pastel','Mini Pastel Doce',1200,'5 unidades.'],
    ['sob-doce-engano','Doce Engano',null,'Batata frita com açúcar refinado e canela, calda de caramelo e uma bola de sorvete.']
  ],
  'Drinks':[
    ['drink-oasis','Oásis Tropical',3200,'Abacaxi com hortelã e 150 ml de vodca.'],
    ['drink-ouro','Ouro Tropical',3200,'Maracujá com 150 ml de vodca.'],
    ['drink-morango','Morango Selvagem',3200,'Morango com 150 ml de vodca.'],
    ['drink-veludo','Veludo Vermelho',3200,'Frutas vermelhas com 150 ml de vodca.'],
    ['drink-temperadinho','Temperadinho',3200,'Laranja com 50 ml de vodca.'],
    ['drink-floresta','Floresta Vermelha',3400,'Frutas vermelhas com 50 ml de gin.'],
    ['drink-citricos','Refrescantes e Cítricos',3400,'Laranja com 50 ml de gin.'],
    ['drink-tropical','Tropical',3400,'Abacaxi com hortelã e 50 ml de gin.'],
    ['drink-passion','Gin Passion',3400,'Maracujá com 50 ml de gin.'],
    ['drink-orvalho','Orvalho Rubro',3400,'Morango com 50 ml de gin.'],
    ['drink-maca','Gin Maçã Verde',3600,'Maçã verde com folhas de hortelã, uma lata de tônica e 50 ml de gin.'],
    ['drink-framboesa','Gin Framboesa e Laranja',3600,'Framboesa com laranja, uma lata de tônica e 50 ml de gin.'],
    ['drink-siciliano','Gin Limão Siciliano',3600,'Limão siciliano, uma lata de tônica e 50 ml de gin.'],
    ['drink-black-volt','Black Volt',null,'Black Label com energético.'],
    ['drink-red-power','Red Power',null,'Red Label com energético.'],
    ['drink-cavalo','Cavalo de Troia',null,'White Horse (Cavalo Branco) com energético.'],
    ['drink-old-volt','Old Volt',null,'Old Parr com energético.']
  ],
  'Drinks sem álcool':[
    ['mock-frescor','Frescor da Serra',2000,'Maçã verde com folhas de hortelã e água mineral com gás.'],
    ['mock-rubi','Rubi Cítrico',2000,'Framboesa com laranja e água com gás.'],
    ['mock-siciliano','Siciliano Fizz',2000,'Limão siciliano com água com gás.']
  ]
};
for(const [category,items] of Object.entries(additions))for(const [id,name,priceCents,description] of items){const photo=id==='massa-cheff'?'/drinks/massa-cheff.jpg':null;config.products.push({id,name,priceCents,category,description,image:photo||sweetPlaceholder,illustrative:true,imageLabel:photo?'Foto ilustrativa':'Foto em breve',featured:false});}
config.products=config.products.filter(p=>p.category!=='Bebidas');
for(const [category,items] of Object.entries(beverages))for(const [name,priceCents,photo,description] of items){const id='beb-'+({'coke-ks':'coca-cola-290-ml','coke-zero-ks':'coca-cola-zero-290-ml','tubaina600':'refrigerante-tubaina'}[photo]||name.normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().replace(/[^a-z0-9]+/g,'-').replace(/-$/,''));const photoFile=fs.existsSync('web/drinks/'+photo+'-cutout.png')?photo+'-cutout.png':photo+(fs.existsSync('web/drinks/'+photo+'.jpg')?'.jpg':fs.existsSync('web/drinks/'+photo+'.webp')?'.webp':'.svg');config.products.push({id,name,priceCents,category,description:description||'Escolha a quantidade e adicione ao seu pedido.',image:'/drinks/'+photoFile,illustrative:true,imageLabel:'Imagem ilustrativa',featured:false});}
js=js.replaceAll('config.products[slide]','config.products.filter(p=>p.featured!==false)[slide]').replaceAll('config.products.length','config.products.filter(p=>p.featured!==false).length');
js=js.replace("button('+ Adicionar',()=>change(p.id,1),'add')","Number.isSafeInteger(p.priceCents)?button('+ Adicionar',()=>change(p.id,1),'add'):button('Consultar restaurante',()=>window.open('https://wa.me/'+config.whatsapp+'?text='+encodeURIComponent('Olá! Gostaria de consultar o preço de '+p.name+'.'),'_blank','noopener'),'add')");
js=js.replace("const selected=()=>config.products.filter(p=>Number.isInteger(cart[p.id])&&cart[p.id]>0)","const selected=()=>config.products.filter(p=>Number.isSafeInteger(p.priceCents)&&Number.isInteger(cart[p.id])&&cart[p.id]>0)");
const apiStart=js.indexOf('async function api('),apiEnd=js.indexOf('\n',apiStart);
js=js.slice(0,apiStart)+`async function api(url,options){const response=await fetch(url,options);const value=await response.json();if(!response.ok)throw Error(value.error||'Não foi possível enviar. Tente novamente.');return value}`+js.slice(apiEnd);
const nativeStart=js.indexOf('function directWhatsappUrl()'),nativeEnd=js.indexOf("if(location.protocol===",nativeStart);
if(nativeStart<0||nativeEnd<0)throw Error('Checkout de origem não reconhecido.');
js=js.slice(0,nativeStart)+read('web/checkout.js')+'\n'+js.slice(nativeEnd);
const legacyInstallStart=js.indexOf("if(location.protocol==='https:'"),legacyInstallEnd=js.indexOf('\ninit();',legacyInstallStart);
if(legacyInstallStart<0||legacyInstallEnd<0)throw Error('Trecho de instalação legado não encontrado.');
js=js.slice(0,legacyInstallStart)+js.slice(legacyInstallEnd);
js=js.replace("$('continue').textContent=n>=2?'Enviar pedido ao restaurante':'Continuar'","$('continue').textContent=n>=2?'Enviar pedido ao restaurante':'Continuar'");
new Function(js);new Function(read('web/panel.js'));
html=html.replace(/<script\b[^>]*>[\s\S]*?<\/script>/,()=>'<script>'+js+'</script>');
html=html.replace('Esta consulta não registra um pedido no painel.','O pedido será recebido diretamente pelo restaurante.');
html=html.replace('Envie a mensagem no WhatsApp e aguarde a confirmação da lanchonete.','Envie o pedido e acompanhe a confirmação do restaurante.');
html=html.replace('</footer>',' · <a href="/admin">Painel do restaurante</a></footer>');
html=html.replace(/<div class="opening">[\s\S]*?<\/div>/,'');
html=html.replace('<footer>',read('web/store-info.html')+'<footer>');
html=html.replace('</head>','<style>'+read('web/store-info.css')+'</style></head>');
html=html.replace('<body>','<body>'+read('web/install-app.html'));
html=html.replace('</head>','<link rel="stylesheet" href="/install-app.css"><meta name="mobile-web-app-capable" content="yes"><meta name="apple-mobile-web-app-title" content="Batata Club"></head>');
html=html.replace('</body>','<script src="/install-app.js" defer></script></body>');
html=html.replace('<button id="topDeliveries">Entregas</button>','<button id="topDeliveries">Entregas</button><a class="fee-nav" href="#delivery-info">Entrega · '+deliveryFeeLabel+'</a>');
html=html.replace('<section class="store-info"','<section id="delivery-info" class="store-info"');
html=html.replace('<strong>Sua sacola</strong>','<strong>Sua sacola</strong><span class="bag-delivery">Entrega em Campina da Lagoa · '+deliveryFeeLabel+'</span>');
const assets={'/primeiro-acesso':{body:read('web/first-access.html'),type:'text/html; charset=utf-8'},'/first-access.js':{body:read('web/first-access.js'),type:'text/javascript; charset=utf-8'},'/':{body:html,type:'text/html; charset=utf-8'},'/admin':{body:read('web/admin.html'),type:'text/html; charset=utf-8'},'/panel.js':{body:read('web/panel.js'),type:'text/javascript; charset=utf-8'},'/panel.css':{body:read('web/panel.css'),type:'text/css; charset=utf-8'}};
assets['/clickfood-panel.js']={body:read('web/clickfood-panel.js'),type:'text/javascript; charset=utf-8'};
for(const name of ['manifest.webmanifest','sw.js'])assets['/'+name]={body:read('web/'+name),type:name.endsWith('.js')?'text/javascript':'application/manifest+json'};
assets['/install-app.js']={body:read('web/install-app.js'),type:'text/javascript; charset=utf-8'};
assets['/install-app.css']={body:read('web/install-app.css'),type:'text/css; charset=utf-8'};
for(const name of ['icon-192.png','icon-512.png'])assets['/'+name]={body:fs.readFileSync('web/'+name).toString('base64'),type:'image/png',base64:true};
assets['/order-alert.mp3']={body:fs.readFileSync('web/order-alert.mp3').toString('base64'),type:'audio/mpeg',base64:true};
for(const name of fs.readdirSync('web/drinks').filter(n=>/\.(png|jpg|webp|svg)$/.test(n)&&!(n.endsWith('.jpg')&&fs.existsSync('web/drinks/'+n.replace('.jpg','-cutout.png')))))assets['/drinks/'+name]={body:fs.readFileSync('web/drinks/'+name).toString('base64'),type:name.endsWith('.svg')?'image/svg+xml':name.endsWith('.png')?'image/png':name.endsWith('.webp')?'image/webp':'image/jpeg',base64:true};
let api=read('worker/api.mjs').replace(/^import [^\r\n]*\r?\n/gm,'').replaceAll('export ','');
for(const module of ['clickfood-reports.mjs','clickfood-local.mjs'])api+='\n'+read('worker/'+module).replace(/^import [^\r\n]*\r?\n/gm,'').replace(/^const json=[^\r\n]*\r?\n/m,'').replaceAll('export ','');
let domain=read('worker/domain.mjs').replaceAll('export ','');
let worker=domain+'\n'+api+'\nconst store='+JSON.stringify(config)+';\nconst assets='+JSON.stringify(assets)+`;\nexport default {async fetch(request,env){const url=new URL(request.url);if(url.pathname.startsWith('/api/'))return api(request,env,store);const asset=assets[url.pathname==='/'||url.pathname==='/index.html'?'/':url.pathname];if(!asset)return new Response('Página não encontrada',{status:404});if(!['GET','HEAD'].includes(request.method))return new Response('Método inválido',{status:405});const body=asset.base64?Uint8Array.from(atob(asset.body),c=>c.charCodeAt(0)):asset.body;return new Response(request.method==='HEAD'?null:body,{headers:{'Content-Type':asset.type,'Cache-Control':'no-store','X-Content-Type-Options':'nosniff','Referrer-Policy':'same-origin','Content-Security-Policy':"default-src 'self'; script-src 'self' 'unsafe-inline'; style-src 'self' 'unsafe-inline'; img-src 'self' data:; connect-src 'self'; base-uri 'self'; form-action 'self'"}})}};`;
worker=worker.replace('async fetch(request,env){','async fetch(request,env,ctx){').replace('return api(request,env,store);','return api(request,env,store,ctx);');
fs.mkdirSync('dist/server',{recursive:true});fs.mkdirSync('dist/.openai',{recursive:true});fs.writeFileSync('dist/server/index.js',worker);fs.copyFileSync('.openai/hosting.json','dist/.openai/hosting.json');fs.writeFileSync('worker/store.json',JSON.stringify(config));console.log('Worker construído; cardápio, painel e API de pedidos.');
