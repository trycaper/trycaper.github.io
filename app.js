(function(){
  var sb=(window.CONFIG&&CONFIG.url&&CONFIG.key&&window.supabase)?window.supabase.createClient(CONFIG.url,CONFIG.key):null;
  var root=document.documentElement;
  function el(t,c,x){var n=document.createElement(t);if(c)n.className=c;if(x!==undefined)n.textContent=x;return n}
  function say(f,t,c){var p=f.querySelector('.msg');p.textContent=t;p.className='msg '+(c||'')}

  /* ---------- menu ---------- */
  var b=document.getElementById('burger'),m=document.getElementById('menu');
  function set(o){m.classList.toggle('open',o);b.setAttribute('aria-expanded',o)}
  b.onclick=function(){set(!m.classList.contains('open'))};
  m.onclick=function(){set(false)};

  /* ---------- scroll reveal ---------- */
  var io=('IntersectionObserver' in window)?new IntersectionObserver(function(es){
    es.forEach(function(e){if(e.isIntersecting){e.target.classList.add('in');io.unobserve(e.target)}})
  },{threshold:.12}):null;
  document.querySelectorAll('.rv').forEach(function(n,i){
    n.style.setProperty('--d',((i%6)*70)+'ms');
    if(io)io.observe(n);else n.classList.add('in');
  });

  /* ---------- christmas theme ---------- */
  function snow(on){
    var s=document.getElementById('snow');
    if(!on){if(s)s.remove();return}
    if(s||window.matchMedia('(prefers-reduced-motion: reduce)').matches)return;
    s=el('div');s.id='snow';s.setAttribute('aria-hidden','true');
    for(var i=0;i<42;i++){
      var f=el('i','',i%3?'❄':'•');
      f.style.cssText='left:'+(Math.random()*100)+'%;font-size:'+(8+Math.random()*14)+'px;animation-duration:'+(7+Math.random()*10)+'s,'+(2+Math.random()*3)+'s;animation-delay:-'+(Math.random()*14)+'s,-'+(Math.random()*4)+'s;opacity:'+(.35+Math.random()*.6);
      s.appendChild(f);
    }
    document.body.appendChild(s);
  }
  function lights(on){
    var l=document.getElementById('lights');
    if(!on){if(l)l.remove();return}
    if(l)return;
    l=el('div');l.id='lights';l.setAttribute('aria-hidden','true');
    for(var i=0;i<40;i++)l.appendChild(el('i'));
    document.body.appendChild(l);
  }
  function xmas(on){
    root.classList.toggle('xmas',!!on);
    try{localStorage.setItem('caper_xmas',on?'1':'0')}catch(e){}
    snow(!!on);lights(!!on);
  }
  xmas(root.classList.contains('xmas'));

  /* ---------- maintenance (download button only; Discord stays open) ---------- */
  var maint=false;
  function applyMaint(){
    var d=document.getElementById('dlBtn');if(!d)return;
    var n=document.getElementById('maintNote');
    d.classList.toggle('off',maint);
    d.setAttribute('aria-disabled',maint?'true':'false');
    if(maint)d.textContent='Under maintenance';
    else if(d.dataset.label)d.textContent=d.dataset.label;
    if(n)n.hidden=!maint;
  }

  /* ---------- site settings + latest release ---------- */
  var latest=null;
  function fileUrl(v){return sb.storage.from('releases').getPublicUrl(v.file_path,{download:v.file_name}).data.publicUrl}
  function fmtDate(s){return new Date(s).toLocaleDateString(undefined,{year:'numeric',month:'long',day:'numeric'})}
  function fmtSize(n){return n?(n/1048576).toFixed(1)+' MB':''}
  function log(box,text){
    box.textContent='';
    var ul=null;
    String(text||'').split('\n').forEach(function(line){
      line=line.trim();if(!line)return;
      if(/^[-*•]\s+/.test(line)){if(!ul){ul=el('ul');box.appendChild(ul)}ul.appendChild(el('li','',line.replace(/^[-*•]\s+/,'')))}
      else{ul=null;box.appendChild(el('p','',line))}
    });
    if(!box.firstChild)box.appendChild(el('p','','No changelog for this release.'));
  }
  async function loadSite(){
    if(!sb)return;
    var s=await sb.from('site_settings').select('key,value');
    if(!s.error&&s.data){
      s.data.forEach(function(r){if(r.key==='christmas')xmas(r.value);if(r.key==='maintenance')maint=!!r.value});
      applyMaint();
    }
    var hv=document.getElementById('heroVer'),rel=document.getElementById('release');
    if(!hv&&!rel)return;
    var v=await sb.from('versions').select('*').order('created_at',{ascending:false}).limit(10);
    if(v.error||!v.data||!v.data.length){
      if(rel){document.getElementById('relVer').textContent='No release yet';var d0=document.getElementById('dlBtn');d0.classList.add('off');d0.setAttribute('aria-disabled','true')}
      return;
    }
    latest=v.data[0];
    if(hv)hv.textContent='v'+latest.version;
    if(rel){
      document.getElementById('relVer').textContent='Version '+latest.version;
      document.getElementById('relDate').textContent='Released '+fmtDate(latest.created_at)+(latest.file_size?' · '+fmtSize(latest.file_size):'');
      log(document.getElementById('relLog'),latest.changelog);
      var d=document.getElementById('dlBtn');d.dataset.label='Download CAPER v'+latest.version;
      if(!maint)d.textContent=d.dataset.label;
      var h=document.getElementById('relHist');h.textContent='';
      v.data.slice(1).forEach(function(r){
        var dt=el('details'),sm=el('summary','','v'+r.version+' · '+fmtDate(r.created_at)),bd=el('div','log');
        log(bd,r.changelog);dt.appendChild(sm);dt.appendChild(bd);h.appendChild(dt);
      });
      document.getElementById('histWrap').hidden=v.data.length<2;
    }
  }
  var dl=document.getElementById('dlBtn');
  if(dl)dl.addEventListener('click',async function(e){
    e.preventDefault();
    if(!sb||maint||dl.classList.contains('off'))return;
    var v=await sb.from('versions').select('*').order('created_at',{ascending:false}).limit(1);
    var r=(v.data&&v.data[0])||latest;
    if(r)window.location.href=fileUrl(r);
  });
  loadSite();

  /* ---------- nav: show Sign out when logged in ---------- */
  if(sb)sb.auth.getSession().then(function(r){
    if(!r.data.session)return;
    document.querySelectorAll('.navauth').forEach(function(x){
      x.textContent='Sign out';x.href='#';
      x.onclick=function(e){e.preventDefault();sb.auth.signOut().then(function(){location.reload()})};
    });
  });
})();
