/* Deterrent only (real security is Supabase RLS): blocks right-click, dragging, inspect shortcuts, framing. */
(function(){
  if(window.top!==window.self){try{window.top.location=window.self.location}catch(e){document.documentElement.style.display='none'}}
  function inField(t){return t&&t.closest&&t.closest('input,textarea,select')}
  document.addEventListener('contextmenu',function(e){if(!inField(e.target))e.preventDefault()});
  document.addEventListener('dragstart',function(e){e.preventDefault()});
  document.addEventListener('keydown',function(e){
    var k=(e.key||'').toLowerCase();
    if(e.key==='F12'||(e.ctrlKey&&e.shiftKey&&(k==='i'||k==='j'||k==='c'))||(e.ctrlKey&&(k==='u'||k==='s'))||(e.metaKey&&e.altKey&&(k==='i'||k==='j'||k==='u')))e.preventDefault();
  });
})();
