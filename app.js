(function(){
  var sb=(window.CONFIG&&CONFIG.url&&CONFIG.key&&window.supabase)?window.supabase.createClient(CONFIG.url,CONFIG.key):null;
  var b=document.getElementById('burger'),m=document.getElementById('menu');
  function set(o){m.classList.toggle('open',o);b.setAttribute('aria-expanded',o)}
  b.onclick=function(){set(!m.classList.contains('open'))};
  m.onclick=function(){set(false)};
  function say(f,t,c){var p=f.querySelector('.msg');p.textContent=t;p.className='msg '+(c||'')}
  var NC='Not connected yet. Add your Supabase details in config.js.';
  var af=document.getElementById('authForm'),authed=document.getElementById('authed'),rf=document.getElementById('request'),note=document.getElementById('reqNote'),mode='up';
  if(af){
    document.getElementById('authSwitch').onclick=function(){
      mode=mode==='up'?'in':'up';
      document.getElementById('authTitle').textContent=mode==='up'?'Sign up':'Sign in';
      document.getElementById('authBtn').textContent=mode==='up'?'Create account':'Sign in';
      document.getElementById('unameRow').hidden=mode==='in';
      af.elements.password.autocomplete=mode==='up'?'new-password':'current-password';
      this.textContent=mode==='up'?'Already have an account? Sign in':'New here? Create an account';
      say(af,'');
    };
    af.addEventListener('submit',async function(e){
      e.preventDefault();
      if(!sb)return say(af,NC,'err');
      var em=af.elements.email.value.trim(),pw=af.elements.password.value,un=af.elements.username.value.trim();
      if(!/^\S+@\S+\.\S+$/.test(em)||pw.length<8||(mode==='up'&&!/^\w{3,16}$/.test(un)))
        return say(af,'Check your details: password 8+ characters, username 3–16 letters, numbers or _.','err');
      var btn=document.getElementById('authBtn');btn.disabled=true;
      try{
        if(mode==='up'){
          var r=await sb.auth.signUp({email:em,password:pw,options:{data:{username:un}}});
          if(r.error)throw r.error;
          say(af,r.data.session?'Account created.':'Check your email to confirm your account, then sign in.','ok');
        }else{
          var r2=await sb.auth.signInWithPassword({email:em,password:pw});
          if(r2.error)throw r2.error;
          af.reset();say(af,'');
        }
      }catch(err){say(af,mode==='in'?'Wrong email or password.':(err.message||'Something went wrong.'),'err')}
      btn.disabled=false;
    });
    document.getElementById('signout').onclick=function(){if(sb)sb.auth.signOut()};
  }
  function render(s){
    var u=s&&s.user;
    if(af){authed.hidden=!u;af.hidden=!!u;if(u)document.getElementById('who').textContent=((u.user_metadata&&u.user_metadata.username)||'')+' · '+u.email}
    if(note){
      note.textContent=u?'Signed in as '+u.email+'.':'You need an account to send a request. ';
      if(!u){var a=document.createElement('a');a.href='account.html';a.textContent='Sign in or sign up';a.style.color='var(--accent)';note.appendChild(a)}
    }
  }
  render(null);
  if(sb){
    sb.auth.getSession().then(function(r){render(r.data.session)});
    sb.auth.onAuthStateChange(function(_e,s){render(s)});
  }
  if(rf){
    rf.addEventListener('submit',async function(e){
      e.preventDefault();
      if(!sb)return say(rf,NC,'err');
      var x=rf.elements,d={module:x.module.value.trim(),category:x.category.value,details:x.details.value.trim()};
      if(!d.module||!d.details)return say(rf,'Please fill in the module name and details.','err');
      var s=(await sb.auth.getSession()).data.session;
      if(!s)return say(rf,'Please sign in first.','err');
      var r=await sb.from('module_requests').insert(d);
      if(r.error)return say(rf,'Could not send. Try again in a moment.','err');
      say(rf,'Thanks! Your request was sent.','ok');rf.reset();
    });
  }
})();
