/* Loads in <head> so the Christmas theme shows with no flash. */
(function(){try{if(localStorage.getItem('caper_xmas')==='1')document.documentElement.classList.add('xmas')}catch(e){}})();
/* Stale page check: if this page is older than version.json, drop the cached copy and reload once. */
(function(){
  try{
    var m=document.querySelector('meta[name="build"]');
    if(!m||!window.fetch)return;
    fetch('version.json?t='+Date.now(),{cache:'no-store'}).then(function(r){return r.json()}).then(function(j){
      if(!j||!j.v||j.v===m.content)return;
      var k='caper_reload_'+j.v;
      try{if(sessionStorage.getItem(k))return;sessionStorage.setItem(k,'1')}catch(e){}
      var go=function(){location.reload()};
      var jobs=[fetch(location.href,{cache:'reload'}).catch(function(){})];
      if(window.caches&&caches.keys)jobs.push(caches.keys().then(function(ks){return Promise.all(ks.map(function(x){return caches.delete(x)}))}).catch(function(){}));
      Promise.all(jobs).then(go,go);
    }).catch(function(){});
  }catch(e){}
})();
/* Short loading screen: home page only, once per visit, never for reduced motion. */
(function(){
  try{
    var p=location.pathname;
    if(!(/\/$|\/index\.html$/.test(p)))return;
    if(sessionStorage.getItem('caper_splash')||(window.matchMedia&&matchMedia('(prefers-reduced-motion: reduce)').matches))return;
    sessionStorage.setItem('caper_splash','1');
    var s=document.createElement('div');s.id='splash';s.setAttribute('aria-hidden','true');
    var h='<span class="ldr">';for(var i=0;i<13;i++)h+='<i style="--n:'+i+';--o:'+(0.1+i*0.075).toFixed(2)+'"></i>';
    s.innerHTML=h+'</span>';
    document.documentElement.appendChild(s);
    var t0=Date.now(),done=false;
    function hide(){if(done)return;done=true;s.classList.add('out');setTimeout(function(){s.remove()},400)}
    function ready(){setTimeout(hide,Math.max(0,550-(Date.now()-t0)))}
    if(document.readyState==='complete')ready();else addEventListener('load',ready);
    setTimeout(hide,1800);
  }catch(e){}
})();
