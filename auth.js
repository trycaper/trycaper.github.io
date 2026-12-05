(function(){
  var sb=(window.CONFIG&&CONFIG.url&&CONFIG.key&&window.supabase)?window.supabase.createClient(CONFIG.url,CONFIG.key):null;
  var $=function(i){return document.getElementById(i)};
  var kind=document.body.dataset.kind;
  function say(f,t,ok){var p=f.querySelector('.msg');p.textContent=t;p.className='msg '+(t?(ok?'ok':'err'):'')}
  var EMAIL=/^[^\s@]+@[^\s@]+\.[^\s@]+$/,USER=/^\w{3,16}$/;
  var fails=0,lockUntil=0;
  function locked(f){
    if(Date.now()<lockUntil){say(f,'Too many attempts. Wait '+Math.ceil((lockUntil-Date.now())/1000)+'s.');return true}
    return false;
  }
  function fail(){if(++fails>=5){lockUntil=Date.now()+30000;fails=0}}

  /* ---- Cloudflare Turnstile ---- */
  var widgets={};
  function mount(id){
    var t=setInterval(function(){
      if(!window.turnstile)return;clearInterval(t);
      var w={token:null};
      w.id=turnstile.render('#'+id,{sitekey:CONFIG.turnstile,theme:'dark',
        callback:function(x){w.token=x},'expired-callback':function(){w.token=null},'error-callback':function(){w.token=null}});
      widgets[id]=w;
    },100);
  }
  function token(id){return widgets[id]&&widgets[id].token}
  function renew(id){if(widgets[id]&&window.turnstile){turnstile.reset(widgets[id].id);widgets[id].token=null}}
  if(!sb){document.querySelectorAll('.msg').forEach(function(p){p.textContent='Not connected. Check config.js.';p.className='msg err'});return}

  var af=$('af');
  /* ================= LOGIN ================= */
  if(kind==='login'){
    mount('ts');mount('ts2');
    var ff=$('ff');
    $('toForgot').onclick=function(){af.hidden=true;ff.hidden=false};
    $('toLogin').onclick=function(){ff.hidden=true;af.hidden=false};
    af.addEventListener('submit',async function(e){
      e.preventDefault();say(af,'');if(locked(af))return;
      var id=af.elements.identifier.value.trim(),pw=af.elements.password.value;
      if(!id||!pw)return say(af,'Enter your username or email and password.');
      if(!token('ts'))return say(af,'Please complete the verification.');
      var btn=$('abtn');btn.disabled=true;
      var email=id,bad='Wrong username/email or password.';
      try{
        if(id.indexOf('@')<0){
          if(!USER.test(id))throw new Error(bad);
          var r=await sb.rpc('login_email',{identifier:id});
          if(r.error||!r.data)throw new Error(bad);
          email=r.data;
        }
        var s=await sb.auth.signInWithPassword({email:email,password:pw,options:{captchaToken:token('ts')}});
        if(s.error){
          var m=(s.error.message||'').toLowerCase();
          throw new Error(m.indexOf('confirm')>-1?'Please confirm your email first.':m.indexOf('captcha')>-1?'Verification failed. Try again.':bad);
        }
        var nx=new URLSearchParams(location.search).get('next');location.href=nx==='download.html'?nx:'index.html';return;
      }catch(err){fail();say(af,err.message)}
      renew('ts');btn.disabled=false;
    });
    ff.addEventListener('submit',async function(e){
      e.preventDefault();say(ff,'');if(locked(ff))return;
      var em=ff.elements.email.value.trim();
      if(!EMAIL.test(em))return say(ff,'Enter a valid email.');
      if(!token('ts2'))return say(ff,'Please complete the verification.');
      var btn=$('fbtn');btn.disabled=true;
      var r=await sb.auth.resetPasswordForEmail(em,{redirectTo:new URL('reset.html',location.href).href,captchaToken:token('ts2')});
      fail();
      var em2=r.error&&(r.error.message||'').toLowerCase();
      if(em2&&em2.indexOf('captcha')>-1)say(ff,'Verification failed. Try again.');
      else if(em2&&(em2.indexOf('rate')>-1||em2.indexOf('seconds')>-1||r.error.status===429))say(ff,'Too many emails sent. Wait a while and try again.');
      else if(em2)say(ff,'Could not send the email: '+r.error.message);
      else say(ff,'If an account exists for that email, a reset link is on its way. Check spam too.',true);
      renew('ts2');btn.disabled=false;
    });
  }

  /* ================= SIGN UP ================= */
  if(kind==='signup'){
    mount('ts');
    var uh=$('uhint'),ut=null,lastU='';
    function hint(t,c){uh.textContent=t;uh.className='hint '+(c||'')}
    async function checkUser(){
      var u=af.elements.username.value.trim();
      if(!u){hint('');return null}
      if(!USER.test(u)){hint('3–16 letters, numbers or _','err');return false}
      var r=await sb.rpc('username_available',{u:u});
      if(af.elements.username.value.trim()!==u)return null;
      if(r.error){hint('');return null}
      hint(r.data?'Username is available':'That username is already taken.',r.data?'ok':'err');
      return r.data;
    }
    af.elements.username.addEventListener('input',function(){clearTimeout(ut);hint('');ut=setTimeout(checkUser,450)});
    af.elements.username.addEventListener('blur',checkUser);
    af.addEventListener('submit',async function(e){
      e.preventDefault();say(af,'');if(locked(af))return;
      var x=af.elements,un=x.username.value.trim(),em=x.email.value.trim(),pw=x.password.value;
      if(!USER.test(un))return say(af,'Username must be 3–16 letters, numbers or _.');
      if(!EMAIL.test(em))return say(af,'Enter a valid email.');
      if(em.toLowerCase()!==x.email2.value.trim().toLowerCase())return say(af,'Emails do not match.');
      if(pw.length<8)return say(af,'Password must be at least 8 characters.');
      if(pw!==x.password2.value)return say(af,'Passwords do not match.');
      if(!token('ts'))return say(af,'Please complete the verification.');
      var btn=$('abtn');btn.disabled=true;
      var ok=await checkUser();
      if(ok===false){btn.disabled=false;return say(af,'That username is already taken.')}
      var r=await sb.auth.signUp({email:em,password:pw,options:{data:{username:un},captchaToken:token('ts'),emailRedirectTo:new URL('login.html',location.href).href}});
      if(r.error){
        fail();var m=(r.error.message||'').toLowerCase();
        say(af,m.indexOf('database error')>-1?'That username is already taken.':m.indexOf('captcha')>-1?'Verification failed. Try again.':m.indexOf('password')>-1?'Choose a stronger password.':'Could not create the account. Try again.');
        renew('ts');btn.disabled=false;return;
      }
      if(r.data.session){location.href='index.html';return}
      af.reset();hint('');say(af,'Account created! Check your email to confirm it, then sign in.',true);
      renew('ts');btn.disabled=false;
    });
  }

  /* ================= RESET (from email link) ================= */
  if(kind==='reset'){
    var ready=false;
    sb.auth.onAuthStateChange(function(ev){if(ev==='PASSWORD_RECOVERY')ready=true});
    sb.auth.getSession().then(function(r){if(r.data.session)ready=true});
    af=$('rf');
    af.addEventListener('submit',async function(e){
      e.preventDefault();say(af,'');
      var pw=af.elements.password.value;
      if(!ready)return say(af,'This link is invalid or expired. Request a new one from the login page.');
      if(pw.length<8)return say(af,'Password must be at least 8 characters.');
      if(pw!==af.elements.password2.value)return say(af,'Passwords do not match.');
      var btn=$('abtn');btn.disabled=true;
      var r=await sb.auth.updateUser({password:pw});
      if(r.error){btn.disabled=false;return say(af,'Could not save. The link may have expired.')}
      await sb.auth.signOut();
      say(af,'Password updated. Redirecting to login…',true);
      setTimeout(function(){location.href='login.html'},1500);
    });
  }
})();
