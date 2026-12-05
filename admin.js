(function(){
  var sb=(window.CONFIG&&CONFIG.url&&CONFIG.key&&window.supabase)?window.supabase.createClient(CONFIG.url,CONFIG.key):null;
  var $=function(i){return document.getElementById(i)};
  function el(t,c,x){var n=document.createElement(t);if(c)n.className=c;if(x!==undefined)n.textContent=x;return n}
  function msg(id,t,ok){var p=$(id);p.textContent=t;p.className='msg '+(t?(ok?'ok':'err'):'')}
  var fails=0,lockUntil=0,MAX=50*1024*1024;
  if(!sb){$('lerr').textContent='Not connected. Check config.js.';return}

  function show(state){$('login').hidden=state!=='login';$('denied').hidden=state!=='denied';$('app').hidden=state!=='app'}
  async function enter(session){
    if(!session||!session.user){show('login');return}
    var a=await sb.from('admins').select('user_id').eq('user_id',session.user.id).maybeSingle();
    if(a.error||!a.data){show('denied');return}
    $('who').textContent=session.user.email;
    show('app');loadSwitches();loadList();
  }
  sb.auth.getSession().then(function(r){enter(r.data.session)});
  sb.auth.onAuthStateChange(function(ev,s){if(ev==='SIGNED_IN'||ev==='SIGNED_OUT')setTimeout(function(){enter(s)},0)});
  $('out').onclick=$('out2').onclick=function(){sb.auth.signOut()};

  $('lf').addEventListener('submit',async function(e){
    e.preventDefault();$('lerr').textContent='';
    if(Date.now()<lockUntil){$('lerr').textContent='Too many attempts. Wait '+Math.ceil((lockUntil-Date.now())/1000)+'s.';return}
    var r=await sb.auth.signInWithPassword({email:this.elements.email.value.trim(),password:this.elements.password.value});
    if(r.error){if(++fails>=5){lockUntil=Date.now()+60000;fails=0}$('lerr').textContent='Wrong email or password.'}
    else{fails=0;this.reset()}
  });

  /* switches */
  async function loadSwitches(){
    var r=await sb.from('site_settings').select('key,value');
    if(r.error)return msg('swMsg','Could not load switches. Did you run setup.sql?');
    r.data.forEach(function(x){if(x.key==='maintenance')$('swMaint').checked=x.value;if(x.key==='christmas')$('swXmas').checked=x.value});
  }
  function bind(id,key){
    $(id).addEventListener('change',async function(){
      var box=this,want=box.checked;box.disabled=true;
      var r=await sb.from('site_settings').update({value:want}).eq('key',key);
      box.disabled=false;
      if(r.error){box.checked=!want;msg('swMsg','Could not save.')}
      else msg('swMsg',(key==='maintenance'?'Maintenance ':'Christmas theme ')+(want?'ON':'OFF')+'. Live on the site now.',true);
    });
  }
  bind('swMaint','maintenance');bind('swXmas','christmas');

  /* releases */
  function fmt(s){return new Date(s).toLocaleString()}
  async function loadList(){
    var r=await sb.from('versions').select('*').order('created_at',{ascending:false}).limit(50);
    var list=$('list');list.textContent='';
    if(r.error)return list.appendChild(el('p','msg err','Could not load versions.'));
    if(!r.data.length)return list.appendChild(el('p','meta','Nothing published yet.'));
    r.data.forEach(function(v,i){
      var d=el('div','rel'),l=el('div');
      l.appendChild(el('b','','v'+v.version+(i===0?'  · latest':'')));
      l.appendChild(el('div','meta',fmt(v.created_at)+' · '+(v.file_size/1048576).toFixed(1)+' MB · '+v.file_name));
      if(v.changelog)l.appendChild(el('p','log',v.changelog));
      var x=el('button','btn sm danger','Delete');x.type='button';
      x.onclick=async function(){
        if(!confirm('Delete v'+v.version+'? This removes the file too.'))return;
        x.disabled=true;
        await sb.storage.from('releases').remove([v.file_path]);
        var q=await sb.from('versions').delete().eq('id',v.id);
        if(q.error){x.disabled=false;return msg('pmsg','Could not delete.')}
        loadList();
      };
      d.appendChild(l);d.appendChild(x);list.appendChild(d);
    });
  }

  $('pf').addEventListener('submit',async function(e){
    e.preventDefault();
    var f=this.elements,ver=f.version.value.trim().replace(/^v/i,''),file=f.file.files[0],log=f.changelog.value.trim();
    if(!/^[0-9]+(\.[0-9]+){1,3}([-+][0-9A-Za-z.]{1,20})?$/.test(ver))return msg('pmsg','Version looks like 3.5.0');
    if(!file||!/\.jar$/i.test(file.name))return msg('pmsg','Choose a .jar file.');
    if(file.size>MAX||file.size<1024)return msg('pmsg','File must be between 1 KB and 50 MB.');
    var head=new Uint8Array(await file.slice(0,4).arrayBuffer());
    if(head[0]!==0x50||head[1]!==0x4B||head[2]!==3||head[3]!==4)return msg('pmsg','That does not look like a valid .jar file.');
    var btn=$('pbtn');btn.disabled=true;msg('pmsg','Uploading…',true);
    var safe=file.name.replace(/[^\w.\-]+/g,'_').slice(0,100),
        path=(crypto.randomUUID?crypto.randomUUID():String(Date.now())+Math.random().toString(36).slice(2))+'/'+safe;
    var up=await sb.storage.from('releases').upload(path,file,{contentType:'application/java-archive',upsert:false});
    if(up.error){btn.disabled=false;return msg('pmsg','Upload failed: '+up.error.message)}
    var ins=await sb.from('versions').insert({version:ver,changelog:log,file_path:path,file_name:safe,file_size:file.size});
    if(ins.error){
      await sb.storage.from('releases').remove([path]);
      btn.disabled=false;
      return msg('pmsg',ins.error.code==='23505'?'Version '+ver+' already exists.':'Could not publish.');
    }
    this.reset();btn.disabled=false;msg('pmsg','Published v'+ver+'. It is live on the website.',true);loadList();
  });
})();
