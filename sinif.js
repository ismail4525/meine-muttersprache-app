/* Klassen-Login für Schüler:innen: Anmeldung mit Code oder QR, Aufgaben, Ergebnisse senden.
   Es werden keine persönlichen Daten gespeichert – nur der Zugangscode der Lehrkraft. */
(function(){
'use strict';
var SB_URL='https://aqjndnbuzaqahhdzerbi.supabase.co';
var SB_KEY='sb_publishable_JXHmLTynmmiO-TXjoDX1bg_4OqXQXQq';
var FILES={ku:'kurdi.html',tr:'turkce.html',fa:'farsi.html',ar:'arabi.html'};
var LNAME={ku:'Kurdî',tr:'Türkçe',fa:'فارسی',ar:'العربية'};
var TX={
 ku:{login:'Têketina polê',user:'Navê bikarhêner',pw:'Şîfre',go:'Têkeve',bad:'Nav an şîfre şaş e.',locked:'Gelek ceribandin. 15 deqe bisekine.',net:'Înternet tune. Paşê dîsa biceribîne.',tasks:'Spartekên min',none:'Niha spartek tune.',prof:'Profîla min',nick:'Navê te',save:'Tomar bike',pick:'Wêneyê xwe hilbijêre',local:'Tenê li ser vê cîhazê dimîne.',of:'ji',done:'Hat kirin',open:'Bike',due:'heta',out:'Derkeve',sent:'Ji mamoste re hat şandin',queued:'Dema înternet hebe, tê şandin',cancel:'Betal',wrong:'Pola te bi zimanê din e:',hi:'Tu têketî'},
 tr:{login:'Sınıf girişi',user:'Kullanıcı adı',pw:'Şifre',go:'Giriş',bad:'Kullanıcı adı veya şifre yanlış.',locked:'Çok fazla deneme. 15 dakika bekle.',net:'İnternet yok. Sonra tekrar dene.',tasks:'Ödevlerim',none:'Şu an ödev yok.',prof:'Profilim',nick:'Adın',save:'Kaydet',pick:'Resmini seç',local:'Sadece bu cihazda kalır.',of:'/',done:'Yapıldı',open:'Yap',due:'son gün',out:'Çıkış',sent:'Öğretmene gönderildi',queued:'İnternet olunca gönderilecek',cancel:'Vazgeç',wrong:'Sınıfın başka bir dilde:',hi:'Giriş yaptın'},
 fa:{login:'ورود به کلاس',user:'نام کاربری',pw:'رمز',go:'ورود',bad:'نام کاربری یا رمز اشتباه است.',locked:'تلاش زیاد. ۱۵ دقیقه صبر کن.',net:'اینترنت نیست. بعداً دوباره امتحان کن.',tasks:'تکلیف‌های من',none:'الان تکلیفی نیست.',prof:'نمایهٔ من',nick:'اسم تو',save:'ذخیره',pick:'تصویرت را انتخاب کن',local:'فقط روی همین دستگاه می‌ماند.',of:'از',done:'انجام شد',open:'انجام بده',due:'تا',out:'خروج',sent:'برای معلم فرستاده شد',queued:'وقتی اینترنت باشد فرستاده می‌شود',cancel:'لغو',wrong:'کلاس تو زبان دیگری است:',hi:'وارد شدی'},
 ar:{login:'دخول الصف',user:'اسم المستخدم',pw:'كلمة السر',go:'دخول',bad:'اسم المستخدم أو كلمة السر خطأ.',locked:'محاولات كثيرة. انتظر ١٥ دقيقة.',net:'لا يوجد إنترنت. حاول لاحقاً.',tasks:'واجباتي',none:'لا توجد واجبات الآن.',prof:'ملفّي',nick:'اسمك',save:'حفظ',pick:'اختر صورتك',local:'يبقى على هذا الجهاز فقط.',of:'من',done:'تمّ',open:'ابدأ',due:'حتى',out:'خروج',sent:'أُرسلت إلى المعلم',queued:'ستُرسل عند توفّر الإنترنت',cancel:'إلغاء',wrong:'صفّك بلغة أخرى:',hi:'لقد دخلت'}
};
var DE={login:'Klassen-Login',user:'Benutzername',pw:'Passwort',go:'Anmelden',bad:'Benutzername oder Passwort falsch.',locked:'Zu viele Versuche. Bitte 15 Minuten warten.',net:'Kein Internet. Bitte später nochmal.',tasks:'Meine Hausaufgaben',none:'Gerade keine Hausaufgaben.',prof:'Mein Profil',nick:'Dein Spitzname',save:'Speichern',pick:'Wähle dein Bild',local:'Bleibt nur auf diesem Gerät.',of:'von',done:'Erledigt',open:'Los',due:'bis',out:'Abmelden',sent:'An die Lehrkraft gesendet',queued:'Wird gesendet, sobald Internet da ist',cancel:'Abbrechen',wrong:'Deine Klasse ist in einer anderen Sprache:',hi:'Angemeldet'};
var CFG=null,T=TX.ku,cur=null,lastMount=null;
var KS='mm-student',KA='mm-student-tasks',KQ='mm-student-queue';
function get(k,d){try{var v=localStorage.getItem(k);return v===null?d:JSON.parse(v);}catch(e){return d;}}
function set(k,v){try{localStorage.setItem(k,JSON.stringify(v));}catch(e){}}
function del(k){try{localStorage.removeItem(k);}catch(e){}}
function esc(s){return String(s==null?'':s).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;');}

function rpc(fn,args){
 return fetch(SB_URL+'/rest/v1/rpc/'+fn,{method:'POST',headers:{'apikey':SB_KEY,'Content-Type':'application/json'},body:JSON.stringify(args)})
 .then(function(r){return r.json().catch(function(){return null;}).then(function(j){if(!r.ok){var e=new Error((j&&j.message)||('HTTP '+r.status));e.server=true;throw e;}return j;});});
}
function session(){return get(KS,null);}
function invalid(e){return e&&e.server&&/invalid session/.test(e.message);}
function dropSession(){del(KS);del(KA);del(KQ);cur=null;}

function login(u,p){
 return rpc('student_login',{p_username:String(u).trim().toLowerCase(),p_password:String(p).trim().toLowerCase()}).then(function(j){
  if(!j||!j.ok){var e=new Error(j&&j.locked?'locked':'bad');e.code=j&&j.locked?'locked':'bad';throw e;}
  set(KS,{token:j.token,username:j.username,class_name:j.class_name,language:j.language});del(KA);
  return j;
 });
}
function loadTasks(){
 var s=session();if(!s)return Promise.resolve([]);
 return rpc('student_assignments',{p_token:s.token}).then(function(a){set(KA,a||[]);return a||[];})
 .catch(function(e){if(invalid(e)){dropSession();remount();}throw e;});
}
function flush(){
 var s=session(),q=get(KQ,[]);if(!s||!q.length)return Promise.resolve();
 var item=q[0];
 return rpc('student_submit',Object.assign({p_token:s.token},item)).then(function(){q.shift();set(KQ,q);return flush();})
 .catch(function(e){if(invalid(e)){dropSession();return;}if(e.server){q.shift();set(KQ,q);return flush();}});
}

/* ---------- Oberfläche ---------- */
var CSS='.mmk{background:var(--surface,#fff);border:2px solid var(--line,#ddd);border-radius:20px;padding:14px 16px;display:flex;flex-direction:column;gap:10px;color:var(--ink,#222)}'+
'.mmk-de{color:var(--muted,#666);font-size:.85em;font-weight:600}'+
'.mmk-row{display:flex;align-items:center;gap:10px;flex-wrap:wrap}'+
'.mmk-btn{font:inherit;font-weight:800;border:0;border-radius:14px;padding:10px 16px;min-height:48px;cursor:pointer;background:var(--accent,#B9481A);color:#fff}'+
'.mmk-btn.gh{background:transparent;color:var(--ink,#222);border:1px solid var(--line,#ddd)}'+
'.mmk-btn.sm{min-height:36px;padding:6px 12px;font-size:14px}'+
'.mmk-login{display:flex;align-items:center;gap:12px;width:100%;text-align:start;background:var(--surface,#fff);border:2px dashed var(--line,#ccc);border-radius:20px;padding:12px 16px;min-height:60px;cursor:pointer;font:inherit;color:var(--ink,#222)}'+
'.mmk-login .ic,.mmk .ic{font-size:28px;line-height:1}'+
'.mmk label{display:flex;flex-direction:column;gap:4px;font-weight:800;font-size:15px}'+
'.mmk input{font:800 20px ui-monospace,Menlo,Consolas,monospace;padding:10px 12px;border:2px solid var(--line,#ccc);border-radius:12px;background:var(--bg,#fff);color:var(--ink,#222);min-height:48px;width:100%;box-sizing:border-box;direction:ltr;text-align:left}'+
'.mmk input:focus,.mmk-btn:focus-visible,.mmk-login:focus-visible,.mmk-task:focus-visible{outline:3px solid var(--accent,#B9481A);outline-offset:2px}'+
'.mmk-err{color:var(--bad,#A3271B);font-weight:800}'+
'.mmk-task{display:flex;align-items:center;gap:10px;width:100%;text-align:start;border:1px solid var(--line,#ddd);background:var(--bg,#f6f6f6);border-radius:14px;padding:10px 12px;min-height:56px;cursor:pointer;font:inherit;color:var(--ink,#222)}'+
'.mmk-task .g{flex:1;min-width:0}.mmk-task b{display:block}'+
'.mmk-pill{font-size:13px;font-weight:800;padding:4px 10px;border-radius:99px;white-space:nowrap;background:var(--accent,#B9481A);color:#fff}'+
'.mmk-pill.ok{background:var(--good,#2F7A3B)}'+
'.mmk-sent{margin-top:6px;font-weight:800;color:var(--good,#2F7A3B)}';
function style(){if(document.getElementById('mmk-css'))return;var s=document.createElement('style');s.id='mmk-css';s.textContent=CSS;document.head.appendChild(s);}
function host(){
 var app=document.getElementById('app');if(!app)return null;
 var old=document.getElementById('mmk');if(old)return old;
 var box=document.createElement('div');box.id='mmk';
 var anchor=app.querySelector('.hero')||app.querySelector('.topbar');
 if(anchor&&anchor.parentNode===app)anchor.insertAdjacentElement('afterend',box);else app.insertBefore(box,app.firstChild);
 return box;
}
function remount(){if(lastMount&&document.body.contains(lastMount))render(lastMount);}
function render(box){
 lastMount=box;style();
 var s=session();
 if(!s){
  box.innerHTML='<button class="mmk-login" type="button" id="mmk-open"><span class="ic" aria-hidden="true">🔑</span><span><b>'+esc(T.login)+'</b><br><span class="mmk-de">'+esc(DE.login)+' · Benutzername / QR</span></span></button>';
  box.querySelector('#mmk-open').onclick=function(){form(box);};
  return;
 }
 if(s.language&&s.language!==CFG.lang){
  box.innerHTML='<div class="mmk"><div>'+esc(T.wrong)+' <span class="mmk-de">'+esc(DE.wrong)+'</span></div><div class="mmk-row"><a class="mmk-btn" href="'+FILES[s.language]+'">'+esc(LNAME[s.language])+' →</a><button class="mmk-btn gh sm" type="button" id="mmk-out">'+esc(T.out)+'</button></div></div>';
  box.querySelector('#mmk-out').onclick=out;return;
 }
 var tasks=get(KA,null);
 draw(box,s,tasks);
 flush().then(loadTasks).then(function(a){if(document.body.contains(box))draw(box,s,a);}).catch(function(){});
}
var AV=['🦊','🐼','🐯','🦁','🐸','🐵','🐰','🐱','🐶','🐻','🐨','🦉','🐧','🐢','🦄','🐝','🦋','🐬','🐙','🦖','🚀','⚽','🌟','🌈'];
var COL=['#FBD5C0','#FCE7A8','#CDEBC0','#BFE3EC','#D6D3F5','#F6C9DD','#E3E3E3','#FFD8A8'];
function prof(s){var p=get('mm-profile-'+s.username,null)||{};return {nick:p.nick||'',av:p.av||AV[s.username.length%AV.length],col:p.col||COL[s.username.charCodeAt(0)%COL.length]};}
function avatar(p,size){return '<span aria-hidden="true" style="display:inline-flex;align-items:center;justify-content:center;width:'+size+'px;height:'+size+'px;border-radius:50%;background:'+p.col+';font-size:'+Math.round(size*.6)+'px;line-height:1;flex-shrink:0">'+p.av+'</span>';}
function profileForm(box,s){
 var p=prof(s);
 var paint=function(){
  box.innerHTML='<div class="mmk"><div class="mmk-row">'+avatar(p,64)+'<div style="flex:1;min-width:0"><b>'+esc(T.prof)+'</b> <span class="mmk-de">'+esc(DE.prof)+'</span><div class="mmk-de" dir="ltr">'+esc(s.username)+'</div></div></div>'+
  '<label>'+esc(T.nick)+' <span class="mmk-de">'+esc(DE.nick)+'</span><input id="mmk-n" maxlength="20" value="'+esc(p.nick)+'" style="font-family:inherit;direction:auto;text-align:start"></label>'+
  '<div><b>'+esc(T.pick)+'</b> <span class="mmk-de">'+esc(DE.pick)+'</span></div>'+
  '<div class="mmk-row" style="gap:6px">'+AV.map(function(a){return '<button type="button" class="mmk-av" data-av="'+a+'" aria-pressed="'+(a===p.av)+'" style="font-size:28px;width:52px;height:52px;border-radius:50%;border:3px solid '+(a===p.av?'var(--accent,#B9481A)':'transparent')+';background:'+p.col+';cursor:pointer">'+a+'</button>';}).join('')+'</div>'+
  '<div class="mmk-row" style="gap:8px">'+COL.map(function(c){return '<button type="button" data-col="'+c+'" aria-label="'+c+'" style="width:36px;height:36px;border-radius:50%;background:'+c+';cursor:pointer;border:3px solid '+(c===p.col?'var(--accent,#B9481A)':'var(--line,#ccc)')+'"></button>';}).join('')+'</div>'+
  '<div class="mmk-de">🔒 '+esc(T.local)+' · '+esc(DE.local)+'</div>'+
  '<div class="mmk-row"><button class="mmk-btn" type="button" id="mmk-sv">'+esc(T.save)+'</button><button class="mmk-btn gh" type="button" id="mmk-x">'+esc(T.cancel)+'</button></div></div>';
  var n=box.querySelector('#mmk-n');n.oninput=function(){p.nick=n.value;};
  Array.prototype.forEach.call(box.querySelectorAll('[data-av]'),function(b){b.onclick=function(){p.av=b.dataset.av;p.nick=n.value;paint();};});
  Array.prototype.forEach.call(box.querySelectorAll('[data-col]'),function(b){b.onclick=function(){p.col=b.dataset.col;p.nick=n.value;paint();};});
  box.querySelector('#mmk-sv').onclick=function(){set('mm-profile-'+s.username,{nick:n.value.trim().slice(0,20),av:p.av,col:p.col});render(box);};
  box.querySelector('#mmk-x').onclick=function(){render(box);};
 };
 paint();
}
function itemDone(i){return i.best_score!=null;}
function draw(box,s,tasks){
 var p=prof(s);
 var list=(tasks||[]).slice().sort(function(a,b){var da=a.items.every(itemDone),db=b.items.every(itemDone);return da===db?0:da?1:-1;});
 var h='<div class="mmk"><div class="mmk-row"><button type="button" id="mmk-prof" style="display:flex;align-items:center;gap:10px;flex:1;min-width:0;background:none;border:0;padding:0;cursor:pointer;font:inherit;color:inherit;text-align:start" aria-label="'+esc(T.prof)+'">'+avatar(p,52)+'<span style="min-width:0"><b style="font-size:19px">'+esc(p.nick||s.username)+'</b> <span aria-hidden="true">✏️</span><br><span class="mmk-de">'+esc(s.class_name)+'</span></span></button><button class="mmk-btn gh sm" type="button" id="mmk-out">'+esc(T.out)+'</button></div>'+
 '<div><b>'+esc(T.tasks)+'</b> <span class="mmk-de">'+esc(DE.tasks)+'</span></div>';
 if(tasks===null)h+='<div class="mmk-de">…</div>';
 else if(!list.length)h+='<div class="mmk-de">'+esc(T.none)+' · '+esc(DE.none)+'</div>';
 else h+=list.map(function(a){
  var nd=a.items.filter(itemDone).length,all=nd===a.items.length&&a.items.length>0;
  return '<div class="mmk-hw" style="border:1px solid var(--line,#ddd);border-radius:16px;padding:10px;display:flex;flex-direction:column;gap:6px;background:var(--bg,#f6f6f6)">'+
   '<div class="mmk-row"><span class="ic" aria-hidden="true">'+(all?'✅':'📝')+'</span><span style="flex:1;min-width:0"><b>'+esc(a.title)+'</b>'+(a.due_date?'<br><span class="mmk-de">'+esc(T.due)+' '+esc(fmt(a.due_date))+' · '+esc(DE.due)+' '+esc(fmt(a.due_date))+'</span>':'')+'</span><span class="mmk-pill'+(all?' ok':'')+'">'+nd+' '+esc(T.of)+' '+a.items.length+'</span></div>'+
   a.items.map(function(i,k){var g=CFG.gameInfo?CFG.gameInfo(i.theme,i.level,i.game):null;var ok=itemDone(i);
    return '<button class="mmk-task" type="button" data-a="'+esc(a.id)+'" data-k="'+k+'"><span class="ic" aria-hidden="true">'+(g?g.e:'🎯')+'</span><span class="g"><b>'+esc(g?g.name:i.game)+'</b><span class="mmk-de">'+esc(CFG.themeName?CFG.themeName(i.theme):'')+' · '+esc(String(i.level).replace('p',''))+'</span></span><span class="mmk-pill'+(ok?' ok':'')+'">'+(ok?'✓ '+esc(i.best_score+'/'+i.best_max):esc(T.open))+'</span></button>';}).join('')+
  '</div>';
 }).join('');
 h+='</div>';
 box.innerHTML=h;
 box.querySelector('#mmk-out').onclick=out;
 box.querySelector('#mmk-prof').onclick=function(){profileForm(box,s);};
 Array.prototype.forEach.call(box.querySelectorAll('[data-a]'),function(b){b.onclick=function(){
  var a=(tasks||[]).find(function(x){return x.id===b.dataset.a;});if(!a)return;var i=a.items[+b.dataset.k];if(!i)return;
  cur={id:a.id,theme:i.theme,level:i.level,game:i.game};
  CFG.go(i.theme,i.level,i.game);
 };});
}
function fmt(d){var p=String(d).split('-');return p.length===3?p[2]+'.'+p[1]+'.':d;}
function out(){var s=session();if(s)rpc('student_logout',{p_token:s.token}).catch(function(){});dropSession();remount();}
function form(box,err){
 box.innerHTML='<form class="mmk" id="mmk-f" autocomplete="off"><div class="mmk-row"><span class="ic" aria-hidden="true">🔑</span><b>'+esc(T.login)+'</b> <span class="mmk-de">'+esc(DE.login)+'</span></div>'+
 '<label>'+esc(T.user)+' <span class="mmk-de">'+esc(DE.user)+'</span><input id="mmk-u" autocapitalize="none" spellcheck="false" placeholder="sor-kew-27" required></label>'+
 '<label>'+esc(T.pw)+' <span class="mmk-de">'+esc(DE.pw)+'</span><input id="mmk-p" autocapitalize="none" spellcheck="false" required></label>'+
 '<div id="mmk-e" class="mmk-err" role="alert">'+(err||'')+'</div>'+
 '<div class="mmk-row"><button class="mmk-btn" type="submit" id="mmk-go">'+esc(T.go)+'</button><button class="mmk-btn gh" type="button" id="mmk-x">'+esc(T.cancel)+'</button></div></form>';
 var f=box.querySelector('#mmk-f');box.querySelector('#mmk-u').focus();
 box.querySelector('#mmk-x').onclick=function(){render(box);};
 f.onsubmit=function(e){e.preventDefault();var b=box.querySelector('#mmk-go');b.disabled=true;
  login(box.querySelector('#mmk-u').value,box.querySelector('#mmk-p').value).then(function(){render(box);})
  .catch(function(e){b.disabled=false;var k=e.code||(e.server?'bad':'net');box.querySelector('#mmk-e').textContent=T[k]+' · '+DE[k];});
 };
}

/* ---------- Öffentliche Schnittstelle ---------- */
window.MMK={
 setup:function(cfg){
  CFG=cfg;T=TX[cfg.lang]||TX.ku;
  var m=/^#mk=([^~&]+)~([^&]+)$/.exec(location.hash||'');
  if(m){
   try{history.replaceState(null,'',location.pathname+location.search);}catch(e){}
   var u=decodeURIComponent(m[1]),p=decodeURIComponent(m[2]);
   login(u,p).then(remount).catch(function(e){var b=lastMount||host();if(b){lastMount=b;form(b,esc(T[e.code||(e.server?'bad':'net')]));var i=b.querySelector('#mmk-u');if(i)i.value=u;}});
  }
  addEventListener('online',function(){flush();});
 },
 mount:function(){if(!CFG)return;var b=host();if(b)render(b);},
 done:function(r){
  if(!CFG)return;var s=session();if(!s||s.language!==CFG.lang)return;
  var tasks=get(KA,[])||[],aid=null;
  var same=function(a){return a&&+a.theme===+r.theme&&a.level===r.level&&a.game===r.game;};
  if(same(cur))aid=cur.id;else{var f=tasks.find(function(a){return a.items.some(function(i){return same(i)&&!itemDone(i);});})||tasks.find(function(a){return a.items.some(same);});if(f)aid=f.id;}
  var item={p_assignment:aid,p_theme:+r.theme,p_game:String(r.game),p_level:String(r.level),p_score:Math.max(0,r.score|0),p_max:Math.max(1,r.max|0)};
  var q=get(KQ,[]);q.push(item);set(KQ,q.slice(-200));
  if(aid){tasks.forEach(function(a){if(a.id===aid)a.items.forEach(function(i){if(same(i)&&(i.best_score==null||item.p_score/item.p_max>i.best_score/i.best_max)){i.best_score=item.p_score;i.best_max=item.p_max;}});});set(KA,tasks);}
  var panel=document.querySelector('#app .result');
  var note=null;if(panel&&aid){note=document.createElement('div');note.className='mmk-sent';note.textContent='⏳ '+T.queued;panel.appendChild(note);style();}
  flush().then(function(){if(note&&!get(KQ,[]).length)note.textContent='✓ '+T.sent+' · '+DE.sent;});
 }
};
})();
