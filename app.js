/* بيتنا — واجهة التطبيق */
(function(){
const $=s=>document.querySelector(s);
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const pad=n=>String(n).padStart(2,'0');
const ymd=d=>d.getFullYear()+'-'+pad(d.getMonth()+1)+'-'+pad(d.getDate());
const ymOf=d=>d.getFullYear()+'-'+pad(d.getMonth()+1);
const pd=s=>{const[y,m,d]=String(s).split('-').map(Number);return new Date(y,(m||1)-1,d||1)};
const fmt=n=>Math.round(+n||0).toLocaleString('en-US')+' د.ع';
const kmf=n=>Math.round(+n||0).toLocaleString('en-US')+' كم';
const MONTHS=['كانون الثاني','شباط','آذار','نيسان','أيار','حزيران','تموز','آب','أيلول','تشرين الأول','تشرين الثاني','كانون الأول'];
const EXP=['أكل وبقالة','مولدة','كهرباء وماء','إيجار','السيارة','وقود ومواصلات','صحة','مدارس وتعليم','ملابس','تصليحات البيت','مطاعم','اتصالات وإنترنت','أقساط','هدايا ومناسبات','ترفيه وطلعات','أخرى'];
const INC=['راتب','عيادة','عمل إضافي','أخرى'];
const CARTYPES=['وقود','تبديل زيت','تصليح','قطع غيار','إطارات','تأمين','السنوية والتسجيل','غسيل','أخرى'];
const STAGES=['للغسيل','للنشر','للكوي','جاهز'];
const SEC={
 'w-home':{tab:'wife',name:'احتياجات البيت',ph:'مثلاً: تنظيف الثلاجة كل جمعة',check:true,emptyT:'روتين البيت وملاحظاته',empty:'التنظيف الأسبوعي، المؤونة، ترتيب الخزانات، ما ينقص المطبخ… كل ما يخص تدبير البيت.'},
 'w-laundry':{tab:'wife',name:'الغسيل',ph:'مثلاً: غسلة الملابس البيضاء',stages:true,emptyT:'لا غسيل معلّق',empty:'أضيفي كل غسلة، ثم انقليها من "للغسيل" إلى "للنشر" ثم "للكوي" ثم "جاهز" بضغطة.'},
 'w-clothes':{tab:'wife',name:'الملابس',ph:'مثلاً: قاط شتوي للولد',check:true,buy:'ملابس',emptyT:'لا ملابس مطلوبة',empty:'سجّلي ما يحتاجه كل فرد مع المقاس والسعر التقريبي. عند التأشير "تم الشراء" يُسجَّل المبلغ في المصاريف.'},
 'h-repairs':{tab:'husb',name:'تصليحات البيت',ph:'مثلاً: تسريب حنفية المطبخ',check:true,buy:'تصليحات البيت',emptyT:'لا تصليحات معلّقة',empty:'سجّل ما يحتاج تصليحاً والتكلفة. عند التأشير "تم" تُسجَّل التكلفة في المصاريف.'},
 'h-home':{tab:'husb',name:'حاجيات البيت',check:true,emptyT:'',empty:''},
 'h-car':{tab:'husb',name:'احتياجات السيارة',check:true,buy:'السيارة',emptyT:'',empty:''},
 'kid':{tab:'kids',name:'ملاحظة',check:true,emptyT:'',empty:''},
 'h-notes':{tab:'husb',name:'ملاحظات البيت',ph:'مثلاً: رقم فني التبريد',note:true,emptyT:'لا ملاحظات بعد',empty:'أرقام الفنيين، مقاسات الفلاتر، مواعيد الصيانة، أماكن العدادات… أي شيء تحتاج تتذكره.'}
};
const SUBS={house:[['req','الطلبات'],['tasks','المهام'],['wife','الزوجة'],['husb','الزوج']]};
const HIDDEN_SUBS={staples:'req'};
const today=()=>{const d=new Date();d.setHours(0,0,0,0);return d};
const S={ob:[],tx:[],tasks:[],shop:[],req:[],staples:[],plan:[],routine:[],shoplog:[],kids:[],nudge:[],calM:null,calD:null,screen:'home',bView:'month',items:[],profiles:[],reqList:'week',settings:{},car:{},tab:'home',sub:{house:'req'},expP:'month',month:ymOf(new Date()),loaded:0,canWrite:true,uid:null,names:{},asked:new Set()};
let db=null,user=null;
const dlabel=s=>{const d=pd(s);return d.getDate()+' '+MONTHS[d.getMonth()]};
const monthLabel=k=>{const d=pd(k+'-01');return MONTHS[d.getMonth()]+' '+d.getFullYear()};
const shiftMonth=(k,n)=>{const d=pd(k+'-01');d.setMonth(d.getMonth()+n);return ymOf(d)};
const dueIn=(k,day)=>{const d=pd(k+'-01');const last=new Date(d.getFullYear(),d.getMonth()+1,0).getDate();d.setDate(Math.min(day,last));return d};
const isPaid=(o,k)=>!!(o.paid&&o.paid[k]);
const daysTo=d=>Math.round((d-today())/864e5);
const rel=n=>n===0?'اليوم':n===1?'غداً':n===-1?'متأخر يوم':n<0?`متأخر ${-n} يوم`:n===2?'بعد يومين':`بعد ${n} يوم`;
const who=id=>id?(id===S.uid?'أنت':(S.names[id]||'')):'';
const cur=()=>S.tab in SUBS?S.sub[S.tab]:S.tab;
const myRole=()=>(S.profiles.find(p=>p.id===S.uid)||{}).role||'';
const isVar=t=>t.type!=='income'&&!t.ob;   // مصروف متغير
const isFix=t=>t.type!=='income'&&!!t.ob;  // مصروف ثابت مدفوع
const me=()=>(window.Store&&Store.meta.myName)||'';
const tell=t=>{try{Store.notifyPartner(t)}catch(e){}};

const occ=(o,k)=>{
  if(o.kind==='once')return o.date&&o.date.slice(0,7)===k?[{d:pd(o.date),k:'once'}]:[];
  if(o.kind==='yearly')return +o.month===pd(k+'-01').getMonth()+1?[{d:dueIn(k,+o.day||1),k}]:[];
  if(o.start&&k<o.start.slice(0,7))return[];
  return[{d:dueIn(k,+o.day||1),k}];
};
const obWhen=o=>o.kind==='once'?'مرة واحدة · '+dlabel(o.date):o.kind==='yearly'?'سنوي · '+(+o.day||1)+' '+MONTHS[(+o.month||1)-1]:'كل شهر · يوم '+(+o.day||1);

/* ---------- العرض ---------- */
const txOf=k=>S.tx.filter(t=>(t.date||'').slice(0,7)===k);
function header(){}
function catBars(tx){
  const m={};for(const t of tx)if(t.type!=='income')m[t.cat||'أخرى']=(m[t.cat||'أخرى']||0)+(+t.amount||0);
  const a=Object.entries(m).sort((x,y)=>y[1]-x[1]);if(!a.length)return'';
  const max=a[0][1];
  return`<h2>أين ذهبت الفلوس</h2><div class="card bars">${a.map(([c,v])=>`<div class="bar"><div class="lab"><span>${esc(c)}</span><b>${esc(fmt(v))}</b></div><div class="tr"><i style="width:${v/max*100}%"></i></div></div>`).join('')}</div>`;
}
function obChip(o,k,d){
  if(isPaid(o,k))return`<button class="chip paid" data-act="unpay" data-id="${esc(o.id)}" data-k="${esc(k)}">✓ مدفوع</button>`;
  const n=daysTo(d);
  return`<button class="chip ${n<0?'late':'pay'}" data-act="pay" data-id="${esc(o.id)}" data-k="${esc(k)}">${n<0?'متأخر · ادفع':'دفعت'}</button>`;
}
function upcoming(lim=7,ylim=30){
  const now=ymOf(new Date()),nxt=shiftMonth(now,1),items=[];
  for(const o of S.ob)for(const k of[now,nxt])for(const x of occ(o,k)){if(isPaid(o,x.k))continue;const n=daysTo(x.d),L=o.kind==='yearly'?ylim:lim;if(n<=L&&(n>=0||k===now||o.kind==='once'))items.push({o,x,n})}
  return items.sort((a,b)=>a.n-b.n);
}
function carAlerts(){
  const c=S.car,a=[];
  if(+c.oilEvery&&+c.lastOilKm&&+c.mileage){const left=+c.lastOilKm+ +c.oilEvery- +c.mileage;if(left<=500)a.push({t:'تبديل زيت السيارة',s:left<=0?`متأخر ${kmf(-left)}`:`باقي ${kmf(left)}`,late:left<=0})}
  for(const[f,n]of[['insurance','تجديد تأمين السيارة'],['inspection','السنوية والتسجيل']])if(c[f]){const d=daysTo(pd(c[f]));if(d<=30)a.push({t:n,s:rel(d)+' · '+dlabel(c[f]),late:d<0})}
  return a;
}
/* ---------- الطلبات: أسبوعية / شهرية / سنوية ---------- */
const RL={week:{name:'أسبوعية',full:'طلبات الأسبوع',cat:'أكل وبقالة',reset:'تتصفّر كل سبت'},month:{name:'شهرية',full:'طلبات الشهر',cat:'أخرى',reset:'تتصفّر أول كل شهر'},year:{name:'سنوية',full:'طلبات السنة',cat:'أخرى',reset:'تتصفّر أول كل سنة'}};
const RLK=['week','month','year'];
// بداية الدورة الحالية: آخر سبت، أول الشهر، أول السنة
function periodStart(l){const d=today();if(l==='week'){d.setDate(d.getDate()-((d.getDay()+1)%7))}else if(l==='month')d.setDate(1);else{d.setMonth(0,1)}return d.getTime()}
const reqOf=l=>S.req.filter(r=>(r.list||'week')===l&&!r.archived);
const stapleOf=r=>r.staple?S.staples.find(x=>x.id===r.staple):S.staples.find(x=>x.title===r.title);
const priceOf=r=>(+r.price||unitPrice(r.title))*qtyMul(r.qty);
const qtyMul=q=>{q=String(q||'').replace(/[٠-٩]/g,d=>'٠١٢٣٤٥٦٧٨٩'.indexOf(d));if(/نص|نصف/.test(q))return .5;if(/ربع/.test(q))return .25;const m=q.match(/\d+(\.\d+)?/);const n=m?+m[0]:1;return n>0&&n<=30?n:1};
const safeUrl=u=>/^https?:\/\//i.test(String(u||''))?u:'';
// تصفير تلقائي: المشترى من دورة سابقة يختفي، وغير المشترى يبقى للدورة الجاية
let resetting=false;
async function autoReset(){return;
  if(resetting||!S.loaded)return;const todo=S.req.filter(r=>!r.archived&&r.done&&(r.doneAt||0)<periodStart(r.list||'week'));
  if(!todo.length)return;resetting=true;
  try{for(const r of todo)await db.collection('req').doc(r.id).update({archived:true})}finally{resetting=false}
}
function reqWidget(full,formFirst){
  const L=S.reqList,open=reqOf(L).filter(r=>!r.done).sort((a,b)=>(a.ts||0)-(b.ts||0)),bought=reqOf(L).filter(r=>r.done).sort((a,b)=>(b.doneAt||0)-(a.doneAt||0));
  const cnt=l=>reqOf(l).filter(r=>!r.done).length;
  const row=r=>{const w=who(r.by),st=stapleOf(r),pr=priceOf(r),lk=safeUrl((st||{}).link);const sub=[r.qty,pr?'~'+fmt(pr)+((st||{}).unit?' / '+st.unit:''):'',w&&w!=='أنت'?w:''].filter(Boolean).join(' · ');return`<div class="row${r.done?' done':''}"><button class="check${r.done?' on':''}" data-act="reqtoggle" data-id="${esc(r.id)}" aria-label="تم">${r.done?'✓':''}</button><div class="main" data-act="edit" data-kind="req" data-id="${esc(r.id)}"><div class="t">${esc(r.title)}</div>${sub?`<div class="s">${esc(sub)}</div>`:''}</div>${lk?`<a class="lnk" href="${esc(lk)}" target="_blank" rel="noopener" aria-label="الرابط">🔗</a>`:''}${full?`<button class="x" data-act="del" data-kind="req" data-id="${esc(r.id)}">حذف</button>`:''}</div>`};
  const lim=full?999:5,shown=open.slice(0,lim);
  const form=`<form id="reqForm" autocomplete="off"${formFirst?' style="border-top:0;border-bottom:1px solid var(--line)"':''}><input id="reqIn"><button>أضف</button></form>`;
  let h=`<div class="card reqw" id="reqW"><div class="seg">${RLK.map(l=>`<button type="button" data-act="reqtab" data-v="${l}" class="${l===L?'on':''}">${RL[l].name}${cnt(l)?`<small>${cnt(l)}</small>`:''}</button>`).join('')}</div>`;
  const openTitles=new Set(open.map(r=>r.title));
  const sts=S.staples.filter(x=>(x.list||'week')===L&&!openTitles.has(x.title)).sort((a,b)=>(a.order||0)-(b.order||0)||(a.ts||0)-(b.ts||0));
  const chips=`<div class="chiprow">${sts.map(x=>`<button type="button" class="schip" data-act="addstaple" data-id="${esc(x.id)}">+ ${esc(x.title)}${+x.price?`<small>${esc(Math.round(+x.price).toLocaleString('en-US'))}</small>`:''}</button>`).join('')}<button type="button" class="schip more" data-act="go" data-tab="house" data-sub="staples">${sts.length?'تعديل':'+ أغراض دائمية'}</button></div>`;
  if(formFirst)h+=form+chips;
  h+=shown.length?shown.map(row).join(''):bought.length?`<div class="empty" style="padding:14px">كل الطلبات انشترت ✓</div>`:'';
  if(open.length>lim)h+=`<div class="row" style="min-height:44px"><button class="linkbtn" data-act="go" data-tab="todo">+${open.length-lim} غيرها ‹</button></div>`;
  if(full&&bought.length)h+=bought.map(row).join('');
  if(bought.length)h+=`<div class="closebar"><span>انشترى ${bought.length}${open.length?` · باقي ${open.length}`:''}</span><button type="button" data-act="reqclose">خلصت · شكد كلفت؟</button></div>`;
  if(!formFirst)h+=form+chips;
  const est=open.reduce((a,r)=>a+priceOf(r),0),unk=open.filter(r=>!priceOf(r)).length;
  if(est)h+=`<div class="est">التقدير ~${esc(fmt(est))}${unk?` (+${unk} بدون سعر)`:''}</div>`;
  h+=`</div>`;
  return h;
}
function reqCloseSheet(l,auto){
  const bought=reqOf(l).filter(r=>r.done);if(!bought.length)return;
  sheetKind='reqclose';sheetId=l;
  showSheet(`<h3>${auto?'🎉 خلصت '+esc(RL[l].full)+'!':'تسجيل كلفة '+esc(RL[l].full)}</h3>
  <p class="note" style="text-align:start;margin:0 0 12px">${bought.length} غرض: ${esc(bought.slice(0,8).map(r=>r.title).join('، '))}${bought.length>8?'…':''}</p>
  ${fld('fAmt','شكد كلفتك؟ (دينار)','',`inputmode="numeric"`)}
  ${bought.reduce((a,r)=>a+priceOf(r),0)?`<div class="note" style="margin:-6px 0 10px;text-align:start">التقدير حسب أسعاركم: ~${esc(fmt(bought.reduce((a,r)=>a+priceOf(r),0)))}</div>`:''}
  <div class="f"><label for="fCat">التصنيف</label><select id="fCat">${opt(EXP,RL[l].cat)}</select></div>
  <div class="acts"><button class="btn">سجّل وصفّر القائمة</button><button class="btn ghost" type="button" data-act="close">بعدين</button></div>
  <div class="note">ينسجل كمصروف متغير، والأشياء اللي ما انشترت تبقى بالقائمة.</div>`,async()=>{
    const a=num(g('#fAmt'));if(!a)return mark('#fAmt');const cat=g('#fCat');closeSheet();
    let ref=null;
    if(!await write(async()=>{ref=await db.collection('tx').add({type:'expense',amount:a,cat,date:ymd(new Date()),note:`${RL[l].full} · ${bought.length} غرض`,req:l,items:bought.map(r=>r.title),ts:Date.now(),by:S.uid||''})}))return;
    for(const r of bought)await write(()=>db.collection('req').doc(r.id).update({archived:true,tx:ref.id}));
    tell(`تم تسوّق ${RL[l].full} · ${fmt(a)} — ${me()}`);
  });
  setTimeout(()=>$('#fAmt')&&$('#fAmt').focus(),80);
}
async function reqToggle(r){
  const nowDone=!r.done;
  await write(()=>db.collection('req').doc(r.id).update({done:nowDone,doneAt:nowDone?Date.now():null}));
  const l=r.list||'week';
  if(nowDone&&!pendingReq().some(x=>!x.done&&x.id!==r.id))setTimeout(shopDoneSheet,250);
}
// نقل قائمة التسوق القديمة إلى الطلبات الأسبوعية (مرة وحدة)
async function migrateShop(){
  for(const t of S.shop){await db.collection('req').doc('shop-'+t.id).set({title:t.title,qty:t.qty||'',list:'week',done:!!t.done,doneAt:t.done?(t.dts||Date.now()):null,by:t.by||'',ts:t.ts||Date.now()});await db.collection('shop').doc(t.id).delete()}
}
function itemRow(i){
  const cfg=SEC[i.sec],st=+i.stage||0;
  const sub=[i.who&&('لـ '+i.who),i.size&&('مقاس '+i.size),+i.amount?fmt(i.amount):'',i.note].filter(Boolean).join(' · ');
  if(cfg.stages)return`<div class="row"><div class="main" data-act="edit" data-kind="${i.sec}" data-id="${esc(i.id)}"><div class="t">${esc(i.title)}</div><div class="s">${esc(cfg.name)}${sub?' · '+esc(sub):''}</div></div><button class="chip ${st===0?'late':'gold'}" data-act="stage" data-id="${esc(i.id)}">${STAGES[st]} ←</button></div>`;
  return`<div class="row"><button class="check" data-act="itoggle" data-id="${esc(i.id)}" aria-label="تم"></button><div class="main" data-act="edit" data-kind="${i.sec}" data-id="${esc(i.id)}"><div class="t">${esc(i.title)}</div><div class="s">${esc(cfg.name)}${sub?' · '+esc(sub):''}</div></div></div>`;
}
function vDuties(){
  const r=myRole();
  if(!r)return`<h2>إلي</h2><div class="card rolepick"><div class="t">حتى تطلعلك واجباتك هنا: أنت منو؟</div><div class="s" style="color:var(--mute);font-size:14px">تنسأل مرة وحدة، وتكدر تغيّرها من الإعدادات.</div><div class="two"><button class="btn ghost" data-act="role" data-v="husband">الزوج</button><button class="btn ghost" data-act="role" data-v="wife">الزوجة</button></div></div>`;
  let rows=[];
  if(r==='husband'){
    rows=S.items.filter(i=>i.sec==='h-repairs'&&!i.done).sort((a,b)=>(a.ts||0)-(b.ts||0)).slice(0,4).map(itemRow);
  }else{
    const open=S.items.filter(i=>(i.sec==='w-laundry'&&(+i.stage||0)<3)||((i.sec==='w-home'||i.sec==='w-clothes')&&!i.done));
    rows=open.sort((a,b)=>(a.ts||0)-(b.ts||0)).slice(0,5).map(itemRow);
  }
  const tab=r==='husband'?'husb':'wife';
  return`<h2>إلي <small>${r==='husband'?'الزوج':'الزوجة'}</small></h2><div class="card">${rows.length?rows.join(''):`<div class="empty" style="padding:16px">ما عندك شي معلّق ✓</div>`}<div class="row" style="min-height:46px"><button class="linkbtn" data-act="go" data-tab="${tab}">${r==='husband'?'قسم الزوج':'قسم الزوجة'} ‹</button></div></div>`;
}
function expCard(){
  const P=S.expP,t=today();
  const start=P==='week'?new Date(periodStart('week')):P==='month'?new Date(t.getFullYear(),t.getMonth(),1):new Date(t.getFullYear(),0,1);
  const from=ymd(start),list=S.tx.filter(x=>x.type!=='income'&&(x.date||'')>=from&&(x.date||'')<=ymd(t));
  let fix=0,vr=0;const m={};for(const x of list){const a=+x.amount||0;if(x.ob)fix+=a;else vr+=a;m[x.cat||'أخرى']=(m[x.cat||'أخرى']||0)+a}
  const top=Object.entries(m).sort((x,y)=>y[1]-x[1]).slice(0,3);
  const n=x=>Math.round(+x||0).toLocaleString('en-US');
  let h=`<div class="card expc"><div class="seg">${[['week','هذا الأسبوع'],['month','هذا الشهر'],['year','هذه السنة']].map(([k,l])=>`<button type="button" data-act="expp" data-v="${k}" class="${k===P?'on':''}">${l}</button>`).join('')}</div>
  <div class="num"><b>${esc(n(fix+vr))}<u>د.ع</u></b><span>ثابتة ${esc(n(fix))} · متغيرة ${esc(n(vr))}</span></div>`;
  const b=+S.settings.budget||0;
  if(P==='month'&&b){const p=Math.min(100,(fix+vr)/b*100);h+=`<div class="bt"><div class="s" style="font-size:13px;color:var(--mute)">صُرف ${Math.round((fix+vr)/b*100)}% من الميزانية</div><div class="btrack${fix+vr>b?' over':''}"><i style="width:${p}%"></i></div></div>`}
  if(top.length)h+=`<div class="cats">${top.map(([c,v])=>`<div><span>${esc(c)}</span><b>${esc(fmt(v))}</b></div>`).join('')}</div>`;
  h+=`<div class="row" style="min-height:46px"><button class="linkbtn" data-act="go" data-tab="money">التفاصيل ‹</button></div></div>`;
  return h;
}
function vHome(){
  const r=myRole();
  let h='';
  // مستحق قريباً (يظهر بس إذا أكو شي)
  const items=upcoming().slice(0,3);
  if(items.length)h+=`<h2 style="margin-top:4px">مستحق قريباً</h2><div class="card">${items.map(({o,x,n})=>`<div class="row"><div class="main" data-act="edit" data-kind="ob" data-id="${esc(o.id)}"><div class="t">${esc(o.name)}</div><div class="s">${esc(rel(n))} · ${esc(fmt(o.amount))}</div></div>${obChip(o,x.k,x.d)}</div>`).join('')}</div>`;
  // الطلبات: قلب التطبيق
  h+=`<h2${items.length?'':' style="margin-top:4px"'}>${r==='husband'?'يحتاج مسواق':'شنو نحتاج؟'}</h2>`+reqWidget(false,r!=='husband');
  // المصاريف
  h+=`<h2>المصاريف</h2>`+expCard();
  // إلي
  h+=vDuties();
  return h;
}
function vStaples(){
  let h=`<h2 style="margin-top:4px">الأغراض الدائمية</h2>
  <p class="note" style="text-align:start;margin:0 0 10px">الأشياء اللي تشترونها دائماً. تطلع أزرار تحت خانة الطلبات، ضغطة وحدة وتنضاف. حطوا السعر التقريبي حتى يطلع تقدير الكلفة، والرابط إذا تشترونها من موقع أو محل.</p>`;
  for(const l of RLK){
    const xs=S.staples.filter(x=>(x.list||'week')===l).sort((a,b)=>(a.order||0)-(b.order||0)||(a.ts||0)-(b.ts||0));
    h+=`<h2>${esc(RL[l].name)} <small>${xs.length}</small></h2><form class="secForm" data-staple="${l}"><input autocomplete="off"><button>أضف</button></form><div class="card">`;
    if(!xs.length){h=h.replace(/<div class="card">$/,'');continue}
    h+=xs.map(x=>`<div class="row"><div class="main" data-act="edit" data-kind="staple" data-id="${esc(x.id)}"><div class="t">${esc(x.title)}</div><div class="s">${+x.price?'~'+esc(fmt(x.price))+(x.unit?' / '+esc(x.unit):''):'بدون سعر · اضغط حتى تضيفه'}</div></div>${safeUrl(x.link)?`<a class="lnk" href="${esc(x.link)}" target="_blank" rel="noopener">🔗</a>`:''}<button class="x" data-act="del" data-kind="staples" data-id="${esc(x.id)}">حذف</button></div>`).join('');
    h+=`</div>`;
  }
  return h;
}
function vHouse(){
  const c=S.sub.house;
  if(c==='staples')return vStaples();
  if(c==='req'){
    let h=reqWidget(true,true);
    const spent=RLK.map(l=>{const m=txOf(ymOf(new Date())).filter(t=>t.req===l);return[l,m.reduce((a,t)=>a+(+t.amount||0),0),m.length]}).filter(x=>x[2]);
    if(spent.length)h+=`<div class="day" style="margin-top:12px">كلفة الطلبات هذا الشهر: ${spent.map(([l,v,n])=>`${RL[l].name} ${fmt(v)}${n>1?` (${n} مرات)`:''}`).join(' · ')}</div>`;
    return h;
  }
  if(c==='tasks'){
    const T=listItems(S.tasks,'tasks');
    let h=`<form class="secForm" id="qTask2"><input id="qTaskIn2" autocomplete="off"><button>أضف</button></form><div class="card">`;
    h=T.open.length?h+T.open.map(T.row).join('')+`</div>`:h.replace(/<div class="card">$/,'');
    if(T.done.length)h+=`<h2>أُنجزت <small>${T.done.length}</small></h2><div class="card">${T.done.slice(0,15).map(T.row).join('')}</div>`;
    return h;
  }
  const secs=c==='wife'?['w-home','w-laundry','w-clothes']:['h-repairs','h-notes'];
  let h=c==='husb'?`<h2 style="margin-top:4px">السيارة</h2>`+vCar():'';
  for(const sec of secs){const cfg=SEC[sec];h+=`<h2${!h?' style="margin-top:4px"':''}>${esc(cfg.name)}</h2><form class="secForm" data-sec="${sec}"><input autocomplete="off"><button>أضف</button></form>`+vItems(sec)}
  return h;
}
function nextYearKey(o){const t=today();let k=t.getFullYear()+'-'+pad(+o.month||1);if(dueIn(k,+o.day||1)<t&&isPaid(o,k))k=(t.getFullYear()+1)+'-'+pad(+o.month||1);else if(dueIn(k,+o.day||1)<t&&daysTo(dueIn(k,+o.day||1))<-60)k=(t.getFullYear()+1)+'-'+pad(+o.month||1);return k}
function vOb(){
  const k=S.month;
  if(!S.ob.length)return`<div class="card"><div class="empty"><b>لا توجد التزامات بعد</b>أضف الفواتير الشهرية والدفعات السنوية (كأقساط المدارس) مرة واحدة، وعند الدفع اضغط "دفعت".<br><button class="linkbtn" data-act="new" data-kind="ob">+ أضف مصروف ثابت</button></div></div>`;
  const list=S.ob.map(o=>({o,x:occ(o,k)[0]})).filter(r=>r.x).sort((a,b)=>a.x.d-b.x.d);
  let tot=0,paid=0;for(const r of list){tot+=+r.o.amount||0;if(isPaid(r.o,r.x.k))paid+=+r.o.amount||0}
  let h=`<h2>هذا الشهر <small>دُفع ${esc(fmt(paid))} من ${esc(fmt(tot))}</small></h2><div class="card">`;
  h+=list.length?list.map(({o,x})=>`<div class="row"><div class="main" data-act="edit" data-kind="ob" data-id="${esc(o.id)}"><div class="t">${esc(o.name)}${o.kind==='yearly'?'<span class="tag">سنوي</span>':''}</div><div class="s">${esc(obWhen(o))}${o.cat?' · '+esc(o.cat):''}</div></div><span class="amt">${esc(fmt(o.amount))}</span>${obChip(o,x.k,x.d)}</div>`).join(''):`<div class="empty">لا التزامات مستحقة في هذا الشهر.</div>`;
  h+=`</div>`;
  const yr=S.ob.filter(o=>o.kind==='yearly').sort((a,b)=>(+a.month-+b.month)||(+a.day-+b.day));
  if(yr.length){const sum=yr.reduce((s,o)=>s+(+o.amount||0),0);
    h+=`<h2>الالتزامات السنوية <small>${esc(fmt(sum))} في السنة</small></h2><div class="card"><div class="row"><div class="main"><div class="t">خصّصوا ${esc(fmt(sum/12))} كل شهر</div><div class="s">حتى لا تأتي الدفعات السنوية مرة واحدة</div></div></div>${yr.map(o=>{const nk=nextYearKey(o);const n=daysTo(dueIn(nk,+o.day||1));return`<div class="row"><div class="main" data-act="edit" data-kind="ob" data-id="${esc(o.id)}"><div class="t">${esc(o.name)}</div><div class="s">${esc(obWhen(o))} · ${isPaid(o,nk)?'مدفوع':esc(rel(n))}</div></div><span class="amt">${esc(fmt(o.amount))}</span></div>`}).join('')}</div>`}
  const later=S.ob.filter(o=>o.kind!=='yearly'&&o.kind!=='once'&&!list.some(r=>r.o===o));
  if(later.length)h+=`<h2>شهرية تبدأ لاحقاً</h2><div class="card">${later.map(o=>`<div class="row"><div class="main" data-act="edit" data-kind="ob" data-id="${esc(o.id)}"><div class="t">${esc(o.name)}</div><div class="s">${esc(obWhen(o))}</div></div><span class="amt">${esc(fmt(o.amount))}</span></div>`).join('')}</div>`;
  return h;
}
function vMoney(){
  const k=S.month;
  let h=`<div class="mnav2"><button data-act="mprev" aria-label="الشهر السابق">›</button><span>${esc(monthLabel(k))}</span><button data-act="mnext" aria-label="الشهر التالي">‹</button></div>`;
  // ١) المصاريف الثابتة
  if(!S.ob.length)h+=`<h2>مصاريف ثابتة</h2><div class="card"><div class="empty"><b>ما عندك مصاريف ثابتة بعد</b>المولدة، الإيجار، الإنترنت، قسط المدرسة… تضيفها مرة وحدة وتتكرر كل شهر أو كل سنة، والتطبيق يذكّرك بيها.<br><button class="linkbtn" data-act="new" data-kind="ob">+ أضف مصروف ثابت</button></div></div>`;
  else{
    const list=S.ob.map(o=>({o,x:occ(o,k)[0]})).filter(r=>r.x).sort((a,b)=>a.x.d-b.x.d);
    let tot=0,paid=0;for(const r of list){tot+=+r.o.amount||0;if(isPaid(r.o,r.x.k))paid+=+r.o.amount||0}
    h+=`<h2>مصاريف ثابتة <small>${list.length?`دُفع ${esc(fmt(paid))} من ${esc(fmt(tot))}`:''}</small></h2><div class="card">`;
    h+=list.length?list.map(({o,x})=>`<div class="row"><div class="main" data-act="edit" data-kind="ob" data-id="${esc(o.id)}"><div class="t">${esc(o.name)}${o.kind==='yearly'?'<span class="tag">سنوي</span>':''}</div><div class="s">${esc(fmt(o.amount))} · ${esc(o.kind==='once'?dlabel(o.date):'يوم '+(+o.day||1))}</div></div>${obChip(o,x.k,x.d)}</div>`).join(''):`<div class="empty" style="padding:16px">ما أكو مصاريف ثابتة هذا الشهر.</div>`;
    const yr=S.ob.filter(o=>o.kind==='yearly');
    if(yr.length){const sum=yr.reduce((a,o)=>a+(+o.amount||0),0);h+=`<div class="row"><div class="main"><div class="s">المصاريف الثابتة السنوية ${esc(fmt(sum))} بالسنة، يعني خصّصوا ${esc(fmt(sum/12))} كل شهر</div></div></div>`}
    h+=`<div class="row" style="min-height:48px"><button class="linkbtn" data-act="new" data-kind="ob">+ مصروف ثابت</button></div></div>`;
  }
  // ٢) المصاريف المتغيرة
  const all=txOf(k),tx=all.filter(isVar).sort((a,b)=>(b.date||'').localeCompare(a.date||'')||(b.ts||0)-(a.ts||0));
  const out=tx.reduce((a,t)=>a+(+t.amount||0),0);
  h+=`<h2>مصاريف متغيرة <small>${tx.length?esc(fmt(out)):''}</small></h2>`;
  if(!tx.length)h+=`<div class="card"><div class="empty"><b>ما مسجّل مصاريف متغيرة بعد</b>اضغط + وسجّل أي مبلغ دفعته (خضرة، بانزين، مطعم…).</div></div>`;
  else{const g={};for(const t of tx)(g[t.date]=g[t.date]||[]).push(t);h+=Object.entries(g).map(([d,a])=>`<div class="day">${esc(dlabel(d))}</div><div class="card">${a.map(t=>txRow(t)).join('')}</div>`).join('')}
  h+=catBars(all.filter(t=>t.type!=='income'));
  h+=`<button class="linkrow" data-act="aisheet"><span>✦ اسأل الذكاء الاصطناعي عن مصاريفكم</span><span class="go">‹</span></button>`;
  return h;
}
function addChooser(){
  sheetKind='choose';sheetId='c';
  showSheet(`<h3>شنو تريد تضيف؟</h3>
  <button class="linkrow" type="button" data-act="new" data-kind="tx" style="margin-top:0"><span><b>مصروف متغير</b><br><small style="color:var(--mute)">أي مبلغ دفعته هسه (خضرة، بانزين، مطعم…)</small></span><span class="go">‹</span></button>
  <button class="linkrow" type="button" data-act="new" data-kind="ob"><span><b>مصروف ثابت</b><br><small style="color:var(--mute)">يتكرر كل شهر أو كل سنة، والتطبيق يذكّرك بيه</small></span><span class="go">‹</span></button>
  <div class="acts" style="margin-top:14px"><button class="btn ghost" type="button" data-act="close">إغلاق</button></div>`);
}
function homeChooser(){
  sheetKind='choose';sheetId='h';
  const o=(k,t,d)=>`<button class="linkrow" type="button" data-act="new" data-kind="${k}"${k==='req'?' style="margin-top:0"':''}><span><b>${t}</b><br><small style="color:var(--mute)">${d}</small></span><span class="go">‹</span></button>`;
  showSheet(`<h3>شنو تريد تضيف؟</h3>${o('req','طلب','شي نحتاجه بالمسواق أو للبيت')}${o('tx','مصروف متغير','مبلغ دفعته هسه')}${o('ob','مصروف ثابت','يتكرر كل شهر أو كل سنة')}${o('tasks','مهمة','شغلة لازم تنسوى')}<div class="acts" style="margin-top:14px"><button class="btn ghost" type="button" data-act="close">إغلاق</button></div>`);
}
function txRow(t,withDate){const w=who(t.by);const title=t.ob&&t.note?t.note:(t.cat||'أخرى');const sub=[t.ob?(t.cat!=='أخرى'?t.cat:'مصروف ثابت'):'',t.car&&t.car!==t.note?t.car:'',t.ob?'':t.note,t.km?kmf(t.km):'',withDate&&t.date?dlabel(t.date):'',w&&('أضافه: '+w)].filter(Boolean).join(' · ');return`<div class="row"><div class="main" data-act="edit" data-kind="${t.car?'car':'tx'}" data-id="${esc(t.id)}"><div class="t">${esc(title)}</div><div class="s">${esc(sub)||'&nbsp;'}</div></div><span class="amt${t.type==='income'?' in':''}">${t.type==='income'?'+':''}${esc(fmt(t.amount))}</span></div>`}
function vTx(){
  const tx=txOf(S.month).sort((a,b)=>(b.date||'').localeCompare(a.date||'')||(b.ts||0)-(a.ts||0));
  if(!tx.length)return`<div class="card"><div class="empty"><b>لا مصاريف في ${esc(monthLabel(S.month))}</b>سجّل المصروف لحظة دفعه، يكفي المبلغ والتصنيف.<br><button class="linkbtn" data-act="new" data-kind="tx">+ سجّل مصروفاً</button></div></div>`;
  const g={};for(const t of tx)(g[t.date]=g[t.date]||[]).push(t);
  return Object.entries(g).map(([d,a])=>`<div class="day">${esc(dlabel(d))}</div><div class="card">${a.map(txRow).join('')}</div>`).join('')+catBars(tx);
}
function vCar(){
  const c=S.car,y=String(new Date().getFullYear());
  const ctx=S.tx.filter(t=>t.car).sort((a,b)=>(b.date||'').localeCompare(a.date||'')||(b.ts||0)-(a.ts||0));
  const yearTx=ctx.filter(t=>(t.date||'').startsWith(y)),monthSum=ctx.filter(t=>(t.date||'').slice(0,7)===S.month).reduce((s,t)=>s+(+t.amount||0),0);
  let h=`<div class="card carcard" data-act="carprofile">`;
  if(c.model||c.mileage){
    const next=+c.lastOilKm&&+c.oilEvery?+c.lastOilKm+ +c.oilEvery:0;
    h+=`<div class="s" style="color:var(--mute);font-size:13px">سيارتنا · اضغط للتعديل</div><div class="big">${esc(c.model||'السيارة')}${c.year?' '+esc(c.year):''}</div>${c.plate?`<div class="s" style="color:var(--mute)">${esc(c.plate)}</div>`:''}
    <div class="kgrid"><div><small>العدّاد</small><b>${c.mileage?esc(kmf(c.mileage)):'—'}</b></div><div><small>الزيت القادم عند</small><b>${next?esc(kmf(next)):'—'}</b></div><div><small>التأمين</small><b>${c.insurance?esc(dlabel(c.insurance)):'—'}</b></div><div><small>السنوية</small><b>${c.inspection?esc(dlabel(c.inspection)):'—'}</b></div></div>`;
  }else h+=`<div class="empty" style="padding:8px"><b>أضف بيانات السيارة</b>الموديل، العدّاد، موعد تبديل الزيت، التأمين والسنوية، لتصلك التنبيهات في الرئيسية.</div>`;
  h+=`</div>`;
  const ca=carAlerts();
  if(ca.length)h+=`<h2>تنبيهات</h2><div class="card">${ca.map(a=>`<div class="row"><div class="main"><div class="t">${esc(a.t)}</div><div class="s">${esc(a.s)}</div></div><span class="chip ${a.late?'late':'gold'}">${a.late?'متأخر':'قريب'}</span></div>`).join('')}</div>`;
  const byType={};for(const t of yearTx)byType[t.car]=(byType[t.car]||0)+(+t.amount||0);
  const ys=Object.values(byType).reduce((a,b)=>a+b,0);
  h+=`<h2>مصاريف السيارة <small>${esc(monthLabel(S.month))}: ${esc(fmt(monthSum))} · ${y}: ${esc(fmt(ys))}</small></h2>`;
  const ent=Object.entries(byType).sort((a,b)=>b[1]-a[1]);
  if(ent.length){const mx=ent[0][1];h+=`<div class="card bars" style="margin-bottom:12px">${ent.map(([k,v])=>`<div class="bar"><div class="lab"><span>${esc(k)}</span><b>${esc(fmt(v))}</b></div><div class="tr"><i style="width:${v/mx*100}%"></i></div></div>`).join('')}</div>`}
  h+=`<div class="card">${ctx.length?ctx.slice(0,40).map(t=>{const sub=[dlabel(t.date),t.note,t.km?kmf(t.km):''].filter(Boolean).join(' · ');return`<div class="row"><div class="main" data-act="edit" data-kind="car" data-id="${esc(t.id)}"><div class="t">${esc(t.car||'أخرى')}</div><div class="s">${esc(sub)}</div></div><span class="amt">${esc(fmt(t.amount))}</span></div>`}).join(''):`<div class="empty">سجّل الوقود والزيت والتصليحات بالضغط على +، وتُحسب تلقائياً ضمن مصاريف البيت.</div>`}</div>`;
  return h;
}
function vItems(sec,flt){
  const cfg=SEC[sec],all=S.items.filter(i=>i.sec===sec&&(!flt||flt(i)));
  const sub=i=>[i.remind&&!i.done?remLabel(i.remind):'',i.who&&('لـ '+i.who),i.size&&('مقاس '+i.size),+i.amount?fmt(i.amount):'',who(i.by)&&('أضافه: '+who(i.by))].filter(Boolean).join(' · ');
  if(!all.length)return'';
  if(cfg.note){return`<div class="card">${all.sort((a,b)=>(b.ts||0)-(a.ts||0)).map(i=>`<div class="row"><div class="main" data-act="edit" data-kind="${sec}" data-id="${esc(i.id)}"><div class="t">${esc(i.title)}</div>${i.note?`<div class="body">${esc(i.note)}</div>`:''}</div></div>`).join('')}</div>`}
  if(cfg.stages){
    const open=all.filter(i=>(+i.stage||0)<3).sort((a,b)=>(+a.stage||0)-(+b.stage||0)||(a.ts||0)-(b.ts||0)),ready=all.filter(i=>(+i.stage||0)>=3);
    const row=i=>{const st=+i.stage||0;return`<div class="row"><div class="main" data-act="edit" data-kind="${sec}" data-id="${esc(i.id)}"><div class="t">${esc(i.title)}</div>${i.note||sub(i)?`<div class="s">${esc([i.note,sub(i)].filter(Boolean).join(' · '))}</div>`:''}</div><button class="chip ${st===0?'late':st===3?'paid':'gold'}" data-act="stage" data-id="${esc(i.id)}">${STAGES[st]}${st<3?' ←':''}</button></div>`};
    let h=`<div class="card">${open.length?open.map(row).join(''):`<div class="empty">كل الغسيل جاهز.</div>`}</div>`;
    if(ready.length)h+=`<div style="display:flex;justify-content:space-between;align-items:center;margin-top:10px"><span style="color:var(--mute);font-size:14px">جاهز ${ready.length}</span><button class="linkbtn" data-act="clearsec" data-sec="${sec}">مسح الجاهز</button></div><div class="card">${ready.map(row).join('')}</div>`;
    return h;
  }
  const open=all.filter(i=>!i.done).sort((a,b)=>(a.ts||0)-(b.ts||0)),done=all.filter(i=>i.done).sort((a,b)=>(b.dts||0)-(a.dts||0));
  const row=i=>`<div class="row${i.done?' done':''}"><button class="check${i.done?' on':''}" data-act="itoggle" data-id="${esc(i.id)}" aria-label="تم">${i.done?'✓':''}</button><div class="main" data-act="edit" data-kind="${sec}" data-id="${esc(i.id)}"><div class="t">${esc(i.title)}</div>${i.note||sub(i)?`<div class="s">${esc([i.note,sub(i)].filter(Boolean).join(' · '))}</div>`:''}</div></div>`;
  const pending=cfg.buy?open.reduce((s,i)=>s+(+i.amount||0),0):0;
  let h=pending?`<div class="day" style="margin-top:0">التكلفة التقديرية للمعلّق: ${esc(fmt(pending))}</div>`:'';
  h+=`<div class="card">${open.length?open.map(row).join(''):`<div class="empty">لا شيء معلّق.</div>`}</div>`;
  if(done.length)h+=`<div style="display:flex;justify-content:space-between;align-items:center;margin-top:10px"><span style="color:var(--mute);font-size:14px">${cfg.buy==='ملابس'?'تم شراؤه':'تم'} ${done.length}</span><button class="linkbtn" data-act="clearsec" data-sec="${sec}"${flt&&all[0]&&all[0].kid?` data-kid="${esc(all[0].kid)}"`:''}>مسح المنجز</button></div><div class="card">${done.slice(0,20).map(row).join('')}</div>`;
  return h;
}
function listItems(arr,kind){
  const open=arr.filter(t=>!t.done).sort((a,b)=>(a.due||'9').localeCompare(b.due||'9')||(a.ts||0)-(b.ts||0));
  const done=arr.filter(t=>t.done).sort((a,b)=>(b.dts||0)-(a.dts||0));
  const row=t=>{const s=[t.due&&('موعدها '+dlabel(t.due)),t.qty,who(t.by)&&('أضافه: '+who(t.by))].filter(Boolean).join(' · ');return`<div class="row${t.done?' done':''}"><button class="check${t.done?' on':''}" data-act="toggle" data-kind="${kind}" data-id="${esc(t.id)}" aria-label="تم">${t.done?'✓':''}</button><div class="main" data-act="edit" data-kind="${kind}" data-id="${esc(t.id)}"><div class="t">${esc(t.title)}</div>${s?`<div class="s">${esc(s)}</div>`:''}</div><button class="x" data-act="del" data-kind="${kind}" data-id="${esc(t.id)}">حذف</button></div>`};
  return{open,done,row};
}
function vTodo(){
  const T=listItems(S.tasks,'tasks');
  let h=`<h2 style="margin-top:4px">الطلبات</h2>`+reqWidget(true);
  const spent=RLK.map(l=>{const m=txOf(S.month).filter(t=>t.req===l);return[l,m.reduce((a,t)=>a+(+t.amount||0),0),m.length]}).filter(x=>x[2]);
  if(spent.length)h+=`<div class="day" style="margin-top:10px">كلفة الطلبات بـ ${esc(monthLabel(S.month))}: ${spent.map(([l,v,n])=>`${RL[l].name} ${fmt(v)}${n>1?` (${n} مرات)`:''}`).join(' · ')}</div>`;
  h+=`<h2>المهام <small>${T.open.length} مفتوحة</small></h2><form class="quick" id="qTask2" style="margin-bottom:10px"><input id="qTaskIn2" autocomplete="off"><button>أضف</button></form><div class="card">`;
  h+=T.open.length?T.open.map(T.row).join(''):`<div class="empty">لا مهام مفتوحة.</div>`;
  h+=`</div>`;
  if(T.done.length)h+=`<h2>أُنجزت <small>${T.done.length}</small></h2><div class="card">${T.done.slice(0,15).map(T.row).join('')}</div>`;
  return h;
}
let lastSub='';
function render(){
  if(!db)return;
  header();
  for(const b of document.querySelectorAll('#tabs button'))b.classList.toggle('on',b.dataset.tab===S.tab);
  $('#qTask').hidden=true;
  const c=cur(),cfg=SEC[c];
  $('#qGen').hidden=true;
  const subs=SUBS[S.tab],sk=S.tab+':'+c;
  if(sk!==lastSub){lastSub=sk;const cc=HIDDEN_SUBS[c]||c;$('#subBar').innerHTML=subs?`<div class="seg sub">${subs.map(([v,l])=>`<button data-act="sub" data-v="${v}" class="${v===cc?'on':''}">${l}</button>`).join('')}</div>`:''}
  $('#backBtn').hidden=S.screen==='home';$('#hTitle').textContent=SCR[S.screen]||(S.screen==='staples'?'الأغراض الدائمية':'بيتنا');
  if(!S.loaded)return;
  const v=screenView();
  $('#view').innerHTML=v;
  resolveNames();nativeReschedule();
}
async function resolveNames(){
  if(!user)return;
  const ids=new Set();for(const a of[S.tx,S.tasks,S.req,S.items])for(const t of a)if(t.by&&t.by!==S.uid&&!S.names[t.by])ids.add(t.by);
  if(!ids.size)return;
  try{const ps=await user.profiles([...ids]);let ch=0;for(const i of ids){const n=ps?.[i]?.name||'';if(n){S.names[i]=n.split(' ')[0];ch=1}}if(ch)render()}catch(e){}
}
function banner(msg){$('#banner').innerHTML=msg?`<div class="banner">${esc(msg)}</div>`:''}

/* ---------- النماذج ---------- */
let sheetKind=null,sheetId=null,txType='expense',obKind='monthly';
const guessCat=n=>{n=String(n||'');const m=[[/مولد/,'مولدة'],[/ايجار|إيجار|أجار|اجار/,'إيجار'],[/انترنت|إنترنت|نت\b|اشتراك نت|موبايل|رصيد|اتصال/,'اتصالات وإنترنت'],[/مدرس|جامع|روض|دروس/,'مدارس وتعليم'],[/كهرب|ماء|مي\b/,'كهرباء وماء'],[/سيار|بانزين|بنزين/,'السيارة'],[/قرض|سلف|قسط|اقساط|أقساط/,'أقساط']];for(const[r,c]of m)if(r.test(n))return c;return'أخرى'};
const opt=(arr,v)=>arr.map(c=>`<option${c===v?' selected':''}>${esc(c)}</option>`).join('');
const fld=(id,lab,val,attrs='')=>`<div class="f"><label for="${id}">${lab}</label><input id="${id}" value="${esc(val??'')}" ${attrs}></div>`;
function srcOf(kind){return kind==='ob'?S.ob:kind==='tx'||kind==='car'?S.tx:kind==='tasks'?S.tasks:kind==='shop'?S.shop:kind==='req'?S.req:kind==='staple'?S.staples:kind==='plan'?S.plan:kind==='routine'?S.routine:S.items}
function openSheet(kind,id){
  sheetKind=kind;sheetId=id||null;
  const it=id?srcOf(kind).find(x=>x.id===id)||{}:{};
  let h='';
  if(kind==='tx'){txType=it.type||'expense';
    h=`<h3>${id?'تعديل مصروف':'مصروف متغير'}</h3>
    ${fld('fAmt','المبلغ (دينار)',it.amount,'inputmode="numeric"')}
    <div class="f"><label for="fCat">التصنيف</label><select id="fCat">${opt(txType==='income'?INC:EXP,it.cat||'أكل وبقالة')}</select></div>
    ${fld('fDate','التاريخ',it.date||ymd(new Date()),'type="date"')}
    ${fld('fNote','ملاحظة (اختياري)',it.note,'')}`}
  if(kind==='car'){
    h=`<h3>${id?'تعديل مصروف السيارة':'مصروف سيارة'}</h3>
    <div class="f"><label for="fType">النوع</label><select id="fType">${opt(CARTYPES,it.car||'وقود')}</select></div>
    ${fld('fAmt','المبلغ (دينار)',it.amount,'inputmode="numeric"')}
    <div class="two">${fld('fDate','التاريخ',it.date||ymd(new Date()),'type="date"')}${fld('fKm','العدّاد (اختياري)',it.km||'','inputmode="numeric"')}</div>
    ${fld('fNote','ملاحظة (اختياري)',it.note,'')}
    <div class="note" style="margin:-4px 0 10px;text-align:start">يُحسب ضمن مصاريف البيت، وتبديل الزيت مع العدّاد يحدّث موعد التبديل القادم.</div>`}
  if(kind==='ob'){obKind=it.kind||S.obPreset||'monthly';
    h=`<h3>${id?'تعديل مصروف ثابت':'مصروف ثابت جديد'}</h3>
    ${fld('fName','الاسم',it.name,'')}
    ${fld('fAmt','المبلغ (دينار)',it.amount,'inputmode="numeric"')}
    <div class="f"><div class="seg" id="obSeg"><button type="button" data-k="monthly" class="${obKind==='monthly'?'on':''}">كل شهر</button><button type="button" data-k="yearly" class="${obKind==='yearly'?'on':''}">كل سنة</button><button type="button" data-k="once" class="${obKind==='once'?'on':''}">مرة واحدة</button></div></div>
    <div class="two"><div class="f" id="fMonW" ${obKind!=='yearly'?'hidden':''}><label for="fMon">الشهر</label><select id="fMon">${MONTHS.map((m,i)=>`<option value="${i+1}"${+it.month===i+1?' selected':''}>${m}</option>`).join('')}</select></div>
    <div class="f" id="fDayW" ${obKind==='once'?'hidden':''}><label for="fDay">اليوم</label><input id="fDay" type="number" min="1" max="31" inputmode="numeric" value="${esc(it.day||1)}"></div></div>
    <div class="f" id="fDateW" ${obKind!=='once'?'hidden':''}><label for="fDate">تاريخ الاستحقاق</label><input id="fDate" type="date" value="${esc(it.date||ymd(new Date()))}"></div>
    <div class="f"><label for="fCat">التصنيف</label><select id="fCat">${opt(EXP,it.cat||'أخرى')}</select></div>`}
  if(kind==='plan'){h=`<h3>${id?'تعديل خانة':'خانة جديدة'} · المسواق المعتاد</h3>${fld('fName','الاسم',it.name)}<div class="f"><label for="fPCat">الصنف</label><select id="fPCat"><option value="">بدون (مثل البنزين)</option>${CATS.map(c=>`<option value="${c[0]}"${it.cat===c[0]?' selected':''}>${c[1]}</option>`).join('')}</select></div>${fld('fAmt','المبلغ بالشهر (دينار)',+it.amount||'','inputmode="numeric"')}<div class="note" style="margin:-6px 0 10px;text-align:start">إذا تتركه فارغ والصنف محدد، ينحسب تلقائياً من الأسعار الموسمية.</div>${fld('fNote','ملاحظة (اختياري)',it.note)}${fld('fLink','رابط محل أو ماركت (اختياري)',it.link,'type="url" dir="ltr"')}`}
  if(kind==='routine'){const md=id?rMode(it):'day',dd=rDays(it);h=`<h3>${id?'تعديل شغلة':'شغلة جديدة'} · الروتين</h3>${fld('fName','الشغلة',it.title)}<div class="f"><label>كل وكت؟</label><div class="seg" id="rSeg">${[['day','يومياً'],['days','أيام محددة'],['week','مرة بالأسبوع']].map(([k,l])=>`<button type="button" data-k="${k}" class="${md===k?'on':''}">${l}</button>`).join('')}</div></div><div class="f" id="rDaysW" ${md==='days'?'':'hidden'}><div class="days" id="rDays">${WEEK.map(i=>`<button type="button" class="dchip${dd.includes(i)?' on':''}" data-d="${i}" aria-pressed="${dd.includes(i)}">${DOWS[i]}</button>`).join('')}</div></div>${remindField(it,'time')}`}
  if(kind==='staple'){const l=it.list||'week';
    h=`<h3>غرض دائمي</h3>${fld('fName','الاسم',it.title)}
    <div class="two">${fld('fPrice','السعر التقريبي (دينار)',+it.price||'','inputmode="numeric"')}${fld('fUnit','لكل (اختياري)',it.unit,'')}</div>
    <div class="f"><label for="fList">القائمة</label><select id="fList">${RLK.map(k=>`<option value="${k}"${k===l?' selected':''}>${RL[k].name}</option>`).join('')}</select></div>
    ${fld('fLink','رابط (اختياري)',it.link,'type="url" dir="ltr"')}`}
  if(kind==='req'){const l=it.list||S.reqList;
    const pr=id?priceOf(it):'';
    h=`<h3>${id?'تعديل طلب':'طلب جديد'}</h3>${fld('fName','الطلب',it.title)}<div class="two">${fld('fQty','الكمية (اختياري)',it.qty,'')}${fld('fPrice','السعر (اختياري)',pr||'','inputmode="numeric"')}</div>
    <div class="note" style="margin:-6px 0 10px;text-align:start">السعر اللي تكتبه ينحفظ بالأسعار، فيبقى قريب من السوق.</div>`}
  if(kind==='tasks'||kind==='shop'){
    h=`<h3>${kind==='shop'?(id?'تعديل غرض':'غرض جديد'):(id?'تعديل مهمة':'مهمة جديدة')}</h3>
    ${fld('fName',kind==='shop'?'الغرض':'المهمة',it.title)}
    ${kind==='shop'?fld('fQty','الكمية (اختياري)',it.qty,''):fld('fDate','الموعد (اختياري)',it.due,'type="date"')}`}
  if(SEC[kind]){const cfg=SEC[kind];
    const kn=kind==='kid'?((S.kids.find(x=>x.id===(it.kid||S.kidFor))||{}).name||''):'';
    h=`<h3>${id?'تعديل':'إضافة'} · ${kn?esc(kn):cfg.name}</h3>${fld('fName',kind==='kid'?'الملاحظة':'العنوان',it.title,'')}`;
    if(kind==='w-clothes')h+=`<div class="two">${fld('fWho','لمن',it.who,'')}${fld('fSize','المقاس',it.size,'')}</div>${fld('fAmt','السعر التقريبي (دينار، اختياري)',it.amount||'','inputmode="numeric"')}`;
    if(kind==='h-repairs')h+=fld('fAmt','التكلفة (دينار، اختياري)',it.amount||'','inputmode="numeric"');
    if(kind==='w-laundry')h+=`<div class="f"><label for="fStage">المرحلة</label><select id="fStage">${STAGES.map((s,i)=>`<option value="${i}"${(+it.stage||0)===i?' selected':''}>${s}</option>`).join('')}</select></div>`;
    h+=`<div class="f"><label for="fNote">${cfg.note?'التفاصيل':kind==='kid'?'تفاصيل (اختياري)':'ملاحظة (اختياري)'}</label><textarea id="fNote" ${cfg.note?'':'style="min-height:70px"'}>${esc(it.note||'')}</textarea></div>`;
    if(kind!=='w-laundry')h+=remindField(it,'dt');
    if(cfg.buy&&it.tx)h+=`<div class="note" style="margin:-4px 0 10px">مسجّل في المصاريف</div>`}
  h+=`<div class="acts"><button class="btn" type="submit">حفظ</button><button class="btn ghost" type="button" data-act="close">إغلاق</button></div>`;
  if(id)h+=`<div style="text-align:center;margin-top:10px"><button type="button" class="x" style="width:auto;padding:0 16px" data-act="sdel">حذف</button></div>`;
  if((kind==='tx'||kind==='car')&&(it.ob||it.item))h+=`<div class="note">مسجّل تلقائياً من ${it.ob?'دفع مصروف ثابت':'قسم الزوجة أو الزوج'}</div>`;
  showSheet(h,saveSheet);
  if(kind==='ob'&&!id){const nf=$('#fName'),cf=$('#fCat');nf.addEventListener('input',()=>{if(!cf.dataset.touched)cf.value=guessCat(nf.value)});cf.addEventListener('change',()=>cf.dataset.touched=1)}
}
function showSheet(h,onSave){
  $('#sheet').innerHTML=`<div class="sheetbg" data-act="bg"><form class="sheet" id="sForm" novalidate>${h}</form></div>`;
  const f=$('#sForm');f.addEventListener('submit',e=>{e.preventDefault();onSave&&onSave()});
  if(!sheetId)setTimeout(()=>{const i=f.querySelector('#fAmt,#fName,#fModel');if(i)i.focus()},60);
}
function closeSheet(){$('#sheet').innerHTML='';sheetKind=null}
const num=v=>+String(v||'').replace(/[٠-٩]/g,d=>'٠١٢٣٤٥٦٧٨٩'.indexOf(d)).replace(/[^\d.]/g,'')||0;
const g=s=>($(s)?.value||'').trim();
function mark(s){const el=$(s);if(el){el.style.borderColor='var(--brand)';el.focus()}}
async function saveSheet(){
  const kind=sheetKind,id=sheetId,old=id?srcOf(kind).find(x=>x.id===id)||{}:{};
  let body,col=kind;
  if(kind==='tx'){const a=num(g('#fAmt'));if(!a)return mark('#fAmt');body={...old,type:txType,amount:a,cat:g('#fCat'),date:g('#fDate')||ymd(new Date()),note:g('#fNote')}}
  if(kind==='car'){const a=num(g('#fAmt'));if(!a)return mark('#fAmt');col='tx';body={...old,type:'expense',amount:a,cat:'السيارة',car:g('#fType'),date:g('#fDate')||ymd(new Date()),km:num(g('#fKm'))||'',note:g('#fNote')}}
  if(kind==='ob'){const n=g('#fName'),a=num(g('#fAmt'));if(!n)return mark('#fName');if(!a)return mark('#fAmt');
    let cat=g('#fCat');if(cat==='أخرى')cat=guessCat(n);
    body={...old,name:n,amount:a,kind:obKind,cat};
    const day=Math.min(31,Math.max(1,num(g('#fDay'))||1));
    if(obKind==='once'){body.date=g('#fDate')||ymd(new Date());delete body.day;delete body.month}
    else if(obKind==='yearly'){body.day=day;body.month=+g('#fMon')||1;delete body.date}
    else{body.day=day;delete body.date;delete body.month;body.start=old.start||ymd(new Date())}}
  if(kind==='plan'){const n=g('#fName');if(!n)return mark('#fName');col='plan';let lk=g('#fLink');if(lk&&!/^https?:\/\//i.test(lk))lk='https://'+lk;body={...old,name:n,cat:g('#fPCat'),amount:num(g('#fAmt'))||'',note:g('#fNote'),link:lk}}
  if(kind==='routine'){const n=g('#fName');if(!n)return mark('#fName');col='routine';const md=($('#rSeg .on')||{dataset:{k:'day'}}).dataset.k,dd=[...document.querySelectorAll('#rDays .on')].map(b=>+b.dataset.d);if(md==='days'&&!dd.length){mark('#rDays');return}body={...old,title:n,every:md,days:md==='days'?dd:[],dow:'',rtime:g('#fRem')}}
  if(kind==='staple'){const n=g('#fName');if(!n)return mark('#fName');col='staples';let lk=g('#fLink');if(lk&&!/^https?:\/\//i.test(lk))lk='https://'+lk;body={...old,title:n,price:num(g('#fPrice'))||'',unit:g('#fUnit'),list:g('#fList')||'week',link:lk}}
  if(kind==='req'){const n=g('#fName');if(!n)return mark('#fName');const p=num(g('#fPrice'));body={...old,title:n,qty:g('#fQty'),list:g('#fList')||'week'};if(p)body.price=p;else delete body.price;if(!id){body.done=false}
    // تعلّم السعر: يتحدث سعر الغرض الدائمي
    const st=stapleOf(body),q=qtyMul(body.qty),up=p?Math.round(p/q):0;delete body.price;
    if(up&&st&&+st.price!==up)await write(()=>db.collection('staples').doc(st.id).update({price:up,priceAt:Date.now()}));
    else if(up&&!st&&up!==unitPrice(n)){const c=catItem(n);await write(()=>db.collection('staples').add({title:n,cat:c?c[0]:(body.cat||''),unit:c?c[2]:'',price:up,priceAt:Date.now(),ts:Date.now()}))}}
  if(kind==='tasks'||kind==='shop'){const n=g('#fName');if(!n)return mark('#fName');body={...old,title:n};if(kind==='shop')body.qty=g('#fQty');else body.due=g('#fDate')}
  if(SEC[kind]){const n=g('#fName');if(!n)return mark('#fName');col='items';body={...old,sec:kind,title:n,note:g('#fNote')};if($('#fRem'))body.remind=g('#fRem');if(kind==='kid'){body.kid=old.kid||S.kidFor||'';if(!id)body.done=false}
    if($('#fWho'))body.who=g('#fWho');if($('#fSize'))body.size=g('#fSize');if($('#fAmt'))body.amount=num(g('#fAmt'));if($('#fStage'))body.stage=+g('#fStage')||0}
  delete body.id;
  if(!id){body.ts=Date.now();body.by=S.uid||''}
  closeSheet();
  await write(()=>id?db.collection(col).doc(id).set(body):db.collection(col).add(body));
  if(!id&&kind==='req')tell(`${RL[body.list].full}: ${body.title} — ${me()}`);
  if(!id&&(kind==='shop'||kind==='tasks'))tell(kind==='shop'?`للتسوق: ${body.title} — ${me()}`:`مهمة جديدة: ${body.title} — ${me()}`);
  if(kind==='car'&&body.km){const c={...S.car};let ch=0;if(body.km>(+c.mileage||0)){c.mileage=body.km;ch=1}if(body.car==='تبديل زيت'&&body.km>=(+c.lastOilKm||0)){c.lastOilKm=body.km;ch=1}if(ch)await write(()=>db.doc('settings/car').set(c))}
}
function carProfile(){
  const c=S.car;sheetKind='carprofile';sheetId='car';
  showSheet(`<h3>بيانات السيارة</h3>
  <div class="two">${fld('fModel','الموديل',c.model,'')}${fld('fYear','السنة',c.year,'inputmode="numeric"')}</div>
  ${fld('fPlate','رقم اللوحة (اختياري)',c.plate)}
  ${fld('fMil','قراءة العدّاد الحالية (كم)',c.mileage||'','inputmode="numeric"')}
  <div class="two">${fld('fLast','آخر تبديل زيت عند (كم)',c.lastOilKm||'','inputmode="numeric"')}${fld('fEvery','التبديل كل (كم)',c.oilEvery||5000,'inputmode="numeric"')}</div>
  <div class="two">${fld('fIns','انتهاء التأمين',c.insurance,'type="date"')}${fld('fInsp','موعد السنوية',c.inspection,'type="date"')}</div>
  <div class="f"><label for="fCNote">ملاحظات (نوع الزيت، مقاس الإطارات…)</label><textarea id="fCNote" style="min-height:70px">${esc(c.note||'')}</textarea></div>
  <div class="acts"><button class="btn">حفظ</button><button class="btn ghost" type="button" data-act="close">إغلاق</button></div>`,async()=>{
    const b={...S.car,model:g('#fModel'),year:g('#fYear'),plate:g('#fPlate'),mileage:num(g('#fMil'))||'',lastOilKm:num(g('#fLast'))||'',oilEvery:num(g('#fEvery'))||'',insurance:g('#fIns'),inspection:g('#fInsp'),note:g('#fCNote')};
    closeSheet();await write(()=>db.doc('settings/car').set(b))});
}
async function write(fn){
  try{await fn()}catch(e){console.error(e);banner('تعذّر الحفظ على الجهاز، حاول مرة أخرى.');return false}
  banner('');return true;
}

/* ---------- الإجراءات ---------- */
async function pay(id,k){
  const o=S.ob.find(x=>x.id===id);if(!o)return;let ref=null;
  if(!await write(async()=>{ref=await db.collection('tx').add({type:'expense',amount:+o.amount||0,cat:o.cat||'أخرى',date:ymd(new Date()),note:o.name,ob:id,ts:Date.now(),by:S.uid||''})}))return;
  await write(()=>db.collection('ob').doc(id).update({paid:{[k]:ref.id}}));
  tell(`دُفع ${o.name} · ${fmt(o.amount)} — ${me()}`);
}
async function unpay(id,k){
  const o=S.ob.find(x=>x.id===id);if(!o)return;const tid=o.paid&&o.paid[k];
  await write(()=>db.collection('ob').doc(id).update({paid:{[k]:null}}));
  if(typeof tid==='string')await write(()=>db.collection('tx').doc(tid).delete());
}
async function itoggle(i){
  const cfg=SEC[i.sec];
  if(cfg.buy&&!i.done&&+i.amount){let ref=null;
    if(!await write(async()=>{ref=await db.collection('tx').add({type:'expense',amount:+i.amount,cat:cfg.buy,date:ymd(new Date()),note:i.title,item:i.id,ts:Date.now(),by:S.uid||''})}))return;
    await write(()=>db.collection('items').doc(i.id).update({done:true,dts:Date.now(),tx:ref.id}))}
  else if(i.done&&i.tx){const t=i.tx;await write(()=>db.collection('items').doc(i.id).update({done:false,tx:null}));await write(()=>db.collection('tx').doc(t).delete())}
  else await write(()=>db.collection('items').doc(i.id).update({done:!i.done,dts:Date.now()}));
}
function budget(){
  sheetKind='budget';sheetId='b';
  showSheet(`<h3>الميزانية الشهرية</h3>${fld('fB','الحد الأعلى للمصاريف في الشهر (دينار)',+S.settings.budget||'','inputmode="numeric"')}<div class="acts"><button class="btn">حفظ</button><button class="btn ghost" type="button" data-act="close">إغلاق</button></div><div class="note">اتركها فارغة لإلغاء الميزانية</div>`,async()=>{const v=num(g('#fB'));closeSheet();await write(()=>db.doc('settings/main').set({...S.settings,budget:v}))});
}

/* ---------- الإعدادات والمزامنة ---------- */
const timeAgo=t=>{if(!t)return'لم تتم بعد';const s=Math.round((Date.now()-t)/1000);if(s<60)return'قبل لحظات';const m=Math.round(s/60);if(m<60)return`قبل ${m} دقيقة`;const h=Math.round(m/60);if(h<24)return`قبل ${h} ساعة`;return`قبل ${Math.round(h/24)} يوم`};
function syncLabel(st){
  const p=st.pending;
  if(st.state==='syncing')return['يزامن…','wait spin'];
  if(st.state==='offline')return[p?`بدون نت · ${p} بانتظار`:'بدون نت','off'];
  if(st.state==='auth')return['سجّل الدخول','off'];
  if(st.state==='error')return[p?`لم يُرفع ${p}`:'خطأ بالمزامنة','off'];
  if(p)return[`${p} بانتظار`,'wait'];
  return['','']
}
function paintSync(st){
  const[t,c]=syncLabel(st);$('#syncTxt').textContent=t;$('#syncPill').className='syncpill '+c;
  if(sheetKind==='settings')paintSettings();
}
function settings(){sheetKind='settings';sheetId='s';showSheet('<div id="setBody"></div>',null);paintSettings()}
function paintSettings(){
  const el=$('#setBody');if(!el)return;
  const m=Store.meta,st=Store.status,h=m.household||{};
  const members=Object.entries(m.names||{}).map(([id,n])=>(n||'بدون اسم')+(id===m.uid?' (أنت)':''));
  const stateTxt={ok:'كل شيء متزامن ✓',syncing:'جارٍ المزامنة…',offline:'لا يوجد اتصال. تعديلاتك محفوظة على الجهاز وستُرفع تلقائياً عند الاتصال.',pending:'توجد تعديلات بانتظار الرفع.',auth:'انتهت جلسة الدخول. سجّل خروج ثم ادخل من جديد عند توفر الإنترنت (بعد التأكد أن كل شيء متزامن).',error:'تعذّرت المزامنة: '+(st.error||''),idle:''}[st.state]||'';
  el.innerHTML=`<h3>الإعدادات</h3>
  <h2 style="margin-top:0">المزامنة</h2>
  <div class="card"><div class="row"><div class="main"><div class="t">${esc(stateTxt)}</div><div class="s">آخر مزامنة: ${esc(timeAgo(st.lastSync))}${st.pending?` · ${st.pending} تعديل بانتظار الرفع`:''}</div></div><button class="chip" type="button" data-act="syncnow">زامن الآن</button></div></div>
  <h2>أنا</h2>
  <div class="card"><div class="row"><div class="main"><div class="t">${myRole()==='husband'?'الزوج':myRole()==='wife'?'الزوجة':'غير محدد'}</div><div class="s">الرئيسية تعرض واجباتك حسب هذا</div></div><div class="seg" style="flex:none"><button type="button" data-act="role" data-v="husband" class="${myRole()==='husband'?'on':''}">الزوج</button><button type="button" data-act="role" data-v="wife" class="${myRole()==='wife'?'on':''}">الزوجة</button></div></div></div>
  <h2>التنبيهات</h2>
  <div class="card">
   <div class="row"><div class="main"><div class="t">إشعارات الموبايل</div><div class="s" id="pushS">…</div></div><span id="pushB"></span></div>
   <div class="row"><div class="main" data-act="calsheet"><div class="t">تقويم الموبايل <span class="tag">بدون نت</span></div><div class="s">كل مصروف ثابت يصير موعد بتقويمك ويرن قبله بيوم ويوم الاستحقاق، الساعة ٩ الصبح.</div></div><button class="chip" type="button" data-act="calsheet">إضافة</button></div>
  </div>
  <h2>الميزانية الشهرية</h2>
  <div class="card"><div class="row"><div class="main" data-act="budget"><div class="t">${+S.settings.budget?esc(fmt(S.settings.budget)):'غير محددة'}</div><div class="s">الحد الأعلى للمصاريف في الشهر</div></div><button class="chip" type="button" data-act="budget">${+S.settings.budget?'تعديل':'حدّد'}</button></div></div>
  <h2>رمز دعوة البيت</h2>
  <div class="card" style="padding:14px"><div class="code">${esc(h.code||'—')}</div><div class="note" style="margin-top:6px">زوجتك تنشئ حساباً بإيميلها، ثم تختار "عندي رمز دعوة" وتكتب هذا الرمز.</div>
  ${members.length?`<div class="note">أفراد البيت: ${esc(members.join('، '))}</div>`:''}</div>
  <h2>الحساب</h2>
  <div class="card"><div class="row"><div class="main"><div class="t">${esc(m.myName||'')}</div><div class="s" style="direction:ltr;text-align:right">${esc(m.email||'')}</div></div><button class="x" type="button" data-act="logout">خروج</button></div></div>
  <div class="note">النسخة ${esc(window.BAYITANA_VERSION||'')}${NATIVE?' · تطبيق أندرويد':''}${newApp?` · <a href="${esc(newApp.apk)}" target="_blank" style="color:var(--teal);font-weight:700">نزّل النسخة الجديدة</a>`:''}</div>
  <div class="acts" style="margin-top:16px"><button class="btn ghost" type="button" data-act="close">إغلاق</button></div>`;
  paintPush();
}
const isIOS=()=>/iPhone|iPad|iPod/.test(navigator.userAgent)||(navigator.platform==='MacIntel'&&navigator.maxTouchPoints>1);
const standalone=()=>matchMedia('(display-mode: standalone)').matches||navigator.standalone===true;
async function paintPush(){
  const sEl=$('#pushS'),bEl=$('#pushB');if(!sEl)return;
  if(NATIVE){let p={};try{p=await LN.checkPermissions()}catch(e){}
    if(p.display==='granted'){sEl.textContent='مفعّلة على هذا الجهاز: تذكير بالمصاريف الثابتة الساعة ٩ الصبح (يشتغل بدون نت)، وتحديثات الطرف الثاني كل ربع ساعة تقريباً لما يكون أكو نت.';bEl.innerHTML='<button class="chip" type="button" data-act="ntest">تجربة</button>'}
    else{sEl.textContent='الإشعارات مو مفعّلة لهذا التطبيق.';bEl.innerHTML='<button class="chip pay" type="button" data-act="ntest">فعّل</button>'}
    const cr=document.querySelector('[data-act=calsheet]');if(cr){const row=cr.closest('.row');if(row)row.remove()}
    return}
  const st=await Store.pushState();
  let t='',b='';
  if(st==='unsupported')t=isIOS()&&!standalone()?'على الآيفون: أضف التطبيق للشاشة الرئيسية (زر المشاركة ← إضافة إلى الشاشة الرئيسية) وافتحه من الأيقونة، بعدها فعّل الإشعارات من هنا.':'هذا المتصفح ما يدعم الإشعارات. جرّب Chrome على الأندرويد.';
  else if(st==='denied')t='الإشعارات مرفوضة. فعّلها من إعدادات الموبايل لهذا التطبيق ثم ارجع هنا.';
  else if(st==='on'){t='مفعّلة: تذكير يومي الساعة ٩ الصبح، وإشعار لما الطرف الثاني يدفع أو يضيف للتسوق. تحتاج نت حتى توصل.';b='<button class="chip" type="button" data-act="pushtest">تجربة</button> <button class="x" type="button" data-act="pushoff">إيقاف</button>'}
  else{t='تذكير يومي بالمصاريف الثابتة، وإشعار لما الطرف الثاني يدفع أو يضيف.';b='<button class="chip pay" type="button" data-act="pushon">فعّل</button>'}
  sEl.textContent=t;bEl.innerHTML=b;
}
async function pushAct(a,el){
  const sEl=$('#pushS');el.disabled=true;
  try{
    if(a==='pushon'){if(!navigator.onLine)throw new Error('تحتاج إنترنت حتى تفعّل الإشعارات.');await Store.enablePush();await paintPush();try{await Store.testPush()}catch(e){}}
    else if(a==='pushoff'){await Store.disablePush();await paintPush()}
    else if(a==='pushtest'){const n=await Store.testPush();sEl.textContent=n?'انرسل إشعار تجريبي، لازم يوصلك هسه.':'ما لكيت هذا الجهاز بالاشتراكات، اضغط إيقاف ثم فعّل من جديد.'}
  }catch(e){
    const m=e.message||String(e);
    sEl.textContent=m==='denied'?'ما تم السماح بالإشعارات. إذا ضغطت "رفض" بالغلط، فعّلها من إعدادات الموبايل.':m==='unsupported'?'هذا الجهاز ما يدعم الإشعارات هنا.':m;
  }finally{if(el.isConnected)el.disabled=false}
}
function calSheet(){
  const url=Store.calendarUrl();
  sheetKind='cal';sheetId='cal';
  if(!url){showSheet(`<h3>تقويم الموبايل</h3><p class="note" style="text-align:start">لازم تتزامن مرة وحدة بالنت أولاً. افتح التطبيق وانت متصل وجرّب مرة ثانية.</p><div class="acts"><button class="btn ghost" type="button" data-act="close">إغلاق</button></div>`);return}
  const web=url.replace(/^https:/,'webcal:');
  showSheet(`<h3>المصاريف الثابتة بتقويم الموبايل</h3>
  <p class="note" style="text-align:start;margin:0 0 6px">كل مصروف ثابت يصير موعد يتكرر (شهري أو سنوي)، ويرن الساعة ٩ الصبح قبله بيوم ويوم الاستحقاق (والسنوي قبله بأسبوع هم). التنبيهات تشتغل <b>بدون نت</b>، والتقويم يتحدث من يتوفر النت، وتنشال منه الأشهر المدفوعة.</p>
  <h2>آيفون</h2>
  <a class="btn" style="display:flex;align-items:center;justify-content:center;text-decoration:none" href="${esc(web)}">اشترك بالتقويم</a>
  <p class="note" style="text-align:start">اضغط الزر ← "اشتراك". <b>مهم:</b> بصفحة الاشتراك طفّي خيار <b>"إزالة التنبيهات" (Remove Alerts)</b> حتى يرن التقويم.</p>
  <h2>أندرويد (Google Calendar)</h2>
  <button class="btn ghost" type="button" data-act="calcopy" style="width:100%">انسخ رابط التقويم</button>
  <p class="note" style="text-align:start">افتح calendar.google.com من متصفح (اختر "إصدار سطح المكتب" إذا بالموبايل) ← جنب "تقاويم أخرى" اضغط <b>+</b> ← <b>من عنوان URL</b> ← الصق الرابط. بعدها بتطبيق Google Calendar: الإعدادات ← تقويم <b>بيتنا</b> ← فعّل المزامنة واختر الإشعارات. Google ممكن يتأخر ساعات بتحديث التقويم.</p>
  <div id="calOut"></div>
  <p class="note">لا تشارك هذا الرابط إلا ويا أهل البيت.</p>
  <div class="acts"><button class="btn ghost" type="button" data-act="close">إغلاق</button></div>`);
}
async function calCopy(){
  const url=Store.calendarUrl(),box=$('#calOut');
  try{await navigator.clipboard.writeText(url);box.innerHTML='<div class="allgood" style="margin-top:8px">✓ تم نسخ الرابط</div>'}
  catch(e){box.innerHTML='<textarea readonly id="calTa" style="width:100%;height:90px;direction:ltr;margin-top:8px"></textarea>';$('#calTa').value=url;$('#calTa').select()}
}
async function logout(el){
  if(Store.status.pending&&!el.classList.contains('armed2')){el.classList.add('armed','armed2');el.textContent='في تعديلات ما انرفعت! اضغط للتأكيد';return}
  if(!el.classList.contains('armed')){el.classList.add('armed');el.textContent='تأكيد الخروج';return}
  closeSheet();await Store.signOut();location.reload();
}

/* ---------- نسخ البيانات للذكاء الاصطناعي ---------- */
function dataSummary(){
  const now=ymOf(new Date()),months=[shiftMonth(now,-2),shiftMonth(now,-1),now];
  const m={};for(const k of months){const cats={};let fix=0,vr=0;for(const t of txOf(k)){const a=+t.amount||0;if(isFix(t))fix+=a;else if(isVar(t))vr+=a;else continue;cats[t.cat||'أخرى']=(cats[t.cat||'أخرى']||0)+a}m[monthLabel(k)]={مصاريف_ثابتة:fix,مصاريف_متغيرة:vr,المجموع:fix+vr,حسب_التصنيف:cats}}
  const y=String(new Date().getFullYear()),car={};for(const t of S.tx)if(t.car&&(t.date||'').startsWith(y))car[t.car]=(car[t.car]||0)+(+t.amount||0);
  const it=sec=>S.items.filter(i=>i.sec===sec);
  return{
    التاريخ_اليوم:ymd(new Date()),العملة:'دينار عراقي',الميزانية_الشهرية:+S.settings.budget||'غير محددة',
    آخر_ثلاثة_أشهر:m,
    الالتزامات:S.ob.map(o=>({الاسم:o.name,المبلغ:+o.amount,النوع:o.kind==='yearly'?'سنوي':o.kind==='once'?'مرة واحدة':'شهري',الموعد:obWhen(o)})),
    مستحق_خلال_30_يوماً:upcoming(30,60).map(({o,n})=>({الاسم:o.name,المبلغ:+o.amount,بعد_أيام:n})),
    السيارة:{الموديل:S.car.model||'',العداد:S.car.mileage||'',آخر_تبديل_زيت:S.car.lastOilKm||'',التبديل_كل:S.car.oilEvery||'',التأمين:S.car.insurance||'',السنوية:S.car.inspection||'',مصاريف_هذه_السنة:car,تنبيهات:carAlerts().map(a=>a.t+': '+a.s)},
    تصليحات_معلقة:it('h-repairs').filter(i=>!i.done).map(i=>({العنوان:i.title,التكلفة:+i.amount||0})),
    ملابس_مطلوبة:it('w-clothes').filter(i=>!i.done).map(i=>({العنوان:i.title,لمن:i.who||'',السعر:+i.amount||0})),
    غسيل_معلق:it('w-laundry').filter(i=>(+i.stage||0)<3).length,
    ملاحظات_تدبير_المنزل:it('w-home').filter(i=>!i.done).slice(0,15).map(i=>i.title+(i.note?': '+i.note.slice(0,80):'')),
    ملاحظات_البيت:it('h-notes').slice(0,15).map(i=>i.title+(i.note?': '+i.note.slice(0,80):'')),
    مهام_مفتوحة:S.tasks.filter(t=>!t.done).slice(0,20).map(t=>t.title),
    طلبات_مفتوحة:Object.fromEntries(RLK.map(l=>[RL[l].name,reqOf(l).filter(r=>!r.done).map(r=>r.title)])),
    كلفة_الطلبات_آخر_3_أشهر:Object.fromEntries(months.map(k=>[monthLabel(k),Object.fromEntries(RLK.map(l=>[RL[l].name,txOf(k).filter(t=>t.req===l).reduce((a,t)=>a+(+t.amount||0),0)]))]))
  };
}
const ASK={
  analyze:'حلّل وضع البيت هذا الشهر: أبرز 3 ملاحظات على المصاريف (وقارن بالأشهر السابقة إن وُجدت بيانات)، الالتزامات القادمة والمبلغ الذي يجب تجهيزه، تنبيهات السيارة والتصليحات، ثم 3 توصيات عملية. لا تتجاوز 200 كلمة.',
  save:'اقترح 5 طرق عملية للتوفير مبنية على هذه البيانات تحديداً (اذكر التصنيف والمبلغ التقريبي الذي يمكن توفيره)، مع مراعاة الحياة في الموصل. لا تتجاوز 180 كلمة.',
  plan:'جهّز خطة للشهر القادم: كم يجب أن نخصص للالتزامات الشهرية والسنوية القادمة، ميزانية مقترحة لكل تصنيف بناءً على الصرف السابق، وما يجب الانتباه له في السيارة والبيت. لا تتجاوز 200 كلمة.'
};
const sysText='أنت مساعد مالي ومنزلي لزوجين في الموصل، العراق. العملة دينار عراقي. اكتب بالعربية المبسّطة بجمل قصيرة تناسب شاشة الهاتف. اعتمد فقط على الأرقام الموجودة في البيانات ولا تخترع أرقاماً، وإذا كانت البيانات قليلة قل ذلك بوضوح واقترح ما يجب تسجيله.';
function aiSheet(){
  sheetKind='ai';sheetId='ai';
  showSheet(`<h3>اسأل الذكاء الاصطناعي</h3>
  <p class="note" style="text-align:start;margin:0 0 12px">اختر سؤالاً فيُنسخ مع ملخص بيانات البيت، ثم الصقه في ChatGPT أو Claude أو Gemini.</p>
  <div class="aiq"><button type="button" data-act="ai" data-q="analyze">حلّل هذا الشهر</button><button type="button" data-act="ai" data-q="save">كيف نوفّر؟</button><button type="button" data-act="ai" data-q="plan">جهّزني للشهر القادم</button></div>
  <div class="f"><label for="aiQ">أو اكتب سؤالك</label><input id="aiQ" autocomplete="off"></div>
  <div class="acts"><button class="btn">انسخ السؤال</button><button class="btn ghost" type="button" data-act="close">إغلاق</button></div>
  <div id="copyOut"></div>`,()=>{const q=$('#aiQ').value.trim();if(!q)return mark('#aiQ');copyPrompt('أجب عن سؤال أصحاب البيت بالاعتماد على بياناتهم، باختصار (لا يتجاوز 150 كلمة): '+q)});
}
async function copyPrompt(q){
  const txt=`${sysText}\n\nبيانات بيتنا:\n${JSON.stringify(dataSummary(),null,1)}\n\nالمطلوب: ${q}`;
  const box=$('#copyOut');
  try{await navigator.clipboard.writeText(txt);box.innerHTML='<div class="note" style="text-align:start">تم النسخ. افتح ChatGPT أو Claude أو Gemini والصق النص.</div>'}
  catch(e){box.innerHTML='<div class="note" style="text-align:start">انسخ النص يدوياً (اضغط مطولاً ثم "تحديد الكل"):</div><textarea readonly id="copyTa"></textarea>';$('#copyTa').value=txt;$('#copyTa').select()}
}

/* ---------- الأحداث ---------- */
document.addEventListener('click',async e=>{
  const el=e.target.closest('[data-act],[data-tab]');if(!el||el.closest('#gate'))return;
  const a=el.dataset.act;
  if(a==='scr'){go(el.dataset.v);return}
  if(a==='cat'){catSheet(el.dataset.v);return}
  if(a==='nudge'){await nudge(el);return}
  if(a==='spendq'){spendSheet();return}
  if(a==='sumseen'){LS.set('sum',el.dataset.v);render();return}
  if(a==='price'){priceSheet(el.dataset.v);return}
  if(a==='pricereset'){const st=S.staples.find(x=>x.title===sheetId);closeSheet();if(st)await write(()=>db.collection('staples').doc(st.id).update({price:''}));return}
  if(a==='newkid'){kidSheet();return}
  if(a==='editkid'){kidSheet(el.dataset.id);return}
  if(a==='calm'){S.calM=shiftMonth(S.calM,+el.dataset.v);S.calD=S.calM+'-01';render();return}
  if(a==='cald'){S.calD=el.dataset.v;render();return}
  if(a==='remtoggle'){el.hidden=true;$('#remW').hidden=false;const i=$('#fRem');if(!i.value){if(i.type==='time')i.value='09:00';else{const d=new Date(Date.now()+3600e3);d.setMinutes(0);i.value=ymd(d)+'T'+pad(d.getHours())+':00'}}i.focus();return}
  if(a==='remclear'){$('#fRem').value='';$('#remW').hidden=true;const b=document.querySelector('[data-act="remtoggle"]');if(b)b.hidden=false;return}
  if(a==='back'){goBack();return}
  if(a==='bview'){S.bView=el.dataset.v;render();return}
  if(a==='incomes'){incomesSheet();return}
  if(a==='addinc'){const box=$('#incRows'),i=box.children.length;box.insertAdjacentHTML('beforeend',`<div class="two" data-inc="${i}">${fld('iName'+i,'المصدر','')}${fld('iAmt'+i,'المبلغ الشهري (دينار)','','inputmode="numeric"')}</div>`);return}
  if(a==='goal'){goalSheet();return}
  if(a==='newyearly'){S.obPreset='yearly';openSheet('ob');S.obPreset=null;return}
  if(a==='shopdone'){shopDoneSheet();return}
  if(a==='logview'){logSheet(el.dataset.id);return}
  if(a==='logrepeat'){const x=S.shoplog.find(y=>y.id===el.dataset.id);closeSheet();if(x){const have=new Set(pendingReq().filter(r=>!r.done).map(r=>r.title));for(const i of x.items||[]){const t=i.title||i;if(have.has(t))continue;const st=S.staples.find(y=>y.title===t);await write(()=>db.collection('req').add({title:t,qty:i.qty||'',list:'week',staple:st?st.id:null,done:false,ts:Date.now(),by:S.uid||''}))}go('shop')}return}
  if(a==='rtoggle'){const r=S.routine.find(x=>x.id===el.dataset.id);if(r)await write(()=>db.collection('routine').doc(r.id).update({doneAt:rDone(r)?0:Date.now()}));return}
  if(a==='starter'){for(const[i,[t,ev,dd]]of STARTER.entries())await write(()=>db.collection('routine').add({title:t,every:ev,days:dd||[],dow:'',ts:Date.now()+i}));return}
  if(a==='rall'){routineAllSheet();return}
  if((!a||a==='go')&&el.dataset.tab){if(el.dataset.sub==='staples'){go('staples');return}let t=el.dataset.tab;const scrMap={wife:'wife',husb:'husb',todo:'shop',house:'shop',money:'spend',home:'home'};if(scrMap[t]){go(scrMap[t]);return}const map={};if(t==='house'&&el.dataset.sub&&!map[el.dataset.tab])S.sub.house=el.dataset.sub;S.tab=t;render();scrollTo(0,0);return}
  if(a==='mprev'||a==='mnext'){S.month=shiftMonth(S.month,a==='mprev'?-1:1);render();return}
  if(a==='expp'){S.expP=el.dataset.v;render();return}
  if(a==='sub'){S.sub[S.tab]=el.dataset.v;render()}
  else if(a==='bg'){if(e.target===el)closeSheet()}
  else if(a==='close')closeSheet();
  else if(a==='new'){S.kidFor=el.dataset.kid||null;openSheet(el.dataset.kind)}
  else if(a==='edit')openSheet(el.dataset.kind,el.dataset.id);
  else if(a==='carprofile')carProfile();
  else if(a==='settings')settings();
  else if(a==='syncnow'){Store.syncNow()}
  else if(a==='logout')logout(el);
  else if(a==='ai')copyPrompt(ASK[el.dataset.q]);
  else if(a==='aisheet')aiSheet();
  else if(a==='reqtab'){S.reqList=el.dataset.v;render()}
  else if(a==='reqtoggle'){const r=S.req.find(x=>x.id===el.dataset.id);if(r){el.disabled=true;await reqToggle(r)}}
  else if(a==='reqclose')reqCloseSheet(S.reqList,false);
  else if(a==='addstaple'){const x=S.staples.find(y=>y.id===el.dataset.id);if(x){const l='week';await write(()=>db.collection('req').add({title:x.title,qty:'',list:l,staple:x.id,done:false,ts:Date.now(),by:S.uid||''}));tell(`${RL[l].full}: ${x.title} — ${me()}`)}}
  else if(a==='role'){await write(()=>db.collection('profiles').doc(S.uid).set({role:el.dataset.v,name:Store.meta.myName||''}));if(sheetKind==='settings')setTimeout(paintSettings,60)}
  else if(a==='pushon'||a==='pushoff'||a==='pushtest')pushAct(a,el);
  else if(a==='ntest'){const r=await nativeTest();const sEl=$('#pushS');if(sEl)sEl.textContent=r==='ok'?'انرسل إشعار تجريبي، راح يوصلك خلال ثواني.':r==='denied'?'ما تم السماح. فعّلها من إعدادات الموبايل ← التطبيقات ← بيتنا ← الإشعارات.':r}
  else if(a==='calsheet')calSheet();
  else if(a==='calcopy')calCopy();
  else if(a==='pay'){el.disabled=true;await pay(el.dataset.id,el.dataset.k)}
  else if(a==='unpay'){el.disabled=true;await unpay(el.dataset.id,el.dataset.k)}
  else if(a==='budget')budget();
  else if(a==='toggle'){const k=el.dataset.kind,t=S[k].find(x=>x.id===el.dataset.id);if(t)await write(()=>db.collection(k).doc(t.id).update({done:!t.done,dts:Date.now()}))}
  else if(a==='itoggle'){const i=S.items.find(x=>x.id===el.dataset.id);if(i){el.disabled=true;await itoggle(i)}}
  else if(a==='stage'){const i=S.items.find(x=>x.id===el.dataset.id);if(i){const st=((+i.stage||0)+1)%4;await write(()=>db.collection('items').doc(i.id).update({stage:st}))}}
  else if(a==='del'){
    if(!el.classList.contains('armed')){el.classList.add('armed');el.textContent='تأكيد';setTimeout(()=>{el.classList.remove('armed');el.textContent='حذف'},3000);return}
    await write(()=>db.collection(el.dataset.kind).doc(el.dataset.id).delete())}
  else if(a==='sdel'){
    if(!el.classList.contains('armed')){el.classList.add('armed');el.textContent='اضغط مرة أخرى للتأكيد';return}
    const k=sheetKind,id=sheetId;closeSheet();
    if(k==='kidp'){for(const i of S.items.filter(x=>x.sec==='kid'&&x.kid===id))await write(()=>db.collection('items').doc(i.id).delete());await write(()=>db.collection('kids').doc(id).delete());return}
    const col=k==='car'?'tx':SEC[k]?'items':k==='staple'?'staples':k;/* plan, routine: same name */
    if(col==='tx'){const t=S.tx.find(x=>x.id===id);
      if(t&&t.ob){const o=S.ob.find(x=>x.id===t.ob);const key=o&&o.paid&&Object.keys(o.paid).find(q=>o.paid[q]===id);if(key)await write(()=>db.collection('ob').doc(o.id).update({paid:{[key]:null}}))}
      if(t&&t.item&&S.items.some(x=>x.id===t.item))await write(()=>db.collection('items').doc(t.item).update({tx:null}))}
    await write(()=>db.collection(col).doc(id).delete())}
  else if(a==='clearshop'){for(const t of S.shop.filter(x=>x.done))await write(()=>db.collection('shop').doc(t.id).delete())}
  else if(a==='clearsec'){const sec=el.dataset.sec,kd=el.dataset.kid;for(const i of S.items.filter(x=>x.sec===sec&&(!kd||x.kid===kd)&&(SEC[sec].stages?(+x.stage||0)>=3:x.done)))await write(()=>db.collection('items').doc(i.id).delete())}
});
document.addEventListener('click',e=>{
  const s=e.target.closest('#txSeg button');if(s){txType=s.dataset.t;for(const b of s.parentNode.children)b.classList.toggle('on',b===s);$('#fCat').innerHTML=opt(txType==='income'?INC:EXP);$('#sForm h3').textContent=(sheetId?'تعديل ':'تسجيل ')+(txType==='income'?'دخل':'مصروف')}
  const rs=e.target.closest('#rSeg button');if(rs){for(const b of rs.parentNode.children)b.classList.toggle('on',b===rs);$('#rDaysW').hidden=rs.dataset.k!=='days'}
  const dc=e.target.closest('#rDays .dchip');if(dc){dc.classList.toggle('on');dc.setAttribute('aria-pressed',dc.classList.contains('on'))}
  const qc=e.target.closest('#qCat .dchip');if(qc){for(const b of qc.parentNode.children)b.classList.toggle('on',b===qc)}
  const o=e.target.closest('#obSeg button');if(o){obKind=o.dataset.k;for(const b of o.parentNode.children)b.classList.toggle('on',b===o);$('#fDayW').hidden=obKind==='once';$('#fDateW').hidden=obKind!=='once';$('#fMonW').hidden=obKind!=='yearly'}
});
$('#fab').onclick=()=>{if(S.tab==='money')return addChooser();if(S.tab==='home')return homeChooser();const c=S.sub.house;openSheet(c==='req'?'req':c==='tasks'?'tasks':c==='wife'?'w-home':'h-repairs')};
for(const[f,i,k]of[['#qTask','#qTaskIn','tasks']])$(f).addEventListener('submit',async e=>{e.preventDefault();const v=$(i).value.trim();if(!v)return;$(i).value='';await write(()=>db.collection(k).add({title:v,done:false,ts:Date.now(),by:S.uid||''}));tell(k==='shop'?`للتسوق: ${v} — ${me()}`:`مهمة جديدة: ${v} — ${me()}`)});
document.addEventListener('submit',async e=>{
  if(e.target.id==='shopForm'){e.preventDefault();const i=$('#shopIn'),v=i.value.trim();if(!v)return;const st=S.staples.find(y=>y.title===v),c=catItem(v);i.value='';await write(()=>db.collection('req').add({title:v,qty:'',list:'week',staple:st?st.id:null,cat:c?c[0]:(st&&st.cat)||'',done:false,ts:Date.now(),by:S.uid||''}));tell(`للمسواق: ${v} — ${me()}`);setTimeout(()=>$('#shopIn')&&$('#shopIn').focus(),30)}
  else if(e.target.id==='reqForm'){e.preventDefault();const i=$('#reqIn'),v=i.value.trim();if(!v)return;const l=S.reqList;await write(()=>db.collection('req').add({title:v,qty:'',list:l,done:false,ts:Date.now(),by:S.uid||''}));tell(`${RL[l].full}: ${v} — ${me()}`);setTimeout(()=>$('#reqIn')&&$('#reqIn').focus(),30)}
  else if(e.target.classList.contains('secForm')&&e.target.dataset.staple){e.preventDefault();const l=e.target.dataset.staple,i=e.target.querySelector('input'),v=i.value.trim();if(!v)return;await write(()=>db.collection('staples').add({title:v,list:l,price:'',unit:'',link:'',ts:Date.now()}));setTimeout(()=>{const f=document.querySelector(`.secForm[data-staple="${l}"] input`);f&&f.focus()},30)}
  else if(e.target.classList.contains('secForm')&&e.target.dataset.sec){e.preventDefault();const sec=e.target.dataset.sec,i=e.target.querySelector('input'),v=i.value.trim();if(!v)return;const b={sec,title:v,note:'',done:false,ts:Date.now(),by:S.uid||''};if(SEC[sec].stages)b.stage=0;await write(()=>db.collection('items').add(b));setTimeout(()=>{const f=document.querySelector(`.secForm[data-sec="${sec}"] input`);f&&f.focus()},30)}
  else if(e.target.id==='qTask2'){e.preventDefault();const i=$('#qTaskIn2'),v=i.value.trim();if(!v)return;await write(()=>db.collection('tasks').add({title:v,done:false,ts:Date.now(),by:S.uid||''}));tell(`مهمة جديدة: ${v} — ${me()}`);setTimeout(()=>$('#qTaskIn2')&&$('#qTaskIn2').focus(),30)}
});
// سحب القائمة يمين/يسار للتنقل بين أسبوعية وشهرية وسنوية
let tx0=null;
document.addEventListener('touchstart',e=>{const w=e.target.closest('#reqW');tx0=w&&!e.target.closest('input,button')?{x:e.touches[0].clientX,y:e.touches[0].clientY}:null},{passive:true});
document.addEventListener('touchend',e=>{if(!tx0)return;const dx=e.changedTouches[0].clientX-tx0.x,dy=e.changedTouches[0].clientY-tx0.y;tx0=null;if(Math.abs(dx)<50||Math.abs(dy)>Math.abs(dx))return;const i=RLK.indexOf(S.reqList),n=dx<0?Math.max(0,i-1):Math.min(2,i+1);/* RTL: السحب لليسار يرجع للسابقة */if(n!==i){S.reqList=RLK[n];render()}},{passive:true});
$('#qGen').addEventListener('submit',async e=>{e.preventDefault();const sec=cur();if(!SEC[sec])return;const v=$('#qGenIn').value.trim();if(!v)return;$('#qGenIn').value='';const b={sec,title:v,note:'',done:false,ts:Date.now(),by:S.uid||''};if(SEC[sec].stages)b.stage=0;await write(()=>db.collection('items').add(b))});
document.addEventListener('keydown',e=>{if(e.key==='Escape'&&sheetKind)closeSheet()});

/* ---------- شاشة الدخول ---------- */
const gate=$('#gate');
function gateShell(inner){gate.innerHTML=`<div class="ghead gut"><h1>بيتنا</h1></div><div class="gbody gut">${inner}</div>`;gate.hidden=false;$('#app').hidden=true}
// mode: 'in' = دخول بحساب موجود، 'up' = إنشاء حساب جديد (شاشتان منفصلتان)
function showAuth(msg,ok,em,mode='in'){
  const up=mode==='up';
  gateShell(`<h2 style="margin-top:0">${up?'إنشاء حساب جديد':'تسجيل الدخول'}</h2>
  <div id="aMsg">${msg?`<div class="${ok?'ok':'err'}">${esc(msg)}</div>`:''}</div>
  <form id="authF" novalidate autocomplete="${up?'off':'on'}">
   <div class="f"><label for="aEmail">البريد الإلكتروني</label><input id="aEmail" name="${up?'bayitana-new-email':'email'}" type="email" inputmode="email" autocomplete="${up?'off':'username'}" autocapitalize="off" spellcheck="false" dir="ltr" value="${esc(em||'')}"></div>
   <div class="f"><label for="aPass">${up?'اختر كلمة مرور (٦ أحرف على الأقل)':'كلمة المرور'}</label><input id="aPass" name="${up?'bayitana-new-password':'password'}" type="password" autocomplete="${up?'new-password':'current-password'}" dir="ltr"></div>
   ${up?`<div class="f"><label for="aPass2">أعد كتابة كلمة المرور</label><input id="aPass2" type="password" autocomplete="new-password" dir="ltr"></div>`:''}
   <button class="btn" type="submit" id="aGo">${up?'إنشاء الحساب':'دخول'}</button>
  </form>
  <div class="or">${up?'عندك حساب؟':'أول مرة؟'}</div>
  <button class="btn ghost" type="button" id="aSwitch">${up?'تسجيل الدخول':'إنشاء حساب جديد'}</button>
  <div class="note">الدخول أول مرة يحتاج إنترنت. بعدها يعمل التطبيق بدون إنترنت.</div>`);
  const f=$('#authF'),say=(m,good)=>{$('#aMsg').innerHTML=`<div class="${good?'ok':'err'}">${esc(m)}</div>`;scrollTo(0,0)};
  $('#aSwitch').onclick=()=>showAuth('',false,'',up?'in':'up');
  if(up)setTimeout(()=>$('#aEmail').focus(),50);
  f.addEventListener('submit',async e=>{
    e.preventDefault();
    const em=$('#aEmail').value.trim(),pw=$('#aPass').value;
    if(!em||!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(em)){mark('#aEmail');return say('اكتب بريدك الإلكتروني بشكل صحيح.')}
    if(pw.length<6){mark('#aPass');return say('كلمة المرور لازم تكون ٦ أحرف أو أكثر.')}
    if(up&&$('#aPass2').value!==pw){mark('#aPass2');return say('كلمتا المرور غير متطابقتين.')}
    if(!navigator.onLine)return say('لا يوجد اتصال بالإنترنت. الدخول أول مرة يحتاج إنترنت.');
    const go=$('#aGo');go.disabled=$('#aSwitch').disabled=true;go.textContent=up?'جارٍ إنشاء الحساب…':'جارٍ الدخول…';
    try{
      const r=up?await Store.signUp(em,pw):await Store.signIn(em,pw);
      if(r==='confirm')return showAuth('تم إنشاء الحساب. افتح بريدك واضغط رابط التأكيد، ثم ارجع هنا وسجّل الدخول.',true,em,'in');
      route(r);
    }catch(err){showAuth(err.message||String(err),false,em,mode)}
  });
}
function showHousehold(msg){
  gateShell(`${msg?`<div class="err">${esc(msg)}</div>`:''}
  <div class="f"><label for="hName">اسمك (يظهر للطرف الآخر)</label><input id="hName" value="${esc(Store.meta.myName||'')}"></div>
  <button class="btn" id="hNew">إنشاء بيت جديد</button>
  <div class="or">أو انضم لبيت موجود</div>
  <div class="f"><label for="hCode">رمز الدعوة (من الإعدادات عند الطرف الآخر)</label><input id="hCode" dir="ltr" autocapitalize="characters" style="letter-spacing:4px;text-align:center;font-weight:700"></div>
  <button class="btn ghost" id="hJoin">عندي رمز دعوة · انضمام</button>
  <div class="note"><button class="linkbtn" id="hOut">تسجيل خروج</button></div>`);
  const busy=v=>{for(const b of gate.querySelectorAll('button'))b.disabled=v};
  $('#hNew').onclick=async()=>{const n=$('#hName').value.trim();if(!n)return mark('#hName');busy(true);try{route(await Store.createHousehold(n))}catch(e){showHousehold(e.message)}};
  $('#hJoin').onclick=async()=>{const n=$('#hName').value.trim(),c=$('#hCode').value.trim();if(!n)return mark('#hName');if(!c)return mark('#hCode');busy(true);try{route(await Store.joinHousehold(c,n))}catch(e){showHousehold(e.message)}};
  $('#hOut').onclick=async()=>{await Store.signOut();showAuth()};
}


/* ================= الواجهة الجديدة: أربع مربعات ================= */
const SCR={home:'بيتنا',budget:'الميزانية',shop:'المسواق',husb:'الزوج',wife:'الزوجة',kids:'الأطفال',archive:'المسواق السابق',spend:'المصروف الفعلي',fixed:'المصاريف الثابتة',plan:'المسواق المعتاد بالشهر',prices:'الأسعار',cal:'الرزنامة'};
const SCR_BACK={archive:'shop',plan:'shop',prices:'shop',spend:'budget',fixed:'budget'};
const pendingReq=()=>S.req.filter(r=>!r.archived);
const sum=(a,f)=>a.reduce((x,y)=>x+(+f(y)||0),0);
const ICON={
 budget:'<svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="2" y="6" width="20" height="13" rx="2"/><circle cx="12" cy="12.5" r="2.5"/><path d="M6 9.5v6M18 9.5v6"/></svg>',
 shop:'<svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"><path d="M5 8h14l-1.5 11h-11z"/><path d="M9 8V6a3 3 0 0 1 6 0v2"/></svg>',
 husb:'<svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M14.7 6.3a4 4 0 0 0-5.4 5.4L3 18l3 3 6.3-6.3a4 4 0 0 0 5.4-5.4l-2.5 2.5-2.4-.6-.6-2.4z"/></svg>',
 wife:'<svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"><path d="M3 11l9-7 9 7v9a1 1 0 0 1-1 1h-5v-6H9v6H4a1 1 0 0 1-1-1z"/></svg>',
 kids:'<svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><circle cx="12" cy="12" r="9"/><path d="M8.5 14.5a4.5 4.5 0 0 0 7 0"/><path d="M9 9.5h.01M15 9.5h.01" stroke-width="3"/></svg>'
};
/* ----- الأصناف والأسعار الموسمية (الموصل، كانون الأول 2026) ----- */
const CATS=[['veg','خضروات','🥬'],['fruit','فواكه','🍎'],['meat','لحوم','🥩'],['chick','دجاج','🍗'],['dairy','ألبان وبيض','🥚'],['groc','بقالة','🛍️'],['clean','منظفات','🧴'],['stat','قرطاسية','✏️']];
const CATN=Object.fromEntries(CATS.map(c=>[c[0],c]));
const CATALOG=[["veg","طماطة","كغم",[1750,1500,750,1250],6],["veg","بطاطا","كغم",[1250,1000,875,1000],5],["veg","بصل","كغم",[1250,1000,750,1000],4],["veg","خيار","كغم",[1250,1000,750,1000],3],["veg","باذنجان","كغم",[1500,1250,750,1000],2],["veg","شجر (كوسا)","كغم",[1500,1250,750,1000],2],["veg","فلفل أخضر","كغم",[2000,1750,1000,1500],1],["veg","جزر","كغم",[1000,1250,1500,1250],1],["veg","ليمون","كغم",[1750,2500,3500,2500],1],["veg","ثوم","كغم",[4000,3500,3000,3500],0.5],["veg","بامية","كغم",[5000,4000,2500,3000]],["veg","فاصوليا خضراء","كغم",[3500,3000,2000,2500]],["veg","لهانة","كغم",[750,1000,1250,1000]],["veg","قرنابيط","كغم",[1000,1250,1500,1250]],["veg","خس","حبة",[750,750,1250,1000]],["veg","خضرة (كرفس/معدنوس/ريحان)","باقة",[500,500,500,500],8],["fruit","تفاح","كغم",[2000,2250,2500,1750],3],["fruit","موز","كغم",[2500,2500,2500,2500],3],["fruit","برتقال","كغم",[1250,2000,3000,2000],3],["fruit","لالنكي","كغم",[1500,2250,3000,2000]],["fruit","رمان","كغم",[2000,2500,3000,1500]],["fruit","رقي","كغم",[1500,1000,500,750]],["fruit","بطيخ","كغم",[2000,1500,750,1000]],["fruit","عنب","كغم",[3000,3000,1500,2000],1],["fruit","تمر","كغم",[2000,2000,2000,1750]],["fruit","خوخ / مشمش","كغم",[3500,3000,2000,3000]],["fruit","فراولة","كغم",[4000,2500,4000,4000]],["meat","لحم غنم بالعظم","كغم",[22000,23000,21000,21500],3],["meat","لحم بدون عظم (غنم/عجل)","كغم",[25000,26000,24000,24500]],["meat","لحم عجل بالعظم","كغم",[18000,19000,17500,18000]],["meat","لحم مثروم","كغم",[18000,19000,17500,18000],1],["meat","سمك كارب","كغم",[6500,6500,6000,6250]],["chick","دجاج محلي كامل","كغم",[3500,3750,3500,3250],6],["chick","صدر دجاج","كغم",[7000,7500,7000,6750],1],["chick","أفخاذ دجاج","كغم",[5000,5250,5000,4750]],["chick","دجاج مجمد كامل","دجاجة ~1.2 كغم",[5000,5000,5000,5000]],["dairy","بيض","طبقة 30",[7000,7000,6500,7500],3],["dairy","حليب","لتر",[2000,2000,2000,2000],8],["dairy","لبن رائب","كغم",[2250,2250,2250,2250],4],["dairy","جبن","علبة متوسطة",[2500,2500,2500,2500],2],["dairy","لبن عيران (شنينة)","لتر",[2250,2250,2250,2250]],["groc","تمن بسمتي","كيس 5 كغم",[12000,12000,12000,12000],2],["groc","سكر","كيس 5 كغم",[9500,9500,9500,9500],1],["groc","طحين","كيس 5 كغم",[5500,5500,5500,5500],1],["groc","زيت طبخ","لتر",[3000,3000,3000,3000],3],["groc","معجون طماطة","علبة 800 غم",[3000,3000,3000,3000],2],["groc","عدس / حمص","كغم",[2750,2750,2750,2750],1],["groc","معكرونة","كيس 500 غم",[1250,1250,1250,1250],3],["groc","شاي","علبة 500 غم",[5500,5500,5500,5500],1],["groc","ماء شرب","كارتون 24",[2750,2750,3000,2750],4],["clean","مسحوق غسيل","5 كغم",[12000,12000,12000,12000],1],["clean","سائل صحون","1 لتر",[2250,2250,2250,2250],2],["clean","صابون أيدي","عبوة",[2250,2250,2250,2250],1],["clean","كلور","1 لتر",[1500,1500,1500,1500],2],["clean","منظف أرضيات","1 لتر",[2000,2000,2000,2000],1],["clean","مناديل ورقية","باكيت 5 علب",[3500,3500,3500,3500],1],["clean","ورق تواليت","10 رولات",[4500,4500,4500,4500],1],["clean","أكياس نفايات","رول",[1500,1500,1500,1500],3],["clean","شامبو","عبوة",[4500,4500,4500,4500],1],["clean","ليفة / إسفنج","قطعة",[1000,1000,1000,1000]],["stat","دفتر 60 ورقة","دفتر",[1000,1000,1000,1250],2],["stat","دفتر 100 ورقة","دفتر",[1750,1750,1750,2000]],["stat","أقلام جاف","علبة 10",[2500,2500,2500,3000],0.5],["stat","أقلام رصاص","علبة 12",[2000,2000,2000,2500],0.5],["stat","ممحاة ومبراة","قطعة",[500,500,500,750]],["stat","ألوان خشبية","علبة 12",[3000,3000,3000,3500]],["stat","ورق A4","رزمة 500",[8000,8000,8000,8500]],["stat","صمغ / لاصق","قطعة",[750,750,750,1000]],["stat","حقيبة مدرسية","حقيبة",[25000,25000,25000,30000]]];
const SEASONS=['الشتاء','الربيع','الصيف','الخريف'];
const seasonIdx=(d=new Date())=>{const m=d.getMonth()+1;return m===12||m<=2?0:m<=5?1:m<=8?2:3};
const catItem=t=>{t=String(t||'').trim();if(!t)return null;const ex=CATALOG.find(c=>c[1]===t);if(ex)return ex;return CATALOG.find(c=>{const f=c[1].split(' ')[0];return(t.length>=3&&c[1].startsWith(t))||(f.length>=3&&(t===f||t.startsWith(f+' ')))})||null};
const ovStaple=t=>S.staples.find(x=>x.title===t&&+x.price);
function unitPrice(t){const o=ovStaple(t);if(o)return +o.price;const c=catItem(t);return c?c[3][seasonIdx()]:0}
const catOf=r=>r.cat||(catItem(r.title)||[])[0]||((stapleOf(r)||{}).cat)||'other';
function catMonthly(k){return sum(CATALOG.filter(c=>c[0]===k&&c[4]),c=>unitPrice(c[1])*c[4])}
const planAmt=x=>+x.amount||(x.cat?Math.round(catMonthly(x.cat)/250)*250:0);
function groupByCat(rs){const out=[];for(const[k,n,e]of[...CATS,['other','غيرها','📦']]){const xs=rs.filter(r=>catOf(r)===k);if(xs.length)out.push([k,n,e,xs])}return out}
function cheapest(){const si=seasonIdx();return CATALOG.filter(c=>c[0]==='veg'||c[0]==='fruit').map(c=>[c[1],c[3][si]/(sum(c[3],x=>x)/4)]).sort((a,b)=>a[1]-b[1]).slice(0,3).map(x=>x[0]).join('، ')}
/* ----- التذكير بالوقت ----- */
const t12=hm=>{if(!hm)return'';const[h,m]=hm.split(':').map(Number);return`${h%12||12}:${pad(m)} ${h<12?'ص':'م'}`};
function remLabel(v){if(!v)return'';const[d,t]=String(v).split('T');const n=daysTo(pd(d));return'⏰ '+(n===0?'اليوم':n===1?'باچر':dlabel(d))+' '+t12(t)}
function remindField(it,mode){const v=mode==='time'?(it.rtime||''):(it.remind||'');return`<div class="f remf"><button type="button" class="linkbtn" data-act="remtoggle" ${v?'hidden':''}>⏰ تذكير</button><div id="remW" ${v?'':'hidden'}><label for="fRem">${mode==='time'?'وقت التذكير':'موعد التذكير'}</label><div style="display:flex;gap:8px"><input id="fRem" type="${mode==='time'?'time':'datetime-local'}" value="${esc(v)}" style="flex:1;height:48px;border:1px solid var(--line);border-radius:12px;background:var(--card);padding:0 12px;font-size:16px"><button type="button" class="x" data-act="remclear" style="width:auto;padding:0 12px">إلغاء</button></div></div></div>`}
/* ----- الروتين: أيام متعددة ----- */
const WEEK=[6,0,1,2,3,4,5];
const DOWS=['أحد','اثنين','ثلاثاء','أربعاء','خميس','جمعة','سبت'];
const rDays=r=>Array.isArray(r.days)?r.days.map(Number):(r.every==='week'&&r.dow!==''&&r.dow!==undefined&&r.dow!==null?[+r.dow]:[]);
const rMode=r=>r.every==='day'?'day':rDays(r).length?'days':'week';
const rDone=r=>rMode(r)==='week'?(r.doneAt||0)>=periodStart('week'):(r.doneAt||0)>=+today();
function rLabel(r){const m=rMode(r),d=rDays(r);let s=m==='day'||d.length===7?'يومياً':m==='days'?'كل '+WEEK.filter(i=>d.includes(i)).map(i=>DOW[i]).join(' و'):'مرة بالأسبوع';if(r.rtime)s+=' · ⏰ '+t12(r.rtime);return s}
const isDaily=t=>t.daily&&t.type!=='income';
const myToday=()=>sum(S.tx.filter(t=>isDaily(t)&&t.date===ymd(new Date())&&(t.by||'')===(S.uid||'')),t=>t.amount);
function budgetCalc(){
  const incomes=Array.isArray(S.settings.incomes)?S.settings.incomes:[];
  const income=sum(incomes,x=>x.amount);
  const fixedM=sum(S.ob.filter(o=>o.kind!=='yearly'&&o.kind!=='once'),o=>o.amount);
  const plan=sum(S.plan,planAmt);
  const inst=sum(S.ob.filter(o=>o.kind==='yearly'),o=>o.amount);
  const goal=+S.settings.yearGoal||0;
  const instM=inst/12,saveM=goal/12;
  const mtx=txOf(ymOf(new Date())).filter(t=>t.type!=='income');
  const daily=sum(mtx.filter(isDaily),t=>t.amount);
  const remaining=income-fixedM-plan-instM-saveM-daily;
  const spent=sum(mtx,t=>t.amount);
  return{incomes,income,fixedM,plan,inst,goal,instM,saveM,daily,remaining,spent,savePct:income?saveM/income*100:0};
}
/* تنبيه تجاوز الميزانية مع اقتراحات */
function budgetTips(){
  const m=txOf(ymOf(new Date())).filter(x=>x.type!=='income'&&!x.ob);const tot=sum(m,x=>x.amount);if(!tot)return['أجّلوا أي شراء مو ضروري لأول الشهر الجاي.'];
  const by={};for(const x of m){const c=x.cat||'أخرى';by[c]=(by[c]||0)+(+x.amount||0)}
  const tips=[];
  for(const[c,v]of Object.entries(by).sort((a,b)=>b[1]-a[1]).slice(0,2)){const p=Math.round(v/tot*100);
    if(c==='مطاعم')tips.push(`الأكل برا ${p}٪ من صرفكم (${fmt(v)}). إذا تخلّوه مرة بالأسبوع توفرون تقريباً ${fmt(v/2)}.`);
    else if(c==='أكل وبقالة')tips.push(`المسواق ${p}٪ من الصرف. اشتروا من القائمة بس، والأرخص بهالموسم: ${cheapest()}.`);
    else if(c==='ترفيه وطلعات')tips.push(`الطلعات ${p}٪ (${fmt(v)}). حددوا إلها مبلغ ثابت بالأسبوع.`);
    else if(c==='وقود ومواصلات'||c==='السيارة')tips.push(`المواصلات والسيارة ${p}٪ (${fmt(v)}). جمّعوا المشاوير بطلعة وحدة.`);
    else tips.push(`${c} ${p}٪ من صرفكم (${fmt(v)}). راجعوه إذا تكدرون تقللونه.`)}
  tips.push('أجّلوا أي شراء مو ضروري لأول الشهر الجاي.');
  return tips;
}
function budgetAlert(){
  const b=budgetCalc(),planned=b.fixedM+b.plan;if(!planned||!b.spent)return null;
  const t=today(),dim=new Date(t.getFullYear(),t.getMonth()+1,0).getDate(),day=t.getDate(),left=dim-day,pct=b.spent/planned;
  let lvl=0;if(b.spent>planned)lvl=2;else if(pct>=.8&&left>=5)lvl=1;else if(day>=7&&pct>=.5&&b.spent>planned*day/dim*1.25)lvl=1;
  if(!lvl)return null;
  return{lvl,text:lvl===2?`⚠️ تجاوزتوا المخطط لهذا الشهر بـ ${fmt(b.spent-planned)}`:`⚠️ صرفتوا ${Math.round(pct*100)}٪ من المخطط، وباقي ${left} يوم للشهر`,tips:budgetTips()};
}
/* خلاصة الشهر السابق (أول خمس أيام بالشهر) */
const LS={get:k=>{try{return localStorage.getItem('bay_'+k)}catch(e){return null}},set:(k,v)=>{try{localStorage.setItem('bay_'+k,v)}catch(e){}}};
function monthSummary(){
  const t=today();if(t.getDate()>5)return null;const pk=shiftMonth(ymOf(t),-1);if(LS.get('sum')===pk)return null;
  const m=txOf(pk).filter(x=>x.type!=='income');if(!m.length)return null;
  const b=budgetCalc(),spent=sum(m,x=>x.amount),planned=b.fixedM+b.plan;
  return{k:pk,text:`📊 خلاصة ${monthLabel(pk)}: صرفتوا ${fmt(spent)}${planned?` من ${fmt(planned)} مخطط`:''}${b.income?` · بقى من الدخل ${fmt(b.income-spent)}`:''}`};
}
function tile(k,line,badge,wide){return`<button class="tile${wide?' wide':''}" data-act="scr" data-v="${k}">${badge?`<i class="bdg">${badge}</i>`:''}${ICON[k]}<div><b>${SCR[k]}</b><span>${line}</span></div></button>`}
function routineToday(){
  const dow=today().getDay();
  return S.routine.filter(r=>{const m=rMode(r);return m!=='days'||rDays(r).includes(dow)}).map(r=>({...r,isDone:rDone(r)}));
}
function scrHome(){
  const b=budgetCalc(),pend=pendingReq(),open=pend.filter(r=>!r.done);
  const hOpen=S.items.filter(i=>['h-home','h-repairs','h-car'].includes(i.sec)&&!i.done).length+carAlerts().length;
  const rt=routineToday(),rtLeft=rt.filter(r=>!r.isDone).length,laund=S.items.filter(i=>i.sec==='w-laundry'&&(+i.stage||0)<3).length;
  const wOpen=S.items.filter(i=>['w-home','w-clothes'].includes(i.sec)&&!i.done).length;
  const kOpen=S.items.filter(i=>i.sec==='kid'&&!i.done);
  let h='';
  if(open.length)h+=`<button class="pendbar" data-act="scr" data-v="shop"><span>🛒 أكو مسواق بانتظار التنفيذ · ${open.length} ${open.length===1?'غرض':'أغراض'}</span><span>‹</span></button>`;
  const due=upcoming();if(due.length)h+=`<button class="pendbar" style="background:var(--goldbg);color:var(--gold)" data-act="scr" data-v="fixed"><span>${esc(due[0].o.name)} ${esc(rel(due[0].n))}${due.length>1?` · و${due.length-1} غيره`:''}</span><span>‹</span></button>`;
  const al=budgetAlert();if(al)h+=`<button class="pendbar" style="background:var(--warnbg);color:var(--brand)" data-act="scr" data-v="budget"><span>${esc(al.text)}</span><span>‹</span></button>`;
  const ms=monthSummary();if(ms)h+=`<div class="pendbar" style="background:var(--tealbg);color:var(--teal)"><span>${esc(ms.text)}</span><button class="x" style="width:auto;min-width:40px;color:var(--teal)" data-act="sumseen" data-v="${esc(ms.k)}" aria-label="إخفاء">✕</button></div>`;
  const mt=myToday();
  h+=`<button class="spendq" data-act="spendq"><span>💸 ${mt?`صرفت اليوم ${esc(fmt(mt))}`:'صرفت شي اليوم؟'}</span><span class="go">${mt?'+ ثاني':'سجّل'}</span></button>`;
  const nk=kOpen.filter(i=>i.remind).sort((a,c)=>a.remind.localeCompare(c.remind))[0];
  h+=`<div class="tiles">
  ${tile('budget',b.income?`يبقى ${esc(fmt(b.remaining))} هذا الشهر`:'حدد دخلك الشهري')}
  ${tile('shop',open.length?`${open.length} بالانتظار`:'ماكو طلبات',open.length)}
  ${tile('husb',hOpen?`${hOpen} أشياء تحتاج متابعة`:'ماكو شي معلّق',hOpen)}
  ${tile('wife',rt.length?`روتين اليوم: باقي ${rtLeft} من ${rt.length}${laund?` · ${laund} غسيل`:''}`:(wOpen?`${wOpen} احتياجات`:'نظّمي البيت'),rtLeft+laund)}
  ${tile('kids',!S.kids.length?'ملاحظات وتذكيرات لكل طفل':nk?esc(remLabel(nk.remind)+' · '+nk.title):kOpen.length?`${kOpen.length} ملاحظات`:S.kids.map(k=>esc(k.name)).join('، '),kOpen.length,true)}
  </div>`;
  return h;
}
function spendSheet(){
  sheetKind='spendq';sheetId='q';let cat='مطاعم';
  showSheet(`<h3>💸 صرفت شي اليوم؟</h3>${fld('fAmt','شكد صرفت؟ (دينار)','','inputmode="numeric"')}
  <div class="f"><label>على شنو؟ (اختياري)</label><div class="days" id="qCat">${QUICK.map(([l,c],i)=>`<button type="button" class="dchip${i===0?' on':''}" data-c="${esc(c)}">${l}</button>`).join('')}</div></div>
  ${fld('fNote','ملاحظة (اختياري)','')}
  <div class="acts"><button class="btn">حفظ</button><button class="btn ghost" type="button" data-act="close">إغلاق</button></div>
  <div class="note">ينطرح من المتبقي بالميزانية.</div>`,async()=>{const a=num(g('#fAmt'));if(!a)return mark('#fAmt');const on=document.querySelector('#qCat .on');closeSheet();await saveDaily(a,on?on.dataset.c:'أخرى',g('#fNote'))});
}
const QUICK=[['أكل برا','مطاعم'],['طلعة','ترفيه وطلعات'],['تكسي','وقود ومواصلات'],['غيرها','أخرى']];
async function saveDaily(a,cat,note){await write(()=>db.collection('tx').add({type:'expense',amount:a,cat,date:ymd(new Date()),note:note||'',daily:true,ts:Date.now(),by:S.uid||''}))}
/* ----- الميزانية ----- */
function scrBudget(){
  const b=budgetCalc(),n=x=>Math.round(+x||0).toLocaleString('en-US');
  let h=`<div class="seg" style="margin-bottom:6px">${[['month','الشهرية'],['year','السنوية']].map(([k,l])=>`<button type="button" data-act="bview" data-v="${k}" class="${S.bView===k?'on':''}">${l}</button>`).join('')}</div>`;
  if(S.bView==='month'){
    h+=`<div class="bigsum"><small>يبقى لك هذا الشهر</small><b class="${b.remaining<0?'neg':''}">${esc(n(b.remaining))}<u style="text-decoration:none;font-size:15px;color:var(--mute);margin-inline-start:4px">د.ع</u></b><span>بعد المصاريف الثابتة والمسواق والادخار</span></div>`;
    const al=budgetAlert();
    if(al)h+=`<div class="alertc"><b>${esc(al.text)}</b><ul>${al.tips.map(t=>`<li>${esc(t)}</li>`).join('')}</ul></div>`;
    const L=(lab,sub,val,act,neg)=>`<div class="row"><div class="main" ${act}><div class="t">${lab}</div>${sub?`<div class="s">${sub}</div>`:''}</div><span class="amt ${neg?'neg':'in'}">${neg?'−':'+'} ${esc(fmt(val))}</span></div>`;
    h+=`<div class="card lines">
     ${L('الدخل الشهري',b.incomes.length?esc(b.incomes.map(x=>x.name||'دخل').join('، ')):'اضغط وأضف دخلك الثابت',b.income,'data-act="incomes"',false)}
     ${L('المصاريف الثابتة',`${S.ob.filter(o=>o.kind!=='yearly'&&o.kind!=='once').length} مصروف كل شهر`,b.fixedM,'data-act="scr" data-v="fixed"',true)}
     ${L('المسواق المتوقع',S.plan.length?esc(S.plan.slice(0,4).map(x=>x.name).join('، ')):'حدده من المسواق',b.plan,'data-act="scr" data-v="plan"',true)}
     ${L('حصة الأقساط السنوية',b.inst?`${esc(fmt(b.inst))} بالسنة ÷ ١٢`:'ماكو أقساط سنوية',b.instM,'data-act="bview" data-v="year"',true)}
     ${L('الادخار المطلوب',b.goal?`هدفك ${esc(fmt(b.goal))} بالسنة · ${Math.round(b.savePct)}٪ من الدخل`:'حدد هدف ادخار سنوي',b.saveM,'data-act="goal"',true)}
     ${b.daily?L('مصاريف يومية هذا الشهر','أكل برا، طلعات، تكسي…',b.daily,'data-act="scr" data-v="spend"',true):''}
    </div>`;
    let note='';
    if(!b.income)note='ابدأ بإضافة دخلك الشهري الثابت حتى تنحسب الميزانية.';
    else if(b.remaining<0)note=`المصاريف والادخار أكثر من الدخل بـ ${fmt(-b.remaining)}. خفّض المسواق المتوقع أو هدف الادخار.`;
    else if(!b.goal)note=`القاعدة المعروفة: ادخر ١٠–٢٠٪ من الدخل، يعني ${fmt(b.income*.1)} إلى ${fmt(b.income*.2)} بالشهر. حدد هدف سنوي حتى ينحسب.`;
    else if(b.savePct<10)note=`ادخارك ${Math.round(b.savePct)}٪ من الدخل. إذا تكدر، ارفعه لـ ١٠٪ (${fmt(b.income*.1)} بالشهر).`;
    else note=`✓ تدخر ${Math.round(b.savePct)}٪ من دخلك، ويبقى لك ${fmt(b.remaining)} للطوارئ والإضافي.`;
    h+=`<div class="day" style="margin:12px 4px 0;line-height:1.7">${esc(note)}</div>`;
    h+=`<h2>المصروف الفعلي <small>${esc(monthLabel(ymOf(new Date())))}</small></h2><div class="card"><div class="row"><div class="main" data-act="scr" data-v="spend"><div class="t">صُرف ${esc(fmt(b.spent))}</div><div class="s">من المخطط ${esc(fmt(b.fixedM+b.plan))} · اضغط للتفاصيل وتسجيل مصروف</div></div><span class="go" style="color:var(--mute)">‹</span></div></div>`;
  }else{
    const yr=S.ob.filter(o=>o.kind==='yearly').sort((a,c)=>(+a.month-+c.month)||(+a.day-+c.day));
    h+=`<div class="bigsum"><small>المطلوب للسنة</small><b>${esc(n(b.inst+b.goal))}<u style="text-decoration:none;font-size:15px;color:var(--mute);margin-inline-start:4px">د.ع</u></b><span>يعني ${esc(fmt((b.inst+b.goal)/12))} تنحط على جنب كل شهر</span></div>`;
    h+=`<h2>الأقساط السنوية <small>${esc(fmt(b.inst))}</small></h2><div class="card lines">`;
    h+=yr.map(o=>{const nk=nextYearKey(o);return`<div class="row"><div class="main" data-act="edit" data-kind="ob" data-id="${esc(o.id)}"><div class="t">${esc(o.name)}</div><div class="s">${esc(obWhen(o))} · ${isPaid(o,nk)?'مدفوع ✓':esc(rel(daysTo(dueIn(nk,+o.day||1))))}</div></div><span class="amt">${esc(fmt(o.amount))}</span></div>`}).join('');
    h+=`<div class="row" style="min-height:48px"><button class="linkbtn" data-act="newyearly">+ قسط سنوي (مثل المدرسة)</button></div></div>`;
    h+=`<h2>هدف الادخار السنوي</h2><div class="card lines"><div class="row"><div class="main" data-act="goal"><div class="t">${b.goal?esc(fmt(b.goal)):'غير محدد'}</div><div class="s">${b.goal?`${esc(fmt(b.saveM))} بالشهر · ${Math.round(b.savePct)}٪ من الدخل`:'اضغط وحدد شكد تريد تدخر بالسنة'}</div></div><button class="chip" type="button" data-act="goal">${b.goal?'تعديل':'حدد'}</button></div></div>`;
    if(b.income)h+=`<div class="day" style="margin:12px 4px 0;line-height:1.7">دخل السنة التقريبي ${esc(fmt(b.income*12))} · المصاريف الثابتة ${esc(fmt(b.fixedM*12))} · المسواق ${esc(fmt(b.plan*12))}</div>`;
  }
  return h;
}
function incomesSheet(){
  sheetKind='incomes';sheetId='i';
  const rows=(Array.isArray(S.settings.incomes)&&S.settings.incomes.length?S.settings.incomes:[{name:'الراتب',amount:''}]);
  const r=(x,i)=>`<div class="two" data-inc="${i}">${fld('iName'+i,'المصدر',x.name)}${fld('iAmt'+i,'المبلغ الشهري (دينار)',+x.amount||'','inputmode="numeric"')}</div>`;
  showSheet(`<h3>الدخل الشهري الثابت</h3><div id="incRows">${rows.map(r).join('')}</div>
  <button class="linkbtn" type="button" data-act="addinc">+ مصدر دخل ثاني</button>
  <div class="acts"><button class="btn">حفظ</button><button class="btn ghost" type="button" data-act="close">إغلاق</button></div>`,async()=>{
    const out=[];for(const el of document.querySelectorAll('[data-inc]')){const i=el.dataset.inc,nm=g('#iName'+i),a=num(g('#iAmt'+i));if(a)out.push({name:nm||'دخل',amount:a})}
    closeSheet();await write(()=>db.doc('settings/main').set({...S.settings,incomes:out}));
  });
}
function goalSheet(){
  sheetKind='goal';sheetId='g';const b=budgetCalc();
  showSheet(`<h3>هدف الادخار السنوي</h3>${fld('fGoal','شكد تريد تدخر بالسنة؟ (دينار)',+S.settings.yearGoal||'','inputmode="numeric"')}
  ${b.income?`<div class="note" style="text-align:start;margin:-4px 0 12px">مثال: ١٠٪ من دخلك = ${esc(fmt(b.income*1.2))} بالسنة، و٢٠٪ = ${esc(fmt(b.income*2.4))}.</div>`:''}
  <div class="acts"><button class="btn">حفظ</button><button class="btn ghost" type="button" data-act="close">إغلاق</button></div>`,async()=>{const v=num(g('#fGoal'));closeSheet();await write(()=>db.doc('settings/main').set({...S.settings,yearGoal:v}))});
}
/* ----- المسواق ----- */
function shopRow(r){const w=who(r.by),pr=priceOf(r),sub=[r.qty,pr?'~'+fmt(pr):'',w&&w!=='أنت'?w:''].filter(Boolean).join(' · ');return`<div class="row${r.done?' done':''}"><button class="check${r.done?' on':''}" data-act="reqtoggle" data-id="${esc(r.id)}" aria-label="انشترى">${r.done?'✓':''}</button><div class="main" data-act="edit" data-kind="req" data-id="${esc(r.id)}"><div class="t">${esc(r.title)}</div>${sub?`<div class="s">${esc(sub)}</div>`:''}</div></div>`}
function shareText(open){let t='🛒 مسواق بيتنا\n';for(const[k,n,e,xs]of groupByCat(open))t+=`\n${e} ${n}:\n`+xs.map(r=>'• '+r.title+(r.qty?` (${r.qty})`:'')).join('\n')+'\n';const est=sum(open,priceOf);if(est)t+=`\nالتقدير: ~${fmt(est)}`;return t}
function scrShop(){
  const pend=pendingReq(),open=pend.filter(r=>!r.done).sort((a,b)=>(a.ts||0)-(b.ts||0)),bought=pend.filter(r=>r.done).sort((a,b)=>(b.doneAt||0)-(a.doneAt||0));
  let h=`<form class="addshop" id="shopForm" autocomplete="off"><input id="shopIn" aria-label="أضف للمسواق"><button>أضف</button></form>`;
  h+=`<div class="cats">${CATS.map(([k,n,e])=>{const c=open.filter(r=>catOf(r)===k).length;return`<button type="button" class="catb" data-act="cat" data-v="${k}"><span aria-hidden="true">${e}</span>${n}${c?`<i>${c}</i>`:''}</button>`}).join('')}</div>`;
  h+=`<h2 style="margin-top:4px">بالانتظار <small>${open.length}</small></h2>`;
  if(open.length||bought.length){h+=`<div class="card">${groupByCat(open).map(([k,n,e,xs])=>`<div class="ghd">${e} ${n}</div>${xs.map(shopRow).join('')}`).join('')}${bought.length?`<div class="ghd">✓ انشترى</div>${bought.map(shopRow).join('')}`:''}</div>`}
  else h+=`<div class="allgood">ماكو مسواق بالانتظار ✓</div>`;
  if(open.length)h+=`<div class="pills"><a class="pill" href="https://wa.me/?text=${esc(encodeURIComponent(shareText(open)))}" target="_blank" rel="noopener">📤 أرسل بالواتساب</a>${myRole()!=='husband'?`<button type="button" class="pill" data-act="nudge">👋 ذكّر الزوج</button>`:''}</div>`;
  if(pend.length){const est=sum(open,priceOf)+sum(bought,priceOf);h+=`<div class="shopbar"><div><small>${bought.length?`انشترى ${bought.length} من ${pend.length}`:'التقدير'}</small><b>${est?'~'+esc(fmt(est)):'—'}</b></div><button type="button" data-act="shopdone" ${bought.length?'':'disabled'}>اكتملت</button></div>`}
  h+=`<button class="linkrow" data-act="scr" data-v="plan"><span>📋 المسواق المعتاد بالشهر <small style="color:var(--mute)">~${esc(fmt(sum(S.plan,planAmt)))}</small></span><span class="go">‹</span></button>`;
  h+=`<button class="linkrow" data-act="scr" data-v="archive" style="margin-top:8px"><span>🗂 المسواق السابق <small style="color:var(--mute)">(${S.shoplog.length})</small></span><span class="go">‹</span></button>`;
  h+=`<button class="linkrow" data-act="scr" data-v="prices" style="margin-top:8px"><span>🏷 الأسعار <small style="color:var(--mute)">(${SEASONS[seasonIdx()]})</small></span><span class="go">‹</span></button>`;
  return h;
}
function catSheet(k){
  const c=CATN[k];if(!c)return;sheetKind='cat';sheetId=k;
  const pendT=new Set(pendingReq().filter(r=>!r.done).map(r=>r.title)),si=seasonIdx();
  const xs=CATALOG.filter(x=>x[0]===k).map(x=>({t:x[1],u:x[2],p:unitPrice(x[1])}));
  for(const st of S.staples)if(st.cat===k&&!xs.some(x=>x.t===st.title))xs.push({t:st.title,u:st.unit||'',p:+st.price||0});
  showSheet(`<h3>${c[2]} ${c[1]}</h3><div class="note" style="text-align:start;margin:-8px 0 10px">أسعار ${SEASONS[si]} التقريبية بالموصل</div>
  <div class="card">${xs.map(x=>{const on=pendT.has(x.t);return`<label class="row pick${on?' done':''}"><input type="checkbox" value="${esc(x.t)}" ${on?'checked disabled':''}><div class="main"><div class="t">${esc(x.t)}</div><div class="s">${on?'بالمسواق':x.p?'~'+esc(fmt(x.p))+(x.u?' / '+esc(x.u):''):''}</div></div></label>`}).join('')}</div>
  ${fld('fOther','غرض ثاني بهذا الصنف (اختياري)','','autocomplete="off"')}
  <div class="acts"><button class="btn" id="catGo">أضف للمسواق</button><button class="btn ghost" type="button" data-act="close">إغلاق</button></div>`,async()=>{
    const sel=[...document.querySelectorAll('#sForm .pick input:checked:not(:disabled)')].map(i=>i.value),o=g('#fOther');
    if(o&&!sel.includes(o))sel.push(o);if(!sel.length)return closeSheet();
    closeSheet();
    for(const t of sel)await write(()=>db.collection('req').add({title:t,qty:'',list:'week',cat:k,done:false,ts:Date.now(),by:S.uid||''}));
    if(o&&!catItem(o)&&!S.staples.some(x=>x.title===o))await write(()=>db.collection('staples').add({title:o,cat:k,price:'',unit:'',ts:Date.now()}));
    tell(`للمسواق: ${sel.slice(0,8).join('، ')}${sel.length>8?'…':''} — ${me()}`);
  });
  const up=()=>{const n=document.querySelectorAll('#sForm .pick input:checked:not(:disabled)').length+(g('#fOther')?1:0);$('#catGo').textContent=n?`أضف ${n} للمسواق`:'أضف للمسواق'};
  $('#sForm').addEventListener('change',up);$('#fOther').addEventListener('input',up);
}
async function nudge(el){
  const open=pendingReq().filter(r=>!r.done);if(!open.length)return;
  const last=Math.max(0,...S.nudge.map(x=>+x.ts||0));
  if(Date.now()-last<10*60e3){el.textContent='انبعث قبل شوية ✓';return}
  const text=`👋 ${me()||'البيت'} تذكّرك بالمسواق: ${open.slice(0,6).map(r=>r.title).join('، ')}${open.length>6?'…':''}`;
  el.disabled=true;
  await write(()=>db.collection('nudge').add({text,ts:Date.now(),by:S.uid||''}));
  for(const x of S.nudge.slice().sort((a,b)=>(b.ts||0)-(a.ts||0)).slice(10))await write(()=>db.collection('nudge').doc(x.id).delete());
  tell(text);el.textContent='انبعث للزوج ✓';
}
function scrPlan(){
  const plan=S.plan.slice().sort((a,b)=>(a.order||0)-(b.order||0)||(a.ts||0)-(b.ts||0));
  let h=`<div class="bigsum"><small>المتوقع بالشهر</small><b>${esc(Math.round(sum(plan,planAmt)).toLocaleString('en-US'))}<u style="text-decoration:none;font-size:15px;color:var(--mute);margin-inline-start:4px">د.ع</u></b><span>ينحسب بالميزانية · الأسعار حسب ${SEASONS[seasonIdx()]}</span></div>`;
  h+=`<div class="card lines">`+plan.map(x=>{const auto=!+x.amount&&x.cat,v=planAmt(x);return`<div class="row"><div class="main" data-act="edit" data-kind="plan" data-id="${esc(x.id)}"><div class="t">${esc(x.name)}</div><div class="s">${auto?'تقدير تلقائي من الأسعار':+x.amount?'مبلغك':'اضغط وحدد المبلغ'}${x.note?' · '+esc(x.note):''}</div></div>${safeUrl(x.link)?`<a class="lnk" href="${esc(x.link)}" target="_blank" rel="noopener" aria-label="الرابط">🔗</a>`:''}<span class="amt">${v?(auto?'~':'')+esc(fmt(v)):'<span style="color:var(--brand);font-weight:600">حدد</span>'}</span></div>`}).join('');
  h+=`<div class="row" style="min-height:48px"><button class="linkbtn" data-act="new" data-kind="plan">+ خانة</button></div></div>`;
  return h;
}
function scrPrices(){
  const si=seasonIdx();
  let h=`<div class="day" style="margin:0 4px 6px;line-height:1.7">أسعار ${SEASONS[si]} التقريبية بالموصل. تتغير وحدها مع الموسم، والسعر اللي تعدّله يبقى هو المعتمد.</div>`;
  for(const[k,n,e]of CATS){
    const xs=CATALOG.filter(c=>c[0]===k),extra=S.staples.filter(x=>x.cat===k&&!xs.some(c=>c[1]===x.title));
    h+=`<h2>${e} ${n}</h2><div class="card">`+xs.map(c=>{const o=ovStaple(c[1]);return`<div class="row" data-act="price" data-v="${esc(c[1])}"><div class="main"><div class="t">${esc(c[1])}</div><div class="s">${esc(c[2])}${o?' · معدّل':''}</div></div><span class="amt${o?' in':''}">${esc(fmt(unitPrice(c[1])))}</span></div>`}).join('')+extra.map(x=>`<div class="row" data-act="price" data-v="${esc(x.title)}"><div class="main"><div class="t">${esc(x.title)}</div><div class="s">${esc(x.unit||'')}</div></div><span class="amt">${+x.price?esc(fmt(x.price)):'<span style="color:var(--brand);font-weight:600">حدد</span>'}</span></div>`).join('')+`</div>`;
  }
  const other=S.staples.filter(x=>!x.cat&&!catItem(x.title));
  if(other.length)h+=`<h2>📦 غيرها</h2><div class="card">`+other.map(x=>`<div class="row" data-act="price" data-v="${esc(x.title)}"><div class="main"><div class="t">${esc(x.title)}</div></div><span class="amt">${+x.price?esc(fmt(x.price)):'—'}</span></div>`).join('')+`</div>`;
  return h;
}
function priceSheet(t){
  const c=catItem(t),st=S.staples.find(x=>x.title===t),o=st&&+st.price,auto=c&&c[1]===t?c[3][seasonIdx()]:0;sheetKind='price';sheetId=t;
  showSheet(`<h3>🏷 ${esc(t)}</h3>${fld('fPrice',`السعر${c&&c[1]===t?' / '+esc(c[2]):''} (دينار)`,o||auto||'','inputmode="numeric"')}
  ${auto?`<div class="note" style="text-align:start;margin:-6px 0 10px">التلقائي: الشتاء ${fmt(c[3][0])} · الربيع ${fmt(c[3][1])} · الصيف ${fmt(c[3][2])} · الخريف ${fmt(c[3][3])}</div>`:''}
  <div class="acts"><button class="btn">حفظ</button><button class="btn ghost" type="button" data-act="close">إغلاق</button></div>
  ${o&&auto?`<div style="text-align:center;margin-top:10px"><button type="button" class="linkbtn" data-act="pricereset">رجّع السعر التلقائي</button></div>`:''}
  ${st&&!auto?`<div style="text-align:center;margin-top:10px"><button type="button" class="x" style="width:auto;padding:0 16px" data-act="del" data-kind="staples" data-id="${esc(st.id)}">حذف الغرض</button></div>`:''}`,async()=>{
    const p=num(g('#fPrice'));closeSheet();if(!p)return;if(auto&&p===auto&&!o)return;
    if(st)await write(()=>db.collection('staples').doc(st.id).update({price:p,priceAt:Date.now()}));
    else await write(()=>db.collection('staples').add({title:t,cat:c?c[0]:'',unit:c?c[2]:'',price:p,priceAt:Date.now(),ts:Date.now()}));
  });
}
function shopDoneSheet(){
  const bought=pendingReq().filter(r=>r.done);if(!bought.length)return;
  const est=sum(bought,priceOf);sheetKind='shopdone';sheetId='d';
  showSheet(`<h3>اكتمل المسواق 🎉</h3><p class="note" style="text-align:start;margin:0 0 12px">${bought.length} غرض: ${esc(bought.slice(0,10).map(r=>r.title).join('، '))}${bought.length>10?'…':''}</p>
  ${fld('fAmt','شكد كلفت؟ (اختياري)','','inputmode="numeric"')}${est?`<div class="note" style="text-align:start;margin:-6px 0 10px">التقدير: ~${esc(fmt(est))}</div>`:''}
  <div class="acts"><button class="btn">اكتملت · للأرشيف</button><button class="btn ghost" type="button" data-act="close">إلغاء</button></div>
  <div class="note">اللي ما انشترى يبقى بالانتظار.</div>`,async()=>{
    const a=num(g('#fAmt'));closeSheet();let txId=null;
    if(a){const ref=await db.collection('tx').add({type:'expense',amount:a,cat:'أكل وبقالة',date:ymd(new Date()),note:`مسواق · ${bought.length} غرض`,req:'week',items:bought.map(r=>r.title),ts:Date.now(),by:S.uid||''});txId=ref.id}
    const log=await db.collection('shoplog').add({date:ymd(new Date()),items:bought.map(r=>({title:r.title,qty:r.qty||'',price:priceOf(r)||'',cat:catOf(r)})),cost:a||'',tx:txId,ts:Date.now(),by:S.uid||''});
    for(const r of bought)await write(()=>db.collection('req').doc(r.id).update({archived:true,log:log.id}));
    tell(`اكتمل المسواق${a?' · '+fmt(a):''} — ${me()}`);
  });
}
function scrArchive(){
  const L=S.shoplog.slice().sort((a,b)=>(b.ts||0)-(a.ts||0));
  if(!L.length)return`<div class="allgood">ماكو مسواق سابق بعد. كل ما تضغط "اكتملت" ينحفظ هنا.</div>`;
  return`<div class="card">${L.map(x=>`<div class="row"><div class="main" data-act="logview" data-id="${esc(x.id)}"><div class="t">${esc(dlabel(x.date))} · ${(x.items||[]).length} غرض</div><div class="s">${esc((x.items||[]).slice(0,6).map(i=>i.title||i).join('، '))}${(x.items||[]).length>6?'…':''}</div></div><span class="amt">${+x.cost?esc(fmt(x.cost)):''}</span></div>`).join('')}</div>`;
}
function logSheet(id){
  const x=S.shoplog.find(y=>y.id===id);if(!x)return;sheetKind='log';sheetId=id;
  showSheet(`<h3>مسواق ${esc(dlabel(x.date))}</h3>${+x.cost?`<div class="note" style="text-align:start;margin:0 0 10px">الكلفة: ${esc(fmt(x.cost))}</div>`:''}<div class="card">${(x.items||[]).map(i=>`<div class="row"><div class="main"><div class="t">${esc(i.title||i)}</div>${i.qty?`<div class="s">${esc(i.qty)}</div>`:''}</div>${+i.price?`<span class="amt">${esc(fmt(i.price))}</span>`:''}</div>`).join('')}</div>
  <div class="acts" style="margin-top:14px"><button class="btn" type="button" data-act="logrepeat" data-id="${esc(id)}">رجّعها للمسواق</button><button class="btn ghost" type="button" data-act="close">إغلاق</button></div>`);
}
/* ----- الزوج والزوجة والأطفال ----- */
function addShopBox(){return`<form class="addshop" id="shopForm" autocomplete="off"><input id="shopIn" aria-label="أضف للمسواق"><button>+ للمسواق</button></form>`}
function secBlock(sec,title){const cfg=SEC[sec];return`<h2>${esc(title||cfg.name)} <button class="linkbtn" data-act="new" data-kind="${sec}">+ أضف</button></h2>`+vItems(sec)}
function scrHusb(){
  const c=S.car,ca=carAlerts(),next=+c.lastOilKm&&+c.oilEvery?+c.lastOilKm+ +c.oilEvery:0;
  let h=addShopBox();
  h+=secBlock('h-home');
  h+=secBlock('h-repairs','إصلاحات المنزل');
  h+=`<h2>احتياجات السيارة <button class="linkbtn" data-act="new" data-kind="h-car">+ أضف</button></h2><div class="card"><div class="row"><div class="main" data-act="carprofile"><div class="t">${esc(c.model||'بيانات السيارة')}${c.year?' '+esc(c.year):''}</div><div class="s">${c.mileage?'العدّاد '+esc(kmf(c.mileage)):'اضغط وأضف العدّاد وموعد الزيت والتأمين'}${next?' · الزيت عند '+esc(kmf(next)):''}</div></div><span class="go" style="color:var(--mute)">‹</span></div>${ca.map(a=>`<div class="row"><div class="main"><div class="t">${esc(a.t)}</div><div class="s">${esc(a.s)}</div></div><span class="chip ${a.late?'late':'gold'}">${a.late?'متأخر':'قريب'}</span></div>`).join('')}</div>`;
  const cv=vItems('h-car');if(cv)h+=`<div style="margin-top:10px">${cv}</div>`;
  return h;
}
const DOW=['الأحد','الاثنين','الثلاثاء','الأربعاء','الخميس','الجمعة','السبت'];
const STARTER=[['غسل الصحون','day'],['ترتيب الغرف','day'],['تنظيف المطبخ','day'],['تنظيف الحمام','days',[4]],['تغيير الشراشف','days',[5]],['تنظيف الثلاجة','days',[4]],['مسح الأرضيات','days',[1,4]]];
function scrWife(){
  const rt=routineToday(),left=rt.filter(r=>!r.isDone).length;
  let h=addShopBox();
  h+=`<h2>روتين اليوم <small class="prog">${DOW[today().getDay()]}${rt.length?` · باقي ${left} من ${rt.length}`:''}</small></h2>`;
  if(rt.length)h+=`<div class="card">${rt.sort((a,b)=>a.isDone-b.isDone||(a.rtime||'99').localeCompare(b.rtime||'99')).map(r=>`<div class="row${r.isDone?' done':''}"><button class="check${r.isDone?' on':''}" data-act="rtoggle" data-id="${esc(r.id)}" aria-label="تم">${r.isDone?'✓':''}</button><div class="main" data-act="edit" data-kind="routine" data-id="${esc(r.id)}"><div class="t">${esc(r.title)}</div><div class="s">${esc(rLabel(r))}</div></div></div>`).join('')}</div>`;
  else if(!S.routine.length)h+=`<div class="card"><div class="empty" style="padding:16px"><b>نظّمي شغل البيت</b>روتين يومي وأسبوعي يتصفّر وحده، وتأشّرين عليه.<br><button class="linkbtn" data-act="starter">+ أضيفي روتين جاهز</button></div></div>`;
  else h+=`<div class="allgood">ماكو شغل مخصص لهذا اليوم ✓</div>`;
  h+=`<div style="display:flex;gap:16px;margin-top:8px"><button class="linkbtn" data-act="new" data-kind="routine">+ شغلة للروتين</button>${S.routine.length?`<button class="linkbtn" data-act="rall">كل الروتين (${S.routine.length})</button>`:''}</div>`;
  h+=secBlock('w-laundry');
  h+=secBlock('w-home');
  h+=secBlock('w-clothes');
  return h;
}
function routineAllSheet(){
  sheetKind='rall';sheetId='r';
  const xs=S.routine.slice().sort((a,b)=>(rMode(a)>rMode(b)?1:-1)||(a.ts||0)-(b.ts||0));
  showSheet(`<h3>كل الروتين</h3><div class="card">${xs.map(r=>`<div class="row"><div class="main" data-act="edit" data-kind="routine" data-id="${esc(r.id)}"><div class="t">${esc(r.title)}</div><div class="s">${esc(rLabel(r))}</div></div><button class="x" data-act="del" data-kind="routine" data-id="${esc(r.id)}">حذف</button></div>`).join('')}</div><div class="acts" style="margin-top:14px"><button class="btn ghost" type="button" data-act="close">إغلاق</button></div>`);
}
function scrKids(){
  let h=addShopBox();
  const ks=S.kids.slice().sort((a,b)=>(a.ts||0)-(b.ts||0));
  if(!ks.length)return h+`<div class="card"><div class="empty" style="padding:16px"><b>أضيفوا أطفالكم</b>لكل طفل قسم للملاحظات والتذكيرات: مواعيد، مدرسة، أشياء يحتاجها.<br><button class="linkbtn" data-act="newkid">+ طفل</button></div></div>`;
  for(const k of ks){
    h+=`<h2><button class="kidn" data-act="editkid" data-id="${esc(k.id)}">🧒 ${esc(k.name)}</button> <button class="linkbtn" data-act="new" data-kind="kid" data-kid="${esc(k.id)}">+ ملاحظة</button></h2>`;
    h+=vItems('kid',i=>i.kid===k.id)||`<div class="day" style="margin:0 4px">ماكو ملاحظات.</div>`;
  }
  h+=`<div style="margin-top:16px"><button class="linkbtn" data-act="newkid">+ طفل</button></div>`;
  return h;
}
function kidSheet(id){
  const k=id?S.kids.find(x=>x.id===id)||{}:{};sheetKind='kidp';sheetId=id||null;
  showSheet(`<h3>${id?'تعديل':'طفل جديد'}</h3>${fld('fName','الاسم',k.name)}
  <div class="acts"><button class="btn">حفظ</button><button class="btn ghost" type="button" data-act="close">إغلاق</button></div>
  ${id?`<div style="text-align:center;margin-top:10px"><button type="button" class="x" style="width:auto;padding:0 16px" data-act="sdel">حذف</button></div>`:''}`,async()=>{
    const n=g('#fName');if(!n)return mark('#fName');closeSheet();
    await write(()=>id?db.collection('kids').doc(id).update({name:n}):db.collection('kids').add({name:n,ts:Date.now()}));
  });
}
/* ----- الرزنامة ----- */
function dayEvents(ds){
  const d=pd(ds),k=ds.slice(0,7),out=[];
  for(const o of S.ob)for(const x of occ(o,k))if(ymd(x.d)===ds)out.push({t:`💳 ${o.name}`,s:fmt(o.amount)+(isPaid(o,x.k)?' · مدفوع ✓':''),dot:1,act:'data-act="scr" data-v="fixed"'});
  for(const i of S.items)if(i.remind&&i.remind.slice(0,10)===ds)out.push({t:`⏰ ${i.title}`,s:t12(i.remind.slice(11))+(i.done?' · تم ✓':'')+(SEC[i.sec]?' · '+(i.sec==='kid'?((S.kids.find(x=>x.id===i.kid)||{}).name||'الأطفال'):SEC[i.sec].name):''),dot:1,act:`data-act="edit" data-kind="${i.sec}" data-id="${esc(i.id)}"`});
  for(const[f,n]of[['insurance','تجديد تأمين السيارة'],['inspection','السنوية والتسجيل']])if(S.car[f]===ds)out.push({t:'🚗 '+n,s:'',dot:1,act:'data-act="scr" data-v="husb"'});
  const dow=d.getDay();
  for(const r of S.routine){const m=rMode(r);if(m==='day'||(m==='days'&&rDays(r).includes(dow)))out.push({t:'🧹 '+r.title,s:rLabel(r),dot:0,act:`data-act="edit" data-kind="routine" data-id="${esc(r.id)}"`})}
  return out;
}
function scrCal(){
  const tk=ymd(new Date());if(!S.calM)S.calM=tk.slice(0,7);if(!S.calD)S.calD=tk;
  const first=pd(S.calM+'-01'),dim=new Date(first.getFullYear(),first.getMonth()+1,0).getDate(),lead=(first.getDay()+1)%7;
  let h=`<div class="calh"><button class="gear dark" data-act="calm" data-v="-1" aria-label="الشهر السابق">›</button><b>${esc(monthLabel(S.calM))}</b><button class="gear dark" data-act="calm" data-v="1" aria-label="الشهر الجاي">‹</button></div>`;
  h+=`<div class="calg">${WEEK.map(i=>`<span class="dn">${DOWS[i]}</span>`).join('')}${'<span></span>'.repeat(lead)}`;
  for(let i=1;i<=dim;i++){const ds=S.calM+'-'+pad(i),dot=dayEvents(ds).some(e=>e.dot);h+=`<button class="cd${ds===tk?' tod':''}${ds===S.calD?' sel':''}" data-act="cald" data-v="${ds}">${i}${dot?'<i></i>':''}</button>`}
  h+=`</div>`;
  const ev=dayEvents(S.calD);
  h+=`<h2>${esc(DOW[pd(S.calD).getDay()]+' '+dlabel(S.calD))}</h2>`;
  h+=ev.length?`<div class="card">${ev.map(e=>`<div class="row"><div class="main" ${e.act}><div class="t">${esc(e.t)}</div>${e.s?`<div class="s">${esc(e.s)}</div>`:''}</div></div>`).join('')}</div>`:`<div class="allgood">ماكو شي بهذا اليوم ✓</div>`;
  return h;
}
/* ----- الشاشة الحالية ----- */
function screenView(){
  const s=S.screen;
  if(s==='budget')return scrBudget();
  if(s==='shop')return scrShop();
  if(s==='husb')return scrHusb();
  if(s==='wife')return scrWife();
  if(s==='kids')return scrKids();
  if(s==='archive')return scrArchive();
  if(s==='plan')return scrPlan();
  if(s==='prices'||s==='staples')return scrPrices();
  if(s==='cal')return scrCal();
  if(s==='spend')return vMoney();
  if(s==='fixed')return vOb()+`<button class="linkrow" data-act="new" data-kind="ob"><span>+ مصروف ثابت (شهري أو سنوي)</span><span class="go">‹</span></button>`;
  return scrHome();
}
function go(scr){S.screen=scr;render();scrollTo(0,0)}
function goBack(){if(sheetKind){closeSheet();return true}if(S.screen==='home')return false;go(SCR_BACK[S.screen]||'home');return true}

/* ---------- تطبيق الأندرويد: إشعارات على الجهاز ---------- */
const CAP=window.Capacitor,NATIVE=!!(CAP&&CAP.isNativePlatform&&CAP.isNativePlatform());
const PL=n=>NATIVE&&CAP.Plugins?CAP.Plugins[n]:null;
const LN=PL('LocalNotifications'),BR=PL('BackgroundRunner'),CApp=PL('App');
let lnSig='',lnTimer=null;
// كل تذكير بموعد الساعة ٩ الصبح: قبل يوم، يوم الاستحقاق، والسنوي قبل أسبوع
function plannedReminders(){
  const out={},now=Date.now(),t=today(),horizon=new Date(t.getFullYear(),t.getMonth(),t.getDate()+60);
  const add=(d,offset,text)=>{const at=new Date(d.getFullYear(),d.getMonth(),d.getDate()-offset,9,0,0);if(+at<=now+60000||at>horizon)return;const k=+at;(out[k]=out[k]||[]).push(text)};
  const when=o=>o===0?'اليوم':o===1?'باچر':'بعد أسبوع';
  for(const o of S.ob){
    const occs=[];
    if(o.kind==='once'){if(o.date&&!isPaid(o,'once'))occs.push(pd(o.date))}
    else if(o.kind==='yearly'){for(const y of[t.getFullYear(),t.getFullYear()+1]){const k=y+'-'+pad(+o.month||1);if(!isPaid(o,k))occs.push(dueIn(k,+o.day||1))}}
    else{for(let i=0;i<3;i++){const k=shiftMonth(ymOf(t),i);for(const x of occ(o,k))if(!isPaid(o,x.k))occs.push(x.d)}}
    for(const d of occs){for(const off of(o.kind==='yearly'?[7,1,0]:[1,0]))add(d,off,`${o.name} · ${fmt(o.amount)} — ${when(off)}`)}
  }
  for(const[f,n]of[['insurance','تجديد تأمين السيارة'],['inspection','السنوية والتسجيل']])if(S.car[f]){const d=pd(S.car[f]);for(const off of[7,1,0])add(d,off,`${n} — ${when(off)}`)}
  const push=(at,text)=>{if(+at>now+60000&&at<=horizon)(out[+at]=out[+at]||[]).push(text)};
  const role=myRole(),forMe=aud=>!role||!aud||aud===role;
  // تذكيرات بوقت محدد (الزوج: أقسامه، الزوجة: أقسامها، الأطفال: للثنين)
  for(const i of S.items)if(i.remind&&!i.done&&forMe(i.sec.startsWith('h-')?'husband':i.sec.startsWith('w-')?'wife':'')){const[d,tm]=i.remind.split('T');if(!tm)continue;const[hh,mm]=tm.split(':').map(Number);const at=pd(d);at.setHours(hh,mm,0,0);const kn=i.sec==='kid'?(S.kids.find(x=>x.id===i.kid)||{}).name:'';push(at,`⏰ ${i.title}${kn?' · '+kn:''}`)}
  // الروتين بوقته
  if(forMe('wife'))for(const r of S.routine)if(r.rtime){const[hh,mm]=r.rtime.split(':').map(Number),m=rMode(r),dd=rDays(r);for(let k=0;k<7;k++){const at=new Date(t.getFullYear(),t.getMonth(),t.getDate()+k,hh,mm,0);if(m==='days'&&!dd.includes(at.getDay()))continue;if(k===0&&rDone(r))continue;if(m==='week'&&rDone(r))continue;push(at,`🧹 ${r.title}`)}}
  // تذكير يومي الساعة ٥ العصر ما دام أكو مسواق بالانتظار (للزوج بس)
  const open=pendingReq().filter(r=>!r.done);
  if(open.length&&role!=='wife'){const names=open.slice(0,5).map(r=>r.title).join('، ')+(open.length>5?'…':'');for(let i=0;i<7;i++){const at=new Date(t.getFullYear(),t.getMonth(),t.getDate()+i,17,0,0);if(+at>now+60000){(out[+at]=out[+at]||[]).push(`🛒 أكو ${open.length} ${open.length===1?'غرض':'أغراض'} بالمسواق بالانتظار: ${names}`)}}}
  return Object.entries(out).sort((a,b)=>a[0]-b[0]).slice(0,60);
}
function nativeReschedule(){if(!LN||!S.loaded)return;clearTimeout(lnTimer);lnTimer=setTimeout(doReschedule,2500)}
async function doReschedule(){
  try{
    const perm=await LN.checkPermissions();if(perm.display!=='granted')return;
    const plan=plannedReminders(),extra=extraNotifs(),sig=JSON.stringify([plan,extra]);if(sig===lnSig)return;lnSig=sig;
    const pend=await LN.getPending();const mine=(pend.notifications||[]).filter(n=>(n.id>=100000&&n.id<200000)||(n.id>=210000&&n.id<220000)||(n.id>=230000&&n.id<240000));
    if(mine.length)await LN.cancel({notifications:mine.map(n=>({id:n.id}))});
    const list=plan.map(([at,lines],i)=>({id:100000+i,title:lines.length>1?`بيتنا · ${lines.length} تذكيرات`:'بيتنا · تذكير',body:lines.length>1?lines.join(' | '):lines[0],largeBody:lines.join('\n'),smallIcon:'ic_stat_notify',schedule:{at:new Date(+at),allowWhileIdle:true}})).concat(extra);
    if(list.length)await LN.schedule({notifications:list});
  }catch(e){console.warn('reschedule',e)}
}
// إشعار "صرفت شي اليوم؟" الساعة ٩ بالليل، وتنبيه الميزانية، وخلاصة الشهر
function extraNotifs(){
  const out=[],now=Date.now(),t=today(),tk=ymd(t);
  const logged=myToday()>0||LS.get('nospend')===tk;
  for(let k=0;k<7;k++){const at=new Date(t.getFullYear(),t.getMonth(),t.getDate()+k,21,0,0);if(+at<=now+60000||(k===0&&logged))continue;out.push({id:210000+k,title:'بيتنا',body:'💸 صرفت شي اليوم؟ اكتب المبلغ هنا',actionTypeId:'SPEND',extra:{kind:'spend',day:ymd(at)},smallIcon:'ic_stat_notify',schedule:{at,allowWhileIdle:true}})}
  const al=budgetAlert(),ak=ymOf(t)+':'+(al?al.lvl:0),prev=LS.get('balert')||'';
  if(al&&(prev.slice(0,7)!==ymOf(t)||+prev.slice(8)<al.lvl)){LS.set('balert',ak);out.push({id:220000+al.lvl,title:'بيتنا · الميزانية',body:al.text+' — '+(al.tips[0]||''),largeBody:[al.text,...al.tips.map(x=>'• '+x)].join('\n'),extra:{kind:'budget'},smallIcon:'ic_stat_notify',schedule:{at:new Date(now+5000),allowWhileIdle:true}})}
  const nm=new Date(t.getFullYear(),t.getMonth()+1,1,10,0,0);out.push({id:230000,title:'بيتنا',body:`📊 خلاصة ${monthLabel(ymOf(t))} جاهزة، افتح التطبيق وشوفها`,extra:{kind:'budget'},smallIcon:'ic_stat_notify',schedule:{at:nm,allowWhileIdle:true}});
  return out;
}
const minimize=()=>{try{CApp&&CApp.minimizeApp&&CApp.minimizeApp()}catch(e){}};
async function onNotifAction(a){
  const ex=(a.notification&&a.notification.extra)||{};
  if(ex.kind==='spend'){
    if(a.actionId==='none'){if(ex.day===ymd(new Date()))LS.set('nospend',ex.day);lnSig='';nativeReschedule();minimize();return}
    if(a.actionId==='amt'){const v=num(a.inputValue);if(v){await saveDaily(v,'أخرى','');lnSig='';minimize();return}}
    go('home');spendSheet();return}
  if(ex.kind==='budget'){go('budget');return}
}
async function nativeConfigRunner(){
  if(!BR)return;const h=Store.meta.household;if(!h||!h.cal_token||!S.uid)return;
  try{await BR.dispatchEvent({label:'com.bayitana.check',event:'config',details:{url:window.BAYITANA_CONFIG.supabaseUrl,token:h.cal_token,uid:S.uid}})}catch(e){console.warn('runner',e)}
}
async function nativeInit(){
  if(!NATIVE)return;
  try{const p=await LN.checkPermissions();if(p.display==='prompt'||p.display==='prompt-with-rationale')await LN.requestPermissions()}catch(e){}
  try{await LN.registerActionTypes({types:[{id:'SPEND',actions:[{id:'amt',title:'سجّل المبلغ',input:true,inputButtonTitle:'حفظ',inputPlaceholder:'المبلغ بالدينار'},{id:'none',title:'ما صرفت'}]}]});LN.addListener('localNotificationActionPerformed',onNotifAction)}catch(e){console.warn('actions',e)}
  nativeReschedule();setTimeout(nativeConfigRunner,4000);
  if(CApp)CApp.addListener('backButton',()=>{if(!goBack())CApp.exitApp()});
  if(CApp)CApp.addListener('appStateChange',st=>{if(st.isActive){Store.syncNow();nativeReschedule()}});
  checkUpdate();
  if(CApp)CApp.addListener('appStateChange',st=>{if(st.isActive)checkUpdate()});
}
// فحص نسخة جديدة من التطبيق: شريط ثابت فوق الرئيسية، وسطر بالإعدادات
let newApp=null;
async function checkUpdate(){
  try{const j=await fetch('https://mohamedkhairi1991-jpg.github.io/Bayitana/version.json?x='+Date.now(),{cache:'no-store'}).then(r=>r.json());
    newApp=+j.v>+window.BAYITANA_VERSION?j:null;
    $('#updBanner').innerHTML=newApp?`<a class="banner" href="${esc(newApp.apk)}" target="_blank" style="display:block;background:var(--tealbg);color:var(--teal);text-decoration:none;font-weight:600">⬇︎ أكو نسخة جديدة من التطبيق، اضغط هنا حتى تنزلها وتثبّتها</a>`:'';
  }catch(e){}
}
async function nativeTest(){
  try{let p=await LN.checkPermissions();if(p.display!=='granted')p=await LN.requestPermissions();if(p.display!=='granted')return'denied';
    await LN.schedule({notifications:[{id:199999,title:'بيتنا',body:'الإشعارات تشتغل ✓',smallIcon:'ic_stat_notify',schedule:{at:new Date(Date.now()+3000),allowWhileIdle:true}}]});lnSig='';nativeReschedule();return'ok'}catch(e){return String(e.message||e)}
}

/* ---------- التشغيل ---------- */
let started=false;
function startApp(){
  gate.hidden=true;gate.innerHTML='';$('#app').hidden=false;
  if(started){render();return}started=true;
  db=Store.db;user=Store.user;S.uid=Store.meta.uid;
  Store.onStatus(paintSync);
  const cols=['ob','tx','tasks','shop','req','staples','plan','routine','shoplog','items','profiles','kids','nudge'];
  for(const k of cols)db.collection(k).onSnapshot(s=>{S[k]=s.docs.map(d=>({...d.data(),id:d.id}));S.loaded=1;render();if(k==='shop'&&S.shop.length)migrateShop();if(k==='req')autoReset()});
  setInterval(autoReset,60*60*1000);document.addEventListener('visibilitychange',()=>{if(document.visibilityState==='visible')autoReset()});
  db.doc('settings/main').onSnapshot(s=>{S.settings=s.exists?{...s.data()}:{};render()});
  db.doc('settings/car').onSnapshot(s=>{S.car=s.exists?{...s.data()}:{};render()});
  render();nativeInit();
}
function route(r){if(r==='ready')startApp();else if(r==='household')showHousehold();else showAuth()}
Store.init().then(route).catch(e=>{console.error(e);showAuth('تعذّر تشغيل التطبيق: '+(e.message||e))});
})();
