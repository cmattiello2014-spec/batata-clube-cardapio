(()=>{
 const byId=id=>document.getElementById(id),banner=byId('installBanner'),button=byId('installApp'),dialog=byId('installHelp'),nativeButton=byId('installNative'),feedback=byId('installFeedback');
 if(!banner||!button||!dialog)return;
 let deferredPrompt=null,prompting=false;
 const displayMode=window.matchMedia('(display-mode: standalone)'),fullscreen=window.matchMedia('(display-mode: fullscreen)');
 const installed=()=>displayMode.matches||fullscreen.matches||navigator.standalone===true;
 const isApple=/iPhone|iPad|iPod/i.test(navigator.userAgent)||(navigator.platform==='MacIntel'&&navigator.maxTouchPoints>1);
 const tabs=[byId('installTabIphone'),byId('installTabAndroid')];
 function selectTab(index,focus=false){tabs.forEach((tab,i)=>{tab.setAttribute('aria-selected',String(i===index));tab.tabIndex=i===index?0:-1;byId(tab.getAttribute('aria-controls')).hidden=i!==index});if(focus)tabs[index].focus()}
 function sync(){banner.hidden=installed();nativeButton.hidden=!deferredPrompt||installed()||isApple;if(installed()&&dialog.open)dialog.close()}
 function showHelp(){feedback.textContent='';selectTab(isApple?0:1);sync();if(!dialog.open)dialog.showModal()}
 async function requestInstall(){if(prompting)return;if(!deferredPrompt||isApple){showHelp();return}const event=deferredPrompt;deferredPrompt=null;prompting=true;button.disabled=true;nativeButton.disabled=true;try{await event.prompt();const choice=await event.userChoice;if(choice.outcome==='accepted'){if(dialog.open)dialog.close()}else showHelp()}catch{showHelp();feedback.textContent='Use o menu do navegador e siga as instruções acima.'}finally{prompting=false;button.disabled=false;nativeButton.disabled=false;sync()}}
 button.addEventListener('click',requestInstall);nativeButton.addEventListener('click',requestInstall);
 tabs.forEach((tab,i)=>{tab.addEventListener('click',()=>selectTab(i));tab.addEventListener('keydown',event=>{if(!['ArrowLeft','ArrowRight','Home','End'].includes(event.key))return;event.preventDefault();selectTab(event.key==='Home'?0:event.key==='End'?1:1-i,true)})});
 byId('closeInstallHelp').addEventListener('click',()=>dialog.close());
 dialog.addEventListener('click',event=>{if(event.target!==dialog)return;const box=dialog.getBoundingClientRect();if(event.clientX<box.left||event.clientX>box.right||event.clientY<box.top||event.clientY>box.bottom)dialog.close()});
 window.addEventListener('beforeinstallprompt',event=>{event.preventDefault();deferredPrompt=event;sync()});
 window.addEventListener('appinstalled',()=>{deferredPrompt=null;banner.hidden=true;if(dialog.open)dialog.close()});
 displayMode.addEventListener?.('change',sync);fullscreen.addEventListener?.('change',sync);
 byId('installEmbeddedHint').hidden=!/Instagram|FBAN|FBAV|WhatsApp|; wv\)/i.test(navigator.userAgent);
 byId('copyInstallLink').addEventListener('click',async()=>{const url=new URL('/',location.href).href;try{await navigator.clipboard.writeText(url);feedback.textContent='Link copiado! Abra-o no Safari (iPhone) ou Chrome (Android).'}catch{feedback.textContent='Copie e abra este link no navegador: '+url}});
 if('serviceWorker'in navigator&&window.self===window.top&&(location.protocol==='https:'||['localhost','127.0.0.1'].includes(location.hostname)))navigator.serviceWorker.register('/sw.js',{scope:'/'}).catch(()=>{});
 sync();
})();
