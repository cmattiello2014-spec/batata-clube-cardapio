import {test} from 'node:test';
import assert from 'node:assert/strict';
import vm from 'node:vm';
import fs from 'node:fs';
const worker=fs.readFileSync(new URL('../web/sw.js',import.meta.url),'utf8');
test('push exibe notificação nativa e avisa painel mesmo em outra aba ou se o pop-up falhar',async()=>{
 for(const shouldFail of [false,true]){
  const events={},messages=[],native=[];
  const panel={url:'https://test.example/admin?v=21',postMessage:value=>messages.push(value)};
  const other={url:'https://test.example/',postMessage:()=>assert.fail('cardápio do cliente não deve receber aviso')};
  const self={addEventListener:(name,fn)=>events[name]=fn,registration:{showNotification:async(title,options)=>{native.push({title,options});if(shouldFail)throw Error('notificações bloqueadas')}},clients:{matchAll:async()=>[panel,other]}};
  vm.runInNewContext(worker,{self,URL});let done;events.push({waitUntil:p=>done=p});await done;
  assert.equal(native.length,1);assert.equal(native[0].options.requireInteraction,true);assert.equal(native[0].options.silent,false);assert.equal(messages.length,1);assert.equal(messages[0].type,'batata-new-order');assert.equal(messages[0].shown,!shouldFail);
 }
});
