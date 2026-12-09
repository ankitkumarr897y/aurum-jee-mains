
(function(){"use strict";
var $=function(s){return document.querySelector(s)};
var cfg=window.SITE_CONFIG||{};
var pending=!cfg.supabaseUrl||cfg.supabaseUrl.indexOf('YOUR_')===0||!cfg.supabaseAnonKey||cfg.supabaseAnonKey.indexOf('YOUR_')===0;
var statusEl=$('#authStatus'),loginBox=$('#loginBox'),panel=$('#panel');
function say(m){statusEl.textContent=m}
if(pending){say('Configuration pending. Add the project connection details to enable sign-in.');$('#loginForm').classList.add('hidden');return}
if(!window.supabase){say('Sign-in library could not be loaded. Check your connection and reload.');return}
var client=window.supabase.createClient(cfg.supabaseUrl,cfg.supabaseAnonKey);
function show(user){
  if(user){loginBox.classList.add('hidden');panel.classList.remove('hidden');say('Signed in as '+user.email);loadList()}
  else{loginBox.classList.remove('hidden');panel.classList.add('hidden');say('Sign in to continue.')}
}
client.auth.getSession().then(function(r){show(r.data.session?r.data.session.user:null)});
client.auth.onAuthStateChange(function(_e,session){show(session?session.user:null)});
$('#loginForm').addEventListener('submit',function(e){
  e.preventDefault();say('Signing in…');
  client.auth.signInWithPassword({email:$('#email').value.trim(),password:$('#password').value})
    .then(function(r){if(r.error)say('Sign-in failed: '+r.error.message);else say('Signed in.')});
});
$('#signOut').addEventListener('click',function(){client.auth.signOut()});
$('#addForm').addEventListener('submit',function(e){
  e.preventDefault();
  var row={subject:$('#fSubject').value,chapter:$('#fChapter').value.trim(),title:$('#fTitle').value.trim(),
    formula:$('#fFormula').value.trim(),note:$('#fNote').value.trim(),level:$('#fLevel').value,published:$('#fPublished').checked};
  client.from('formulas').insert(row).then(function(r){
    if(r.error)say('Could not save: '+r.error.message);
    else{say('Formula saved.');e.target.reset();$('#fPublished').checked=true;loadList()}
  });
});
function loadList(){
  client.from('formulas').select('id,subject,chapter,title,formula,level,published,created_at').order('created_at',{ascending:false}).limit(100)
  .then(function(r){
    var box=$('#recordList');box.textContent='';
    if(r.error){say('Could not load records: '+r.error.message);return}
    if(!r.data.length){var p=document.createElement('p');p.className='fnote';p.textContent='No records yet.';box.appendChild(p);return}
    r.data.forEach(function(rec){
      var el=document.createElement('article');el.className='fcard';
      var h=document.createElement('h3');h.textContent=rec.title;
      var meta=document.createElement('p');meta.className='fnote';
      meta.textContent=rec.subject+' · '+rec.chapter+' · '+rec.level+' · '+(rec.published?'Published':'Draft');
      var fo=document.createElement('div');fo.className='formula';fo.textContent=rec.formula;
      var del=document.createElement('button');del.type='button';del.className='small-btn';del.textContent='Delete';
      del.addEventListener('click',function(){
        client.from('formulas').delete().eq('id',rec.id).then(function(res){
          if(res.error)say('Delete failed: '+res.error.message);else{say('Deleted.');loadList()}
        });
      });
      el.appendChild(h);el.appendChild(meta);el.appendChild(fo);el.appendChild(del);box.appendChild(el);
    });
  });
}
})();
