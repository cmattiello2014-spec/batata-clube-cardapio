import {test} from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';

const source=fs.readFileSync(new URL('../web/panel.js',import.meta.url),'utf8');
const line=prefix=>source.split('\n').find(s=>s.startsWith(prefix));
test('alerta apenas pedidos novos recebidos após abrir o painel, sem repetir ao atualizar ou trocar data',()=>{
 const day='2026-11-24',start=Date.parse(day+'T18:00:00Z');
 const context=vm.createContext({today:()=>day,seenByDay:new Map(),panelStartedAt:start});
 vm.runInContext(line('function findIncoming'),context);
 const order=(id,createdAt,status='new')=>({id,createdAt,status});
 const old=order('old',day+'T17:00:00Z'),fresh=order('fresh',day+'T18:01:00Z'),done=order('done',day+'T18:02:00Z','completed');
 assert.equal(context.findIncoming(day,[old]).length,0);
 assert.equal(context.findIncoming(day,[old,fresh,done])[0].id,'fresh');
 assert.equal(context.findIncoming(day,[old,fresh,done]).length,0);
 assert.equal(context.findIncoming('2026-11-23',[fresh]).length,0);
 assert.equal(context.findIncoming(day,[old,fresh,done]).length,0);
 assert.equal(context.findIncoming(day,[old,fresh,order('next',day+'T18:03:00Z')])[0].id,'next');
});
test('desbloquear áudio ao voltar à aba não reproduz alertas pendentes',()=>{
 assert.ok(!line('async function unlockSound').includes('playChime'));
 assert.ok(!source.includes('pendingSound'));
 assert.ok(!line("if('serviceWorker'in navigator)navigator.serviceWorker.addEventListener('message'").includes('playOrderSound'));
});
test('pop-ups persistem sem repetir a cada atualização e somem ao finalizar',()=>{let changes=0;const notice={};const context=vm.createContext({pendingSignature:null,toastArea:{replaceChildren(...items){changes++;this.items=items}},showNewOrderToast:o=>o.id,$:()=>notice,pushRegistration:null});vm.runInContext(line('function syncPendingToasts'),context);const a={id:'a',status:'new',totalCents:1000},b={id:'b',status:'delivery',totalCents:2000};context.syncPendingToasts([a,b]);assert.equal(changes,1);assert.equal(notice.hidden,false);context.syncPendingToasts([a,b]);assert.equal(changes,1);context.syncPendingToasts([{...a,status:'preparing'},b]);assert.equal(changes,2);context.syncPendingToasts([b]);assert.equal(changes,3);context.syncPendingToasts([]);assert.equal(notice.hidden,true);assert.equal(changes,4)});
