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
const EXP=['أكل وبقالة','مولدة','كهرباء وماء','إيجار','السيارة','وقود ومواصلات','صحة','مدارس وتعليم','ملابس','أحذية','كماليات','تصليحات البيت','مطاعم','اتصالات وإنترنت','أقساط','هدايا ومناسبات','ترفيه وطلعات','أخرى'];
const INC=['راتب','عيادة','عمل إضافي','أخرى'];
const CARTYPES=['وقود','تبديل زيت','تصليح','قطع غيار','إطارات','تأمين','السنوية والتسجيل','غسيل','أخرى'];
const STAGES=['للغسيل','للنشر','للكوي','جاهز'];
const SEC={
 'w-home':{tab:'wife',name:'احتياجات البيت',ph:'مثلاً: تنظيف الثلاجة كل جمعة',check:true,emptyT:'روتين البيت وملاحظاته',empty:'التنظيف الأسبوعي، المؤونة، ترتيب الخزانات، ما ينقص المطبخ… كل ما يخص تدبير البيت.'},
 'w-laundry':{tab:'wife',name:'الغسيل',ph:'مثلاً: غسلة الملابس البيضاء',stages:true,emptyT:'لا غسيل معلّق',empty:'أضيفي كل غسلة، ثم انقليها من "للغسيل" إلى "للنشر" ثم "للكوي" ثم "جاهز" بضغطة.'},
 'w-clothes':{tab:'wife',name:'الملابس',ph:'مثلاً: قاط شتوي للولد',check:true,buy:'ملابس',emptyT:'لا ملابس مطلوبة',empty:'سجّلي ما يحتاجه كل فرد مع المقاس والسعر التقريبي. عند التأشير "تم الشراء" يُسجَّل المبلغ في المصاريف.'},
 'h-repairs':{tab:'husb',name:'تصليحات البيت',ph:'مثلاً: تسريب حنفية المطبخ',check:true,buy:'تصليحات البيت',emptyT:'لا تصليحات معلّقة',empty:'سجّل ما يحتاج تصليحاً والتكلفة. عند التأشير "تم" تُسجَّل التكلفة في المصاريف.'},
 'need':{tab:'needs',name:'احتياجات المنزل الكمالية',check:true,buy:'كماليات البيت',emptyT:'',empty:''},
 'h-home':{tab:'husb',name:'حاجيات البيت',check:true,emptyT:'',empty:''},
 'h-car':{tab:'husb',name:'احتياجات السيارة',check:true,buy:'السيارة',emptyT:'',empty:''},
 'kid':{tab:'kids',name:'ملاحظة',check:true,emptyT:'',empty:''},
 'h-notes':{tab:'husb',name:'ملاحظات البيت',ph:'مثلاً: رقم فني التبريد',note:true,emptyT:'لا ملاحظات بعد',empty:'أرقام الفنيين، مقاسات الفلاتر، مواعيد الصيانة، أماكن العدادات… أي شيء تحتاج تتذكره.'}
};
const SUBS={house:[['req','الطلبات'],['tasks','المهام'],['wife','الزوجة'],['husb','الزوج']]};
const HIDDEN_SUBS={staples:'req'};
const today=()=>{const d=new Date();d.setHours(0,0,0,0);return d};
const S={ob:[],tx:[],tasks:[],shop:[],req:[],staples:[],plan:[],routine:[],shoplog:[],kids:[],nudge:[],notif:[],note:[],cycles:[],savings:[],undo:[],bOpen:null,calM:null,calD:null,screen:'home',bView:'month',items:[],profiles:[],reqList:'week',settings:{},car:{},tab:'home',sub:{house:'req'},expP:'month',month:ymOf(new Date()),loaded:0,canWrite:true,uid:null,names:{},asked:new Set()};
let db=null,user=null;
const dlabel=s=>{const d=pd(s);return d.getDate()+' '+MONTHS[d.getMonth()]};
// التاريخ كامل: الخميس 31 كانون الأول (والسنة إذا التاريخ بعيد)
const dfull=s=>{const d=pd(s);return`${DOW[d.getDay()]} ${dlabel(s)}${Math.abs(Date.now()-d)>180*864e5?' '+d.getFullYear():''}`};
const monthLabel=k=>{const d=pd(k+'-01');return MONTHS[d.getMonth()]+' '+d.getFullYear()};
const shiftMonth=(k,n)=>{const d=pd(k+'-01');d.setMonth(d.getMonth()+n);return ymOf(d)};
const dueIn=(k,day)=>{const d=pd(k+'-01');const last=new Date(d.getFullYear(),d.getMonth()+1,0).getDate();d.setDate(Math.min(day,last));return d};
const isPaid=(o,k)=>!!(o.paid&&o.paid[k]);
const daysTo=d=>Math.round((d-today())/864e5);
const rel=n=>n===0?'اليوم':n===1?'غداً':n===-1?'متأخر يوم':n<0?`متأخر ${-n} يوم`:n===2?'بعد يومين':`بعد ${n} يوم`;
const who=id=>id?(id===S.uid?'أنت':(S.names[id]||'')):'';
const cur=()=>S.tab in SUBS?S.sub[S.tab]:S.tab;
const roleTitle=()=>({husband:'رب الأسرة',wife:'ربة الأسرة'})[myRole()]||'';
const myRole=()=>(S.profiles.find(p=>p.id===S.uid)||{}).role||'';
const isVar=t=>t.type!=='income'&&!t.ob;   // مصروف متغير
const isFix=t=>t.type!=='income'&&!!t.ob;  // مصروف ثابت مدفوع
const me=()=>(window.Store&&Store.meta.myName)||'';
const tell=t=>{try{Store.notifyPartner(t)}catch(e){}saveNotif(t)};
/* ----- الإشعارات المحفوظة: كل إشعار ينحفظ ويتزامن، حتى لو ما وصل للموبايل أو انمسح ----- */
const NDAYS=60;
function saveNotif(t){if(!t||!db||!S.uid)return;write(async()=>{await db.collection('notif').add({text:String(t).slice(0,160),ts:Date.now(),by:S.uid});for(const x of S.notif.filter(x=>Date.now()-(x.ts||0)>NDAYS*864e5).slice(0,10))await db.collection('notif').doc(x.id).delete()})}
// اللي وصلني من الطرف الثاني، وتنبيه حد الأسبوع للاثنين. nudge: قوائم انبعثت من نسخة قديمة
function myNotifs(){
  const mine=S.notif.filter(x=>x.by!==S.uid||/^⚠️/u.test(x.text||'')),old=S.nudge.filter(x=>x.by!==S.uid&&!S.notif.some(y=>y.text===x.text&&Math.abs((y.ts||0)-(x.ts||0))<6e4));
  // القوائم اللي كمّلها الطرف الثاني قبل ما يصير حفظ للإشعارات
  for(const l of S.shoplog)if(l.by&&l.by!==S.uid&&Date.now()-(l.ts||0)<NDAYS*864e5&&!S.notif.some(y=>/^🛍️/u.test(y.text||'')&&Math.abs((y.ts||0)-(l.ts||0))<12e4)){const t=(l.items||[]).map(i=>i.title||i);old.push({id:l.id,ts:l.ts,by:l.by,text:`🛍️ ${l.who||who(l.by)||'البيت'} كمّل المسواق: ${t.slice(0,3).join('، ')}${t.length>3?` و${t.length-3} غيرها`:''}`})}
  // نفس القائمة تنبعث أكثر من مرة باليوم (كل ما انضاف غرض): يبقى آخر إشعار بس، وبدون السعر
  const day=new Set();
  return[...mine,...old].filter(x=>x.text).sort((a,b)=>(b.ts||0)-(a.ts||0)).filter(x=>{if(!/^(🛒|👋)/u.test(x.text))return true;const d=ymd(new Date(x.ts));return!day.has(d)&&!!day.add(d)}).map(x=>({...x,text:x.text.replace(/، ~[\d,]+ د\.ع$/,'')}));
}
const nSeen=()=>+LS.get('nseen')||0;
const newNotifs=()=>myNotifs().filter(x=>(x.ts||0)>nSeen()&&Date.now()-x.ts<3*864e5);
function scrNotif(){
  const xs=myNotifs(),by={};for(const x of xs)(by[ymd(new Date(x.ts))]=by[ymd(new Date(x.ts))]||[]).push(x);
  const from=S.nFrom===undefined?(S.nFrom=nSeen()):S.nFrom;if(xs.length&&xs[0].ts>nSeen())LS.set('nseen',String(xs[0].ts));
  if(!xs.length)return'<div class="allgood">ماكو إشعارات بعد</div>';
  const to=t=>/^(🛒|👋)/u.test(t)?'shop':/^🛍️/u.test(t)?'bought':/^⚠️|^دُفع/u.test(t)?'budget':'';
  const tm=ts=>{const d=new Date(ts),h=d.getHours();return`${h%12||12}:${String(d.getMinutes()).padStart(2,'0')} ${h<12?'ص':'م'}`};
  return Object.entries(by).map(([d,a])=>`<div class="day">${esc(dfull(d))}</div><div class="card">${a.map(x=>{const v=to(x.text);return`<button type="button" class="nrow${x.ts>from?' new':''}" ${v?`data-act="nopen" data-v="${v}"`:'disabled'}><span class="tx">${esc(x.text)}</span><small>${tm(x.ts)}</small></button>`}).join('')}</div>`).join('');
}

/* سقف المواد الغذائية: مصروف شهري ما يندفع مرة وحدة، المسواق ينقص منه (env يتحدد من شاشة التعديل، وإذا ما تحدد نعرفه من الاسم) */
const isEnv=o=>o.kind!=='yearly'&&o.kind!=='once'&&(o.env===undefined?/غذائي|مسواق|بقالة/.test(o.name||''):!!o.env);
const envOb=()=>S.ob.find(isEnv)||null;
const foodTx=k=>{const e=envOb();return txOf(k).filter(t=>t.type!=='income'&&(t.ob?!!e&&t.ob===e.id:isShopTx(t)))};
function food(k=curCyc()){const e=envOb();if(!e)return null;const cap=+e.amount||0,used=sum(foodTx(k),t=>t.amount);return{e,cap,used,left:cap-used}}
const foodLine=f=>f.left>=0?`باقي ${fmt(f.left)}`:`زاد ${fmt(-f.left)}`;
const occ=(o,k)=>{
  if(isEnv(o))return[]; // السقف ما بيه موعد دفع ولا تذكير
  if(o.kind==='once')return o.date&&o.date.slice(0,7)===k?[{d:pd(o.date),k:'once'}]:[];
  if(o.kind==='yearly')return +o.month===pd(k+'-01').getMonth()+1?[{d:dueIn(k,+o.day||1),k}]:[];
  if(o.start&&k<o.start.slice(0,7))return[];
  return[{d:dueIn(k,+o.day||1),k}];
};
const obWhen=o=>o.kind==='once'?'مرة واحدة · '+dlabel(o.date):o.kind==='yearly'?'سنوي · '+(+o.day||1)+' '+MONTHS[(+o.month||1)-1]:'كل شهر · يوم '+(+o.day||1);

/* ---------- العرض ---------- */
const txOf=k=>{const a=cycStart(k),b=cycEnd(k);return S.tx.filter(t=>(t.date||'')>=a&&(t.date||'')<=b)}; // k شهر مالي
function header(){}
function catBars(tx){
  const m={};for(const t of tx)if(t.type!=='income')m[t.cat||'أخرى']=(m[t.cat||'أخرى']||0)+(+t.amount||0);
  const a=Object.entries(m).sort((x,y)=>y[1]-x[1]);if(!a.length)return'';
  const max=a[0][1];
  return`<h2>وين راحت الفلوس</h2><div class="card bars">${a.map(([c,v])=>`<div class="bar"><div class="lab"><span>${esc(c)}</span><b>${esc(fmt(v))}</b></div><div class="tr"><i style="width:${v/max*100}%"></i></div></div>`).join('')}</div>`;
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
const qAmt=q=>{const n=num(q);return n>=500?n:0};
const priceOf=r=>qAmt(r.qty)||(+r.price||unitPrice(r.title))*qtyMul(r.qty);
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
  <div class="acts"><button class="btn">سجّل وصفّر القائمة</button></div>
  <div class="note">ينسجل كمصروف متغير، والأشياء اللي ما انشترت تبقى بالقائمة.</div>`,async()=>{
    const a=num(g('#fAmt'));if(!a)return mark('#fAmt');const cat=g('#fCat');closeSheet();
    let ref=null;
    if(!await write(async()=>{ref=await db.collection('tx').add({type:'expense',amount:a,cat,date:ymd(new Date()),note:`${RL[l].full} · ${bought.length} غرض`,req:l,items:bought.map(r=>r.title),ts:Date.now(),by:S.uid||''})}))return;
    for(const r of bought)await write(()=>db.collection('req').doc(r.id).update({archived:true,tx:ref.id}));
    tell(`تم تسوّق ${RL[l].full} · ${fmt(a)} — ${me()}`);
  });
  setTimeout(()=>{const i=$('#fAmt'),f=$('#sForm');if(i&&f&&!f.contains(document.activeElement))i.focus()},80);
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
  const k=S.month,add=`<div class="row" style="min-height:48px"><button class="linkbtn" data-act="new" data-kind="ob">+ مصروف ثابت</button></div>`;
  const list=S.ob.filter(o=>o.kind!=='yearly').flatMap(o=>occC(o,k).map(x=>({o,x}))).sort((a,b)=>a.x.d-b.x.d);
  const yr=S.ob.filter(o=>o.kind==='yearly').map(o=>{const nk=nextYearKey(o);return{o,x:{k:nk,d:dueIn(nk,+o.day||1)}}}).sort((a,b)=>a.x.d-b.x.d);
  const row=({o,x})=>{const A=isMonthly(o)&&k===curCyc()?arrears(o):[];if(!A.length)return row1({o,x});const W=owed(o);return`<div class="row"><div class="main" data-act="edit" data-kind="ob" data-id="${esc(o.id)}"><div class="t">${esc(o.name)}</div><div class="s neg">${esc(fmt(o.amount*W.length))} · ${W.length>1?dbl(W.length)+'، ':''}ما اندفع ${esc(mNames(A))}</div></div><button class="chip late" data-act="paylate" data-id="${esc(o.id)}">ادفع</button></div>`};
  const row1=({o,x})=>`<div class="row"><div class="main" data-act="edit" data-kind="ob" data-id="${esc(o.id)}"><div class="t">${esc(o.name)}</div><div class="s">${esc(fmt(o.amount))} · ${esc(dlabel(ymd(x.d)))}</div></div>${obChip(o,x.k,x.d)}</div>`;
  const b=budgetCalc(k),fxT=sum(flexList(),n=>flexSum(n,k)),totRow=v=>v?`<div class="row totr"><div class="main">المجموع</div><span class="amt">${esc(fmt(v))}</span></div>`:'';
  const nl=k===curCyc()?S.ob.filter(o=>arrears(o).length).length:0;
  let h=`<h2>${esc(monthLabel(k))}</h2>${nl>1?'<button class="alert1" data-act="clearlate"><span>الشهر السابق اندفع كله؟</span><span class="linkbtn">شيل المتأخر</span></button>':''}<div class="card">${list.map(row).join('')}${add}${totRow(b.fixedM)}</div>`;
  h+=`<h2>المصاريف الجارية ${b.income&&k===curCyc()?`<small${b.remaining<0?' class="neg"':''}>${b.remaining>0?`باقي ${esc(short(b.remaining))}`:'عبرتوا الحد'}</small>`:''}</h2><div class="card">${flexList().map(n=>{const v=flexSum(n,k);return`<div class="row" data-act="flex" data-v="${esc(n)}"><div class="main"><div class="t">${esc(fnm(n))}</div></div>${v?`<span class="amt">${esc(fmt(v))}</span>`:'<span class="linkbtn">سجّل</span>'}</div>`}).join('')}<div class="row" style="min-height:48px"><button class="linkbtn" data-act="flexnew">+ خانة</button></div>${totRow(fxT)}</div>`;
  const fr=foodRow(k);if(fr)h+=`<h2>سقف المسواق</h2><div class="card">${fr}</div>`;
  if(yr.length)h+=`<h2>السنوية</h2><div class="card">${yr.map(row).join('')}</div>`;
  const later=S.ob.filter(o=>o.kind==='once'&&!isPaid(o,'once')&&!list.some(r=>r.o===o));
  if(later.length)h+=`<h2>بعدين</h2><div class="card">${later.map(o=>row({o,x:{k:'once',d:pd(o.date)}})).join('')}</div>`;
  return h;
}
const foodTrack=f=>`<i class="gz${f.left<0?' over':f.used>=f.cap*.85?' warn':''}" style="height:7px;margin-top:8px"><i style="width:${f.used?Math.max(2,Math.min(100,f.used/(f.cap||1)*100)).toFixed(1):0}%"></i></i>`;
const foodRow=k=>{const f=food(k);return f?`<div class="row" data-act="food"><div class="main"><div style="display:flex;justify-content:space-between;gap:10px"><span class="t">${esc(f.e.name)}</span><span class="amt${f.left<0?' neg':''}">${esc(foodLine(f))}</span></div>${foodTrack(f)}<div class="s" style="margin-top:4px">صرفت ${esc(comma(f.used))} من ${esc(comma(f.cap))}</div></div></div>`:''};
function foodSheet(){
  const k=S.screen==='fixed'?S.month:curCyc(),f=food(k);if(!f)return;sheetKind='food';sheetId='f';
  const L=foodTx(k).sort((x,y)=>(y.date||'').localeCompare(x.date||'')||(y.ts||0)-(x.ts||0)),paid=L.find(t=>t.ob),pk=paid&&Object.keys(f.e.paid||{}).find(q=>f.e.paid[q]===paid.id);
  showSheet(`<h3>${esc(f.e.name)}</h3><div class="how">${kv('السقف بالشهر',esc(fmt(f.cap)))}${kv('المسواق',esc(fmt(f.used)))}<div class="kv tot"><span>${f.left<0?'زاد':'باقي'}</span><b class="${f.left<0?'neg':''}">${esc(fmt(Math.abs(f.left)))}</b></div></div>
  ${L.length?`<h2>${esc(monthLabel(k))}</h2><div class="card">${L.map(t=>`<div class="row" style="min-height:48px" ${t.ob?'':`data-act="edit" data-kind="tx" data-id="${esc(t.id)}"`}><div class="main"><div class="t">${esc(t.ob?'دفعة مسجّلة':t.note||'مسواق')}</div><div class="s">${esc(dlabel(t.date))}</div></div><span class="amt">${esc(fmt(t.amount))}</span></div>`).join('')}</div>`:''}
  <div class="acts" style="margin-top:14px"><button type="button" class="btn ghost" data-act="edit" data-kind="ob" data-id="${esc(f.e.id)}">عدّل السقف</button></div>
  ${pk?`<div style="text-align:center;margin-top:8px"><button type="button" class="linkbtn" data-act="foodunpay" data-id="${esc(f.e.id)}" data-k="${esc(pk)}">شيل الدفعة، وخلي المسواق بس ينقص</button></div>`:''}`);
}
/* مصاريف تتغير حسب الفائض: مبلغها مو ثابت، تتسجل من تنصرف، وتنقص من الفائض */
const FLEX0=['ملابس','أحذية','كماليات','مطاعم','ترفيه وطلعات'];
const FN={'ترفيه وطلعات':'طلعات وسفر'},fnm=n=>FN[n]||n;
const flexList=()=>Array.isArray(S.settings.flex)?S.settings.flex:FLEX0;
const flexTx=(n,k)=>txOf(k).filter(t=>t.type!=='income'&&!t.ob&&t.cat===n);
const flexSum=(n,k)=>sum(flexTx(n,k),t=>t.amount);
const setFlex=l=>write(()=>db.doc('settings/main').update({flex:l}));
function flexSheet(n){
  const k=S.month,cur=k===curCyc(),b=budgetCalc(k),L=flexTx(n,k).sort((x,y)=>(y.date||'').localeCompare(x.date||'')||(y.ts||0)-(x.ts||0));sheetKind='flex';sheetId=cur?null:n;
  showSheet(`<h3>${esc(fnm(n))}</h3>${cur?`${fld('fAmt','شكد صرفت؟ (دينار)','','inputmode="numeric"')}
  ${b.income?`<div class="note" id="flexL" style="text-align:start;margin:-4px 0 10px"></div>`:''}${fld('fDate','التاريخ',ymd(new Date()),'type="date"')}${fld('fNote','ملاحظة (اختياري)','')}
  <div class="acts"><button class="btn">حفظ</button></div>`:''}
  ${L.length?`<h2>${esc(monthLabel(k))} <small>${esc(fmt(sum(L,t=>t.amount)))}</small></h2><div class="card">${L.map(t=>`<div class="row" style="min-height:48px" data-act="edit" data-kind="tx" data-id="${esc(t.id)}"><div class="main"><div class="t">${esc(t.note||fnm(n))}</div><div class="s">${esc(dlabel(t.date))}</div></div><span class="amt">${esc(fmt(t.amount))}</span></div>`).join('')}</div>`:''}
  <div style="text-align:center;margin-top:12px"><button type="button" class="linkbtn dng" data-act="flexdel" data-v="${esc(n)}">شيل هاي الخانة</button></div>`,async()=>{
    const a=num(g('#fAmt')),note=g('#fNote'),date=g('#fDate')||ymd(new Date());if(!a)return mark('#fAmt');closeSheet();
    await write(()=>db.collection('tx').add({type:'expense',amount:a,cat:n,date,note,ts:Date.now(),by:S.uid||''}));toast(`تسجّل: ${fnm(n)} ${fmt(a)}`)});
  const el=$('#flexL');if(!el)return;
  const up=()=>{const left=b.remaining-num(g('#fAmt'));el.className='note'+(left<0?' neg':'');el.textContent=left>=0?`${num(g('#fAmt'))?'يبقى':'الباقي هسه'} ${fmt(left)}`:`أكثر من الباقي بـ ${fmt(-left)}`};
  $('#fAmt').addEventListener('input',up);up();
}
function flexNewSheet(){
  sheetKind='flexnew';sheetId=null;
  showSheet(`<h3>خانة جديدة</h3>${fld('fName','الاسم','')}<div class="acts"><button class="btn">حفظ</button></div>`,async()=>{const n=g('#fName');if(!n)return mark('#fName');closeSheet();if(!flexList().includes(n))await setFlex([...flexList(),n])});
}
function paydaySheet(){
  sheetKind='payday';sheetId='p';let v=payday();
  showSheet(`<h3>من يا يوم يبدي الشهر؟</h3><div class="calg" id="pdG">${Array.from({length:31},(_,i)=>`<button type="button" class="cd${i+1===v?' sel':''}" data-d="${i+1}">${i+1}</button>`).join('')}</div>
  <p id="pdP" style="margin:14px 2px;line-height:1.8"></p><div class="acts"><button class="btn">حفظ</button></div>`,async()=>{closeSheet();await write(()=>db.doc('settings/main').update({payday:v}));lnSig='';toast(`الشهر يبدي يوم ${v} ✓`)});
  const up=()=>{pdTry=v;try{const k=curCyc();$('#pdP').innerHTML=`هذا الشهر: <b>${esc(cycRange(k))}</b><br>اللي بعده: <b>${esc(cycRange(shiftMonth(k,1)))}</b>${v>28?'<br><small>بالأشهر القصيرة يبدي آخر يوم بالشهر.</small>':''}`}finally{pdTry=0}};
  $('#pdG').addEventListener('click',e=>{const b=e.target.closest('[data-d]');if(!b)return;v=+b.dataset.d;for(const x of $('#pdG').children)x.classList.toggle('sel',x===b);up()});up();
}
/* تذكير المسواق: يا أيام ويا ساعة */
const shopRem=()=>({days:[0,1,2,3,4,5,6],time:'17:00',off:false,...(S.settings.shopRem||{})});
const remTxt=()=>{const r=shopRem();return r.off?'التذكير موقّف':`${r.days.length===7?'كل يوم':WEEK.filter(d=>r.days.includes(d)).map(d=>DOW[d]).join(' و')} ${t12(r.time)}`};
function shopRemSheet(){
  const r=shopRem();sheetKind='shoprem';sheetId='r';
  showSheet(`<h3>تذكير المسواق</h3><div class="f"><label>يا أيام؟</label><div class="days" id="srD">${WEEK.map(d=>`<button type="button" class="dchip${r.days.includes(d)?' on':''}" data-d="${d}">${DOW[d]}</button>`).join('')}</div></div>
  <div class="f"><label for="srT">يا ساعة؟</label><input id="srT" type="time" value="${esc(r.time)}"></div>
  <div class="note" style="text-align:start;margin:0 0 10px">يوصل للزوج.${NATIVE?'':' على المتصفح يوصل الساعة 9 الصبح بنفس الأيام.'}</div>
  <div class="acts"><button class="btn">حفظ</button><button type="button" class="btn ghost" id="srX">${r.off?'شغّله':'وقّفه'}</button></div>`,()=>save(false));
  const save=async off=>{const days=[...document.querySelectorAll('#srD .on')].map(b=>+b.dataset.d),time=g('#srT')||'17:00';if(!days.length&&!off){toast('اختار يوم واحد على الأقل');return}closeSheet();await write(()=>db.doc('settings/main').update({shopRem:{days:days.length?days:r.days,time,off}}));lnSig='';toast(off?'التذكير توقّف':`التذكير: ${remTxt()}`)};
  $('#srD').addEventListener('click',e=>{const b=e.target.closest('[data-d]');if(b)b.classList.toggle('on')});
  $('#srX').onclick=()=>save(!r.off);
}
/* خط القياس: الخط كله = الدخل الكلي، والملوّن = اللي انصرف */
const comma=n=>Math.round(+n||0).toLocaleString('en-US');
// المؤشر الأول: تقسيم الدخل. ألوان وعناوين بس، والمبلغ يطلع من تضغط على العنوان
function parts(b,big){
  const L=[{c:'fx',n:'مصاريف ثابتة',x:b.fixedM,a:'data-act="scr" data-v="fixed"'},{c:'sv',n:'الادخار',x:b.sv,a:'data-act="savesheet"'},{c:'in',n:'أقساط',x:b.instAll,a:'data-act="instsheet"'},{c:'rn',n:'مصاريف جارية',x:b.limit,a:'data-act="boughtlist"'}].filter(o=>o.x>0||o.c==='rn'||(big&&o.c!=='in'));
  const T=Math.max(b.income,sum(L,o=>Math.max(0,o.x)))||1;for(const o of L)o.w=Math.max(0,o.x)/T*100;return L;
}
function gauge(b,big){
  const P=parts(b,big),o=P.find(g=>g.c===S.gOpen),t=big?'button type="button"':'div',e=big?'button':'div';
  return`<div class="${big?'gtop':'gline'}"><span>الدخل الكلي</span><b>${esc(comma(b.income))}</b></div>
  <i class="gz dual" aria-hidden="true">${P.map(g=>`<i class="${g.c}" style="width:${g.w.toFixed(1)}%"></i>`).join('')}</i>
  <div class="glg">${P.map(g=>`<${t} class="${g.c}${o===g?' on':''}" data-act="gopen" data-v="${g.c}"><i></i>${g.n}</${e}>`).join('')}</div>
  ${o?`<${t} class="gdt ${o.c}" ${o.a}><span>${o.n}</span><b class="${o.x<0?'neg':''}">${esc(fmt(o.x))}</b><span class="go">‹</span></${e}>`:''}`;
}
// المؤشر الثاني: المصاريف الجارية. وين وصلنا، والحد
function gaugeRun(b,big){
  const p=b.limit>0?b.run/b.limit:b.run&&b.income?9:0,t=big?'button type="button"':'div',e=big?'button':'div';
  return`<${t} class="grn" ${big?'data-act="boughtlist"':''}><span class="grt">المصاريف الجارية</span>
  <i class="gz${p>1?' over':p>=.8?' warn':''}" role="img" aria-label="${Math.round(Math.min(p,9)*100)}٪ من الحد"><i style="width:${b.run?Math.max(2,Math.min(100,p*100)).toFixed(1):0}%"></i></i>
  <span class="grl"><span class="gtp" ${big?'':'data-act="boughtlist"'}>وصلنا <b class="${p>1?'neg':''}">${esc(comma(b.run))}</b></span><span>${!b.income?'':b.limit>0?`الحد <b>${esc(comma(b.limit))}</b>`:'<b class="neg">ماكو باقي للصرف</b>'}</span></span></${e}>`;
}
function instSheet(){
  const k=curCyc(),L=instTx(k).sort((x,y)=>(y.date||'').localeCompare(x.date||'')),Y=S.ob.filter(o=>o.kind==='yearly'),b=budgetCalc(k);sheetKind='inst';sheetId='i';
  showSheet(`<h3>الأقساط</h3>${L.length?`<h2>${esc(monthLabel(k))}</h2><div class="card">${L.map(t=>`<div class="row" data-act="edit" data-kind="tx" data-id="${esc(t.id)}"><div class="main"><div class="t">${esc(t.cat&&t.cat!=='أخرى'&&t.cat!=='أقساط'?t.cat:t.note||'قسط')}</div><div class="s">${esc(dfull(t.date))}</div></div><span class="amt">${esc(fmt(t.amount))}</span></div>`).join('')}</div>`:''}
  ${Y.length?`<h2>السنوية</h2><div class="how">${Y.map(o=>kv(esc(o.name),esc(fmt(o.amount)))).join('')}${kv('تنحط على جنب كل شهر',esc(fmt(b.instM)))}</div>`:''}`);
}
function savingSheet(){
  const b=budgetCalc(),sv=savedYear();sheetKind='save';sheetId='s';
  showSheet(`<h3>الادخار</h3><div class="how">${kv('هذا الشهر',esc(fmt(b.saveM)))}${b.goal?kv('هدف السنة',esc(fmt(b.goal))):''}${sv?kv('ادخرتوا لحد هسه',esc(fmt(sv))):''}</div>${b.goal&&sv>0?bar(sv/b.goal,false,true):''}
  <div class="acts" style="margin-top:14px"><button type="button" class="btn" data-act="goal">${b.goal?'عدّل الهدف':'حدد هدف السنة'}</button></div>`);
}
function vMoney(){
  const k=S.month,all=txOf(k).filter(t=>t.type!=='income'),tx=all.filter(isVar).sort((a,b)=>(b.date||'').localeCompare(a.date||'')||(b.ts||0)-(a.ts||0)),fx=all.filter(isFix);
  let h=`<div class="mnav2"><button data-act="mprev" aria-label="الشهر السابق">›</button><span>${esc(monthLabel(k))}<small>${esc(cycRange(k))}</small></span><button data-act="mnext" aria-label="الشهر التالي">‹</button></div>`;
  h+=`<div class="bigsum" style="padding-top:4px"><b>${esc(Math.round(sum(all,t=>t.amount)).toLocaleString('en-US'))}</b></div>`;
  if(fx.length)h+=`<button class="linkrow" data-act="scr" data-v="fixed"><span>المصاريف الثابتة</span><span class="amt">${esc(fmt(sum(fx,t=>t.amount)))}</span></button>`;
  const G={};for(const t of tx)(G[t.date]=G[t.date]||[]).push(t);h+=Object.entries(G).map(([d,a])=>`<div class="day">${esc(dfull(d))}</div><div class="card">${a.map(t=>txRow(t)).join('')}</div>`).join('');
  h+=`<div style="margin-top:10px"><button class="linkbtn" data-act="new" data-kind="tx">+ مصروف</button></div>`;
  h+=catBars(all);
  h+=`<button class="linkrow" data-act="aisheet"><span>✦ اسأل الذكاء الاصطناعي عن مصاريفكم</span><span class="go">‹</span></button>`;
  return h;
}
function addChooser(){
  sheetKind='choose';sheetId='c';
  showSheet(`<h3>شنو تريد تضيف؟</h3>
  <button class="linkrow" type="button" data-act="new" data-kind="tx" style="margin-top:0"><span><b>مصروف متغير</b><br><small style="color:var(--mute)">أي مبلغ دفعته هسه (خضرة، بانزين، مطعم…)</small></span><span class="go">‹</span></button>
  <button class="linkrow" type="button" data-act="new" data-kind="ob"><span><b>مصروف ثابت</b><br><small style="color:var(--mute)">يتكرر كل شهر أو كل سنة، والتطبيق يذكّرك بيه</small></span><span class="go">‹</span></button>`);
}
function homeChooser(){
  sheetKind='choose';sheetId='h';
  const o=(k,t,d)=>`<button class="linkrow" type="button" data-act="new" data-kind="${k}"${k==='req'?' style="margin-top:0"':''}><span><b>${t}</b><br><small style="color:var(--mute)">${d}</small></span><span class="go">‹</span></button>`;
  showSheet(`<h3>شنو تريد تضيف؟</h3>${o('req','طلب','شي نحتاجه بالمسواق أو للبيت')}${o('tx','مصروف متغير','مبلغ دفعته هسه')}${o('ob','مصروف ثابت','يتكرر كل شهر أو كل سنة')}${o('tasks','مهمة','شغلة لازم تنسوى')}`);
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
  const yearTx=ctx.filter(t=>(t.date||'').startsWith(y)),monthSum=txOf(S.month).filter(t=>t.car).reduce((s,t)=>s+(+t.amount||0),0);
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
  const sub=i=>[i.remind&&!i.done?remLabel(i.remind):'',i.who&&('لـ '+i.who),i.size&&('مقاس '+i.size),+i.amount?fmt(i.amount):'',who(i.by)&&who(i.by)!=='أنت'?who(i.by):''].filter(Boolean).join(' · ');
  if(!all.length)return'';
  if(cfg.note){return`<div class="card">${all.sort((a,b)=>(b.ts||0)-(a.ts||0)).map(i=>`<div class="row"><div class="main" data-act="edit" data-kind="${sec}" data-id="${esc(i.id)}"><div class="t">${esc(i.title)}</div>${i.note?`<div class="body">${esc(i.note)}</div>`:''}</div></div>`).join('')}</div>`}
  if(cfg.stages){
    const open=all.filter(i=>(+i.stage||0)<3).sort((a,b)=>(+a.stage||0)-(+b.stage||0)||(a.ts||0)-(b.ts||0)),ready=all.filter(i=>(+i.stage||0)>=3);
    const row=i=>{const st=+i.stage||0;return`<div class="row"><div class="main" data-act="edit" data-kind="${sec}" data-id="${esc(i.id)}"><div class="t">${esc(i.title)}</div>${i.note||sub(i)?`<div class="s">${esc([i.note,sub(i)].filter(Boolean).join(' · '))}</div>`:''}</div><button class="chip ${st===0?'late':st===3?'paid':'gold'}" data-act="stage" data-id="${esc(i.id)}">${STAGES[st]}${st<3?' ←':''}</button></div>`};
    let h=`<div class="card">${open.length?open.map(row).join(''):`<div class="empty">كل الغسيل جاهز.</div>`}</div>`;
    if(ready.length)h+=`<div style="display:flex;justify-content:space-between;align-items:center;margin-top:10px"><span style="color:var(--mute);font-size:14px">جاهز ${ready.length}</span><button class="linkbtn" data-act="clearsec" data-sec="${sec}">مسح الجاهز</button></div><div class="card">${ready.map(row).join('')}</div>`;
    return h;
  }
  const open=all.filter(i=>!i.done).sort((a,b)=>(a.due||'9').localeCompare(b.due||'9')||(a.ts||0)-(b.ts||0)),done=all.filter(i=>i.done).sort((a,b)=>(b.dts||0)-(a.dts||0));
  const row=i=>`<div class="row${i.done?' done':''}"><button class="check${i.done?' on':''}" data-act="itoggle" data-id="${esc(i.id)}" aria-label="تم">${i.done?'✓':''}</button><div class="main" data-act="edit" data-kind="${sec}" data-id="${esc(i.id)}"><div class="t">${esc(i.title)}</div>${i.due&&!i.done?`<div class="s duel${dueN(i)<0?' late':''}">${dueLabel(dueN(i))}</div>`:''}${i.note||sub(i)?`<div class="s">${esc([i.note,sub(i)].filter(Boolean).join(' · '))}</div>`:''}</div>${i.due&&!i.done&&dueN(i)<=0?`<button class="chip" data-act="postpone" data-id="${esc(i.id)}">أجّلها</button>`:''}</div>`;
  let h=open.length?`<div class="card">${open.map(row).join('')}</div>`:'';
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
  paintTheme();
  $('#backBtn').hidden=S.screen==='home';if(S.screen!=='notif')S.nFrom=undefined;
  {const n=newNotifs().length,B=$('#bellBtn');B.hidden=S.screen!=='home';B.dataset.n=n>9?'9+':n||'';B.setAttribute('aria-label',n?`الإشعارات، ${n} جديد`:'الإشعارات')}$('#fab').hidden=S.screen==='shop';$('#hTitle').textContent=SCR[S.screen]||(S.screen==='staples'?'الأغراض الدائمية':'بيتنا');
  if(!S.loaded)return;
  const v=screenView();
  if(!(entering&&v===lastView))$('#view').innerHTML=v;lastView=v;
  if(popId){const c=document.querySelector(`#view .check.on[data-id="${CSS.escape(popId)}"]`);popId=null;if(c)c.classList.add('pop')}
  resolveNames();nativeReschedule();
}
/* الثيم الدافئ: مشهد البيت بأعلى الرئيسية حسب الوقت، ودخول هادئ للشاشة */
const WARM=!!window.BayArt&&!!(window.BAYITANA_CONFIG||{}).theme,ROOT=document.documentElement;
let lastView=null,lastScr=null,entering=false,enterT=null,popId=null,lastPh='',lastBar='';
if(WARM)ROOT.classList.add(...BAYITANA_CONFIG.theme.split(' '),'ph-'+(lastPh=BayArt.phase()));
function paintTheme(){
  if(!WARM)return;
  const at=S.screen==='home',ph=BayArt.phase();
  ROOT.classList.toggle('athome',at);
  if(ph!==lastPh){ROOT.classList.remove('ph-'+lastPh);ROOT.classList.add('ph-'+ph);lastPh=ph}
  const sc=$('#scene');if(!sc.firstChild)sc.innerHTML=BayArt.scene();
  const n=new Date();$('#greet').innerHTML=`${BayArt.greet(n)}${me()?' يا '+esc(me()):''}${roleTitle()?`<small>${roleTitle()}</small>`:''}`;
  if(S.loaded&&S.screen!==lastScr){lastScr=S.screen;entering=true;ROOT.classList.add('enter');clearTimeout(enterT);enterT=setTimeout(()=>{entering=false;ROOT.classList.remove('enter')},1700)}
  const col=getComputedStyle(ROOT).getPropertyValue(at?'--sky':'--bg').trim();
  if(col!==lastBar){lastBar=col;const m=document.querySelector('meta[name=theme-color]');if(m)m.content=col}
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
const opt=(arr,v)=>(v&&!arr.includes(v)?[...arr,v]:arr).map(c=>`<option${c===v?' selected':''}>${esc(c)}</option>`).join('');
const fld=(id,lab,val,attrs='')=>`<div class="f"><label for="${id}">${lab}</label><input id="${id}" value="${esc(val??'')}" ${attrs}></div>`;
function srcOf(kind){return kind==='ob'?S.ob:kind==='tx'||kind==='car'?S.tx:kind==='tasks'?S.tasks:kind==='shop'?S.shop:kind==='req'?S.req:kind==='staple'?S.staples:kind==='plan'?S.plan:kind==='routine'?S.routine:kind==='note'?S.note:S.items}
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
    ${fld('fNote','ملاحظة (اختياري)',it.note,'')}`}
  if(kind==='ob'){obKind=it.kind||S.obPreset||'monthly';
    h=`<h3>${id?'تعديل مصروف ثابت':'مصروف ثابت جديد'}</h3>
    ${fld('fName','الاسم',it.name,'')}
    ${fld('fAmt','المبلغ (دينار)',it.amount,'inputmode="numeric"')}
    <div class="f"><div class="seg" id="obSeg"><button type="button" data-k="monthly" class="${obKind==='monthly'?'on':''}">كل شهر</button><button type="button" data-k="yearly" class="${obKind==='yearly'?'on':''}">كل سنة</button><button type="button" data-k="once" class="${obKind==='once'?'on':''}">مرة واحدة</button></div></div>
    <div class="two"><div class="f" id="fMonW" ${obKind!=='yearly'?'hidden':''}><label for="fMon">الشهر</label><select id="fMon">${MONTHS.map((m,i)=>`<option value="${i+1}"${+it.month===i+1?' selected':''}>${m}</option>`).join('')}</select></div>
    <div class="f" id="fDayW" ${obKind==='once'?'hidden':''}><label for="fDay">اليوم</label><input id="fDay" type="number" min="1" max="31" inputmode="numeric" value="${esc(it.day||1)}"></div></div>
    <label class="srow" id="fEnvW" style="padding:0 2px;border:0" ${obKind!=='monthly'?'hidden':''}><span>المسواق ينقص من هذا المبلغ</span><input type="checkbox" id="fEnv" ${isEnv({...it,kind:obKind})?'checked':''}></label>
    <div class="f" id="fDateW" ${obKind!=='once'?'hidden':''}><label for="fDate">تاريخ الاستحقاق</label><input id="fDate" type="date" value="${esc(it.date||ymd(new Date()))}"></div>
    <div class="f"><label for="fCat">التصنيف</label><select id="fCat">${opt(EXP,it.cat||'أخرى')}</select></div>`}
  if(kind==='plan'){h=`<h3>${id?'تعديل خانة':'خانة جديدة'} · المسواق المعتاد</h3>${fld('fName','الاسم',it.name)}<div class="f"><label for="fPCat">الصنف</label><select id="fPCat"><option value="">بدون (مثل البنزين)</option>${CATS.map(c=>`<option value="${c[0]}"${it.cat===c[0]?' selected':''}>${c[1]}</option>`).join('')}</select></div>${fld('fAmt','المبلغ بالشهر (فارغ = تلقائي)',+it.amount||'','inputmode="numeric"')}${fld('fNote','ملاحظة (اختياري)',it.note)}${fld('fLink','رابط محل أو ماركت (اختياري)',it.link,'type="url" dir="ltr"')}`}
  if(kind==='routine'){const md=id?rMode(it):'day',dd=rDays(it);h=`<h3>${id?'تعديل شغلة':'شغلة جديدة'} · الروتين</h3>${fld('fName','الشغلة',it.title)}<div class="f"><label>كل وكت؟</label><div class="seg" id="rSeg">${[['day','يومياً'],['days','أيام محددة'],['week','مرة بالأسبوع']].map(([k,l])=>`<button type="button" data-k="${k}" class="${md===k?'on':''}">${l}</button>`).join('')}</div></div><div class="f" id="rDaysW" ${md==='days'?'':'hidden'}><div class="days" id="rDays">${WEEK.map(i=>`<button type="button" class="dchip${dd.includes(i)?' on':''}" data-d="${i}" aria-pressed="${dd.includes(i)}">${DOWS[i]}</button>`).join('')}</div></div>${remindField(it,'time')}`}
  if(kind==='note')h=`<h3>${id?'ملاحظة':'ملاحظة جديدة'}</h3>${fld('fName','العنوان',it.title)}<div class="f"><label for="fNote">النص</label><textarea id="fNote" style="min-height:180px">${esc(it.note||'')}</textarea></div>${remindField(it,'dt')}`;
  if(kind==='staple'){const l=it.list||'week';
    h=`<h3>غرض دائمي</h3>${fld('fName','الاسم',it.title)}
    <div class="two">${fld('fPrice','السعر التقريبي (دينار)',+it.price||'','inputmode="numeric"')}${fld('fUnit','لكل (اختياري)',it.unit,'')}</div>
    <div class="f"><label for="fList">القائمة</label><select id="fList">${RLK.map(k=>`<option value="${k}"${k===l?' selected':''}>${RL[k].name}</option>`).join('')}</select></div>
    ${fld('fLink','رابط (اختياري)',it.link,'type="url" dir="ltr"')}`}
  if(kind==='req'){const l=it.list||S.reqList;
    const pr=id?priceOf(it):'';
    h=`<h3>${id?'تعديل طلب':'طلب جديد'}</h3>${fld('fName','الطلب',it.title)}<div class="two">${fld('fQty','الكمية (اختياري)',it.qty,'')}${fld('fPrice','السعر (اختياري)',pr||'','inputmode="numeric"')}</div>`}
  if(kind==='tasks'||kind==='shop'){
    h=`<h3>${kind==='shop'?(id?'تعديل غرض':'غرض جديد'):(id?'تعديل مهمة':'مهمة جديدة')}</h3>
    ${fld('fName',kind==='shop'?'الغرض':'المهمة',it.title)}
    ${kind==='shop'?fld('fQty','الكمية (اختياري)',it.qty,''):fld('fDate','الموعد (اختياري)',it.due,'type="date"')}`}
  if(SEC[kind]){const cfg=SEC[kind];
    const kn=kind==='kid'?((S.kids.find(x=>x.id===(it.kid||S.kidFor))||{}).name||''):'';
    h=`<h3>${id?'تعديل':'إضافة'} · ${kn?esc(kn):cfg.name}</h3>${fld('fName',kind==='kid'?'الملاحظة':'العنوان',it.title,'')}`;
    if(kind==='w-clothes')h+=`<div class="two">${fld('fWho','لمن',it.who,'')}${fld('fSize','المقاس',it.size,'')}</div>${fld('fAmt','السعر التقريبي (دينار، اختياري)',it.amount||'','inputmode="numeric"')}`;
    if(kind==='need')h+=fld('fAmt','السعر التقريبي (اختياري)',it.amount||'','inputmode="numeric"');
    if(kind==='h-repairs')h+=fld('fAmt','التكلفة (دينار، اختياري)',it.amount||'','inputmode="numeric"');
    if(kind==='w-laundry')h+=`<div class="f"><label for="fStage">المرحلة</label><select id="fStage">${STAGES.map((s,i)=>`<option value="${i}"${(+it.stage||0)===i?' selected':''}>${s}</option>`).join('')}</select></div>`;
    h+=`<div class="f"><label for="fNote">${cfg.note?'التفاصيل':kind==='kid'?'تفاصيل (اختياري)':'ملاحظة (اختياري)'}</label><textarea id="fNote" ${cfg.note?'':'style="min-height:70px"'}>${esc(it.note||'')}</textarea></div>`;
    if(DUE_SECS.includes(kind))h+=dueField(it);
    else if(kind!=='w-laundry'&&kind!=='need')h+=remindField(it,'dt');
    if(cfg.buy&&it.tx)h+=`<div class="note" style="margin:-4px 0 10px">مسجّل في المصاريف</div>`}
  h+=`<div class="acts"><button class="btn" type="submit">حفظ</button></div>`;
  if(id)h+=`<div style="text-align:center;margin-top:10px"><button type="button" class="x" style="width:auto;padding:0 16px" data-act="sdel">حذف</button></div>`;
  if((kind==='tx'||kind==='car')&&(it.ob||it.item))h+=`<div class="note">مسجّل تلقائياً من ${it.ob?'دفع مصروف ثابت':'قسم الزوجة أو الزوج'}</div>`;
  showSheet(h,saveSheet);
  if(kind==='ob'&&!id){const nf=$('#fName'),cf=$('#fCat');nf.addEventListener('input',()=>{if(!cf.dataset.touched)cf.value=guessCat(nf.value);const v=$('#fEnv');if(v&&!v.dataset.touched)v.checked=isEnv({name:nf.value,kind:'monthly'})&&!envOb()});$('#fEnv').addEventListener('change',e=>e.target.dataset.touched=1);cf.addEventListener('change',()=>cf.dataset.touched=1)}
}
function showSheet(h,onSave,cls=''){
  hideToast();
  $('#sheet').innerHTML=`<div class="sheetbg" data-act="bg"><form class="sheet ${cls}" id="sForm" novalidate>${cls?'':'<button type="button" class="xbtn stick" data-act="close" aria-label="إغلاق">✕</button>'}${h}</form></div>`;
  const f=$('#sForm');f.addEventListener('submit',e=>{e.preventDefault();onSave&&onSave()});syncHist();
  if(!sheetId)setTimeout(()=>{const i=f.querySelector('#fAmt,#fName,#fModel');if(i&&!f.contains(document.activeElement))i.focus()},60);
}
function closeSheet(){$('#sheet').innerHTML='';sheetKind=null;syncHist()}
const num=v=>+String(v||'').replace(/[٠-٩]/g,d=>'٠١٢٣٤٥٦٧٨٩'.indexOf(d)).replace(/[^\d.]/g,'')||0;
const g=s=>($(s)?.value||'').trim();
function mark(s){const el=$(s);if(el){el.style.borderColor='var(--red)';el.focus()}}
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
    else{body.day=day;delete body.date;delete body.month;body.start=old.start||ymd(new Date());body.env=$('#fEnv').checked}}
  if(kind==='plan'){const n=g('#fName');if(!n)return mark('#fName');col='plan';let lk=g('#fLink');if(lk&&!/^https?:\/\//i.test(lk))lk='https://'+lk;body={...old,name:n,cat:g('#fPCat'),amount:num(g('#fAmt'))||'',note:g('#fNote'),link:lk}}
  if(kind==='routine'){const n=g('#fName');if(!n)return mark('#fName');col='routine';const md=($('#rSeg .on')||{dataset:{k:'day'}}).dataset.k,dd=[...document.querySelectorAll('#rDays .on')].map(b=>+b.dataset.d);if(md==='days'&&!dd.length){mark('#rDays');return}body={...old,title:n,every:md,days:md==='days'?dd:[],dow:'',rtime:g('#fRem')}}
  if(kind==='note'){const nt=g('#fNote'),n=g('#fName')||nt.split('\n')[0].slice(0,60);if(!n)return mark('#fName');body={...old,title:n,note:nt,remind:g('#fRem'),uts:Date.now()}}
  if(kind==='staple'){const n=g('#fName');if(!n)return mark('#fName');col='staples';let lk=g('#fLink');if(lk&&!/^https?:\/\//i.test(lk))lk='https://'+lk;body={...old,title:n,price:num(g('#fPrice'))||'',unit:g('#fUnit'),list:g('#fList')||'week',link:lk}}
  if(kind==='req'){const n=g('#fName');if(!n)return mark('#fName');const p=num(g('#fPrice'));body={...old,title:n,qty:g('#fQty'),list:g('#fList')||'week'};if(p)body.price=p;else delete body.price;if(!id){body.done=false}
    // تعلّم السعر: يتحدث سعر الغرض الدائمي
    const st=stapleOf(body),q=qtyMul(body.qty),up=p?Math.round(p/q):0;delete body.price;
    if(up&&st&&+st.price!==up)await write(()=>db.collection('staples').doc(st.id).update({price:up,priceAt:Date.now()}));
    else if(up&&!st&&up!==unitPrice(n)){const c=catItem(n);await write(()=>db.collection('staples').add({title:n,cat:c?c[0]:(body.cat||''),unit:c?c[2]:'',price:up,priceAt:Date.now(),ts:Date.now()}))}}
  if(kind==='tasks'||kind==='shop'){const n=g('#fName');if(!n)return mark('#fName');body={...old,title:n};if(kind==='shop')body.qty=g('#fQty');else body.due=g('#fDate')}
  if(SEC[kind]){const n=g('#fName');if(!n)return mark('#fName');col='items';body={...old,sec:kind,title:n,note:g('#fNote')};if($('#fRem'))body.remind=g('#fRem');if($('#dueSeg'))Object.assign(body,readDue(old));if(kind==='kid'){body.kid=old.kid||S.kidFor||'';if(!id)body.done=false}
    if($('#fWho'))body.who=g('#fWho');if($('#fSize'))body.size=g('#fSize');if($('#fAmt'))body.amount=num(g('#fAmt'));if($('#fStage'))body.stage=+g('#fStage')||0}
  delete body.id;
  if(!id){body.ts=Date.now();body.by=S.uid||''}
  closeSheet();
  await write(()=>id?db.collection(col).doc(id).set(body):db.collection(col).add(body));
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
  <div class="acts"><button class="btn">حفظ</button></div>`,async()=>{
    const b={...S.car,model:g('#fModel'),year:g('#fYear'),plate:g('#fPlate'),mileage:num(g('#fMil'))||'',lastOilKm:num(g('#fLast'))||'',oilEvery:num(g('#fEvery'))||'',insurance:g('#fIns'),inspection:g('#fInsp'),note:g('#fCNote')};
    closeSheet();await write(()=>db.doc('settings/car').set(b))});
}
async function write(fn){
  try{await fn()}catch(e){console.error(e);banner('تعذّر الحفظ على الجهاز، حاول مرة أخرى.');return false}
  banner('');return true;
}

/* ---------- الإجراءات ---------- */
function paySheet(id){
  const o=S.ob.find(x=>x.id===id);if(!o)return;const A=arrears(o),W=owed(o),ks=xs=>esc(xs.map(x=>x.k).join(','));sheetKind='pay';sheetId=id;
  showSheet(`<h3>${esc(o.name)}</h3><p style="margin:-6px 0 14px">ما اندفع ${esc(mNames(A))}${W.length>1?`، فصار ${dbl(W.length)}: <b>${esc(fmt(o.amount*W.length))}</b>`:''}</p>
  <div style="display:grid;gap:8px">${W.length>1?`<button type="button" class="btn" data-act="paykeys" data-k="${ks(W)}">دفعت الكل ${esc(fmt(o.amount*W.length))}</button>`:''}
  ${W.map(x=>`<button type="button" class="btn ${W.length>1?'ghost':''}" data-act="paykeys" data-k="${ks([x])}">دفعت ${esc(mNames([x]))}${W.length>1?' بس':''} ${esc(fmt(o.amount))}</button>`).join('')}
  <button type="button" class="linkbtn" data-act="payskip" data-k="${ks(A)}">${esc(mNames(A))} مدفوع من قبل، شيله</button></div>`);
}
async function pay(id,k,quiet){
  const o=S.ob.find(x=>x.id===id);if(!o)return;let ref=null;
  if(!await write(async()=>{ref=await db.collection('tx').add({type:'expense',amount:+o.amount||0,cat:o.cat||'أخرى',date:ymd(new Date()),note:o.kind!=='yearly'&&o.kind!=='once'&&ymd(dueIn(k,+o.day||1))<cycStart(curCyc())?`${o.name} (${MONTHS[+k.slice(5)-1]})`:o.name,ob:id,ts:Date.now(),by:S.uid||''})}))return;
  await write(()=>db.collection('ob').doc(id).update({paid:{[k]:ref.id}}));
  if(!quiet)tell(`دُفع ${o.name} · ${fmt(o.amount)} — ${me()}`);
}
async function unpay(id,k){
  const o=S.ob.find(x=>x.id===id);if(!o)return;const tid=o.paid&&o.paid[k];
  await write(()=>db.collection('ob').doc(id).update({paid:{[k]:null}}));
  if(typeof tid==='string'&&tid!=='skip')await write(()=>db.collection('tx').doc(tid).delete());
}
async function itoggle(i){
  if(i.sec==='need'&&!i.done){needBuySheet(i);return}
  const cfg=SEC[i.sec];
  if(cfg.buy&&!i.done&&+i.amount){let ref=null;
    if(!await write(async()=>{ref=await db.collection('tx').add({type:'expense',amount:+i.amount,cat:cfg.buy,date:ymd(new Date()),note:i.title,item:i.id,ts:Date.now(),by:S.uid||''})}))return;
    await write(()=>db.collection('items').doc(i.id).update({done:true,dts:Date.now(),tx:ref.id}))}
  else if(i.done&&i.tx){const t=i.tx;await write(()=>db.collection('items').doc(i.id).update({done:false,tx:null}));await write(()=>db.collection('tx').doc(t).delete())}
  else await write(()=>db.collection('items').doc(i.id).update({done:!i.done,dts:Date.now()}));
}
function budget(){
  sheetKind='budget';sheetId='b';
  showSheet(`<h3>الميزانية الشهرية</h3>${fld('fB','الحد الأعلى للمصاريف في الشهر (دينار)',+S.settings.budget||'','inputmode="numeric"')}<div class="acts"><button class="btn">حفظ</button></div><div class="note">اتركها فارغة لإلغاء الميزانية</div>`,async()=>{const v=num(g('#fB'));closeSheet();await write(()=>db.doc('settings/main').set({...S.settings,budget:v}))});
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
  <div class="card"><div class="row"><div class="main"><div class="t">${roleTitle()||'غير محدد'}</div></div><div class="seg" style="flex:none"><button type="button" data-act="role" data-v="husband" class="${myRole()==='husband'?'on':''}">الزوج</button><button type="button" data-act="role" data-v="wife" class="${myRole()==='wife'?'on':''}">الزوجة</button></div></div></div>
  <h2>التنبيهات</h2>
  <div class="card">
   <div class="row"><div class="main"><div class="t">إشعارات الموبايل</div><div class="s" id="pushS">…</div></div><span id="pushB"></span></div>
   <div id="pushX" style="border-top:1px solid var(--line)" hidden></div>
   <div class="row"><div class="main" data-act="calsheet"><div class="t">تقويم الموبايل <span class="tag">بدون نت</span></div><div class="s">المصاريف الثابتة بتقويمك</div></div><button class="chip" type="button" data-act="calsheet">إضافة</button></div>
  </div>
  <h2>رمز دعوة البيت</h2>
  <div class="card" style="padding:14px"><div class="code">${esc(h.code||'—')}</div><div class="note" style="margin-top:6px">الطرف الثاني يسوي حساب، ويختار "عندي رمز دعوة"</div>
  ${members.length?`<div class="note">أفراد البيت: ${esc(members.join('، '))}</div>`:''}</div>
  <h2>الحساب</h2>
  <div class="card"><div class="row"><div class="main"><div class="t">${esc(m.myName||'')}</div><div class="s" style="direction:ltr;text-align:right">${esc(m.email||'')}</div></div><button class="x" type="button" data-act="logout">خروج</button></div></div>
  <h2>التصفير</h2>
  <div class="card">${undoRow()}<div class="row" data-act="reset"><div class="main"><div class="t">تصفير الميزانية أو التطبيق</div></div><span class="go" style="color:var(--mute)">‹</span></div></div>
  <div class="note">النسخة ${esc(window.BAYITANA_VERSION||'')}${NATIVE?' · تطبيق أندرويد':''}${newApp?` · <a href="${esc(newApp.apk)}" target="_blank" style="color:var(--teal);font-weight:700">نزّل النسخة الجديدة</a>`:''}</div>`;
  paintPush();
}
/* ----- التصفير: نسخة كاملة تنحفظ ٢٤ ساعة قبل المسح. المذكرة الخاصة تنحفظ على هذا الجهاز بس ----- */
const RKIND={month:'مصروف هذا الشهر',budget:'الميزانية كلها',app:'التطبيق كله'};
const APPCOLS=['ob','tx','tasks','shop','req','staples','plan','routine','shoplog','kids','items','nudge','notif','cycles','savings','note'];
function resetPlan(kind){
  const del=[],upd=[],what=[],strip=({id,...d})=>d,D=(c,xs)=>{for(const x of xs)del.push([c,x.id,strip(x)])},W=(n,t)=>{if(n)what.push(`${t}: ${n}`)};
  if(kind==='month'){
    const tx=txOf(curCyc()).filter(t=>t.type!=='income'),ids=new Set(tx.map(t=>t.id));D('tx',tx);
    for(const o of S.ob){const p=o.paid||{},ks=Object.keys(p).filter(k=>ids.has(p[k]));if(ks.length)upd.push(['ob',o.id,strip(o),{paid:Object.fromEntries(ks.map(k=>[k,null]))}])}
    for(const i of S.items)if(i.tx&&ids.has(i.tx))upd.push(['items',i.id,strip(i),{tx:null}]);
    for(const l of S.shoplog)if(l.tx&&ids.has(l.tx))upd.push(['shoplog',l.id,strip(l),{tx:null}]);
    upd.push(['settings','main',S.settings||{},{lateFrom:ymd(new Date())}]);
    W(tx.length,'مصاريف مسجّلة');what.push('المجموع: '+fmt(sum(tx,t=>t.amount)));
    return{del,upd,what,keep:'الدخل والمصاريف الثابتة يبقون، والثابتة ترجع "غير مدفوعة".'};
  }
  const sm=S.settings||{},hasSet=Object.keys(sm).length>0;
  if(kind==='budget'){
    D('tx',S.tx);D('ob',S.ob);D('plan',S.plan);D('cycles',S.cycles);D('savings',S.savings);
    if(hasSet)upd.push(['settings','main',sm,{incomes:null,yearGoal:null,budget:null}]);
    for(const i of S.items)if(i.tx)upd.push(['items',i.id,strip(i),{tx:null}]);
    for(const l of S.shoplog)if(l.tx)upd.push(['shoplog',l.id,strip(l),{tx:null}]);
  }else{
    for(const c of APPCOLS)D(c,S[c]||[]);
    if(hasSet)del.push(['settings','main',sm]);if((S.weekDoc||{}).sent)del.push(['settings','week',S.weekDoc]);if(Object.keys(S.car||{}).length)del.push(['settings','car',S.car]);
  }
  W(S.tx.length,'مصاريف مسجّلة');if((sm.incomes||[]).length)what.push('الدخل');if(+sm.yearGoal)what.push('هدف الادخار');
  W(S.ob.length,'مصاريف ثابتة وأقساط');W(S.plan.length,'المسواق المعتاد');W(S.savings.length,'الادخار المسجّل');W(S.cycles.filter(c=>c.closed).length,'أشهر سابقة');
  if(kind==='budget')return{del,upd,what,keep:'المسواق والأسعار والبيت والأطفال ما تتغير.'};
  W(pendingReq().length,'المسواق بالانتظار');W(S.shoplog.length,'قوائم سابقة');W(S.staples.length,'أسعار وأغراض معدّلة');W(S.items.length,'إصلاحات واحتياجات وملاحظات');W(S.routine.length,'الروتين');W(S.kids.length,'الأطفال');W(S.note.length,'مذكرتك');if(S.car&&S.car.model)what.push('بيانات السيارة');
  return{del,upd,what,keep:'الحسابات ورمز الدعوة ومذكرة الطرف الثاني تبقى.'};
}
const lastReset=()=>{const u=S.undo.find(x=>x.id==='last');return u&&Date.now()-u.ts<864e5?u:null};
function undoRow(){const u=lastReset();return u?`<div class="row"><div class="main"><div class="t">انصفّر: ${esc(RKIND[u.kind]||'')}</div><div class="s">${esc(u.who||'')} ${esc(timeAgo(u.ts))}</div></div><button class="chip pay" type="button" data-act="resetundo">تراجع</button></div>`:''}
function resetSheet(){
  sheetKind='reset';sheetId='r';
  showSheet(`<h3>شنو تصفّر؟</h3><div class="card">${Object.entries(RKIND).map(([k,n])=>`<div class="row" data-act="resetpick" data-v="${k}"><div class="main"><div class="t">${n}</div></div><span class="go" style="color:var(--mute)">‹</span></div>`).join('')}</div>`);
}
function resetConfirm(kind){
  const p=resetPlan(kind);sheetKind='reset2';sheetId=kind;
  if(!p.del.length&&!p.upd.length){showSheet(`<h3>تصفير ${esc(RKIND[kind])}</h3><p>ماكو شي حتى ينمسح.</p>`);return}
  showSheet(`<h3>تصفير ${esc(RKIND[kind])}</h3><div class="card">${p.what.map(w=>`<div class="row" style="min-height:44px"><div class="main">${esc(w)}</div></div>`).join('')}</div>
  <p style="margin:12px 0">ينمسح من الموبايلين. ${esc(p.keep)} تكدر تتراجع خلال 24 ساعة من الإعدادات.${lastReset()?' والتصفير السابق بعدها ما يرجع.':''}</p>
  ${fld('fWord','اكتب كلمة تصفير حتى تتأكد','','autocomplete="off"')}
  <div class="acts"><button class="btn dngb" id="rGo" disabled>صفّر</button><button class="btn ghost" type="button" data-act="close">لا</button></div>`,async()=>{if(g('#fWord')==='تصفير'){closeSheet();await doReset(kind)}});
  $('#fWord').addEventListener('input',()=>{$('#rGo').disabled=g('#fWord')!=='تصفير'});
}
async function doReset(kind){
  const p=resetPlan(kind),all=[...p.del,...p.upd],ts=Date.now();
  const mine=all.filter(r=>r[0]==='note'),shared=all.filter(r=>r[0]!=='note').map(([c,i,d])=>({c,i,d}));
  LS.set('undonotes',JSON.stringify({ts,recs:mine.map(([c,i,d])=>({c,i,d}))}));
  if(!await write(()=>db.collection('undo').doc('last').set({ts,kind,who:me(),by:S.uid||'',recs:shared})))return;
  for(const[c,i]of p.del)await write(()=>db.collection(c).doc(i).delete());
  for(const[c,i,,u]of p.upd)await write(()=>db.collection(c).doc(i).update(u));
  lnSig='';go('home');toast('تصفّر ✓',undoReset);
}
async function undoReset(){
  const u=lastReset();if(!u)return;
  let notes=[];try{const n=JSON.parse(LS.get('undonotes')||'null');if(n&&n.ts===u.ts)notes=n.recs}catch(e){}
  for(const r of[...(u.recs||[]),...notes])await write(()=>db.collection(r.c).doc(r.i).set(r.d));
  await write(()=>db.collection('undo').doc('last').delete());LS.set('undonotes','');
  lnSig='';if(sheetKind==='settings')setTimeout(paintSettings,60);toast('رجع كل شي ✓');
}
// بعد ٢٤ ساعة تنمسح النسخة نهائياً
function purgeUndo(){for(const u of S.undo)if(Date.now()-u.ts>=864e5){write(()=>db.collection('undo').doc(u.id).delete());LS.set('undonotes','')}}
const isIOS=()=>/iPhone|iPad|iPod/.test(navigator.userAgent)||(navigator.platform==='MacIntel'&&navigator.maxTouchPoints>1);
const standalone=()=>matchMedia('(display-mode: standalone)').matches||navigator.standalone===true;
async function paintPush(){
  const sEl=$('#pushS'),bEl=$('#pushB');if(!sEl)return;
  if(NATIVE){let p={};try{p=await LN.checkPermissions()}catch(e){}
    if(p.display==='granted'){sEl.textContent='مفعّلة ✓';bEl.innerHTML='<button class="chip" type="button" data-act="ntest">تجربة</button>'}
    else{sEl.textContent='الإشعارات مو مفعّلة لهذا التطبيق.';bEl.innerHTML='<button class="chip pay" type="button" data-act="ntest">فعّل</button>'}
    const X=$('#pushX'),honor=/honor|huawei/.test(batBrand),oem=honor||/xiaomi|redmi|poco|oppo|realme|vivo|oneplus|samsung/.test(batBrand);
    let last='';try{const r=await BR.dispatchEvent({label:'com.bayitana.check',event:'status',details:{}});last=r&&r.since?timeAgo(+new Date(r.since)):'بعده ما صار'}catch(e){}
    const xr=(t,s,b)=>`<div class="row"><div class="main"><div class="t">${t}</div><div class="s">${s}</div></div>${b}</div>`;
    let hs=[];try{if(navigator.onLine)hs=await Store.pushMembers()}catch(e){}
    const PT={ok:'مفعّل ✓',wait:'ينتظر نت',fail:'ما تفعّل، اضغط تجربة'};
    if(X&&X.isConnected){X.innerHTML=(PU?xr('يوصل والتطبيق مسدود',PT[pushSt]||'…',''):'')+hs.filter(m=>m.id!==S.uid).map(m=>xr('موبايل '+esc(m.name||'الطرف الثاني'),m.on?'توصله الإشعارات ✓':'بعده ما يستلم: خلي ينصب النسخة الجديدة ويفتحها مرة','')).join('')+(BAT?xr('الشغل بالخلفية',batOff?'البطارية توقّف الإشعارات':'مسموح ✓',batOff?'<button class="chip pay" type="button" data-act="batreq">اسمح</button>':''):'')
      +(BAT&&oem?xr('التشغيل التلقائي',honor?'افتح "بيتنا"، طفّي الإدارة التلقائية وفعّل الثلاثة':'فعّل "بيتنا" من القائمة','<button class="chip" type="button" data-act="batopen">افتح</button>'):'')
      +(last?xr('آخر فحص بالخلفية',esc(last),''):'');X.hidden=!X.innerHTML}
    const cr=document.querySelector('[data-act=calsheet]');if(cr){const row=cr.closest('.row');if(row)row.remove()}
    return}
  const st=await Store.pushState();
  let t='',b='';
  if(st==='unsupported')t=isIOS()&&!standalone()?'على الآيفون: أضف التطبيق للشاشة الرئيسية (زر المشاركة ← إضافة إلى الشاشة الرئيسية) وافتحه من الأيقونة، بعدها فعّل الإشعارات من هنا.':'هذا المتصفح ما يدعم الإشعارات. جرّب Chrome على الأندرويد.';
  else if(st==='denied')t='الإشعارات مرفوضة. فعّلها من إعدادات الموبايل لهذا التطبيق ثم ارجع هنا.';
  else if(st==='on'){t='مفعّلة ✓';b='<button class="chip" type="button" data-act="pushtest">تجربة</button> <button class="x" type="button" data-act="pushoff">إيقاف</button>'}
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
  if(!url){showSheet(`<h3>تقويم الموبايل</h3><p class="note" style="text-align:start">لازم تتزامن مرة وحدة بالنت أولاً. افتح التطبيق وانت متصل وجرّب مرة ثانية.</p>`);return}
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
  <p class="note">لا تشارك هذا الرابط إلا ويا أهل البيت.</p>`);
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
  const now=curCyc(),months=[shiftMonth(now,-2),shiftMonth(now,-1),now];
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
  <div class="acts"><button class="btn">انسخ السؤال</button></div>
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
  if(a==='nudge'){el.disabled=true;await nudge();el.disabled=false;return}
  if(a==='sendlist'){el.disabled=true;await sendList();return}
  if(a==='bopen'){S.bOpen=S.bOpen===el.dataset.v?null:el.dataset.v;render();return}
  if(a==='tips'){tipsSheet();return}
  if(a==='how'){howSheet();return}
  if(a==='savesheet'){savingSheet();return}
  if(a==='gopen'){const v=el.dataset.v;S.gOpen=S.gOpen===v?null:v;render();return}
  if(a==='instsheet'){instSheet();return}
  if(a==='logcost'){costSheet(el.dataset.id);return}
  if(a==='nopen'){const v=el.dataset.v;if(v==='bought')go('archive');else openFrom(v);return}
  if(a==='weeksheet'){weekSheet();return}
  if(a==='weektog'){const c=weekCfg();await write(()=>db.doc('settings/main').update({week:{amt:+c.amt||100000,off:!c.off}}));toast(c.off?'التنبيه اشتغل ✓':'التنبيه توقّف');if(c.off)checkWeek();return}
  if(a==='boughtlist'){boughtSheet();return}
  if(a==='spendlist'){closeSheet();go('spend');return}
  if(a==='startmonth'){startSheet();return}
  if(a==='pastmonth'){go('spend');S.month=el.dataset.v;render();return}
  if(a==='logdel'){logDelSheet(el.dataset.v);return}
  if(a==='postpone'){postponeSheet(el.dataset.id);return}
  if(a==='postponeto'){const id=sheetId;closeSheet();await write(()=>db.collection('items').doc(id).update({due:plusDays(+el.dataset.v),dueFrom:ymd(new Date())}));toast('تأجّلت ✓');return}
  if(a==='spendq'){spendSheet();return}
  if(a==='price'){priceSheet(el.dataset.v);return}
  if(a==='pricereset'){const st=S.staples.find(x=>x.title===sheetId);closeSheet();if(st)await write(()=>db.collection('staples').doc(st.id).update({price:''}));return}
  if(a==='newkid'){kidSheet();return}
  if(a==='editkid'){kidSheet(el.dataset.id);return}
  if(a==='calm'){S.calM=shiftMonth(S.calM,+el.dataset.v);S.calD=S.calM+'-01';render();return}
  if(a==='cald'){S.calD=el.dataset.v;render();return}
  if(a==='remtoggle'){el.hidden=true;$('#remW').hidden=false;const i=$('#fRem');if(!i.value){if(i.type==='time')i.value='09:00';else{const d=new Date(Date.now()+3600e3);d.setMinutes(0);i.value=ymd(d)+'T'+pad(d.getHours())+':00'}}i.focus();return}
  if(a==='remclear'){$('#fRem').value='';$('#remW').hidden=true;const b=document.querySelector('[data-act="remtoggle"]');if(b)b.hidden=false;return}
  if(a==='back'){goBack();return}
  if(a==='incomes'){incomesSheet();return}
  if(a==='addinc'){const box=$('#incRows'),i=box.children.length;box.insertAdjacentHTML('beforeend',`<div class="two" data-inc="${i}">${fld('iName'+i,'المصدر','')}${fld('iAmt'+i,'المبلغ الشهري (دينار)','','inputmode="numeric"')}</div>`);return}
  if(a==='goal'){goalSheet();return}
  if(a==='newyearly'){S.obPreset='yearly';openSheet('ob');S.obPreset=null;return}
  if(a==='shopdone'){shopDoneSheet();return}
  if(a==='reqcancel'){el.disabled=true;await cancelReqs(S.req.filter(x=>x.id===el.dataset.id));return}
  if(a==='cancelall'){cancelAllSheet();return}
  if(a==='cseen'){for(const r of cancelledForMe())await write(()=>db.collection('req').doc(r.id).update({cseen:true}));return}
  if(a==='flex'){flexSheet(el.dataset.v);return}
  if(a==='payday'){paydaySheet();return}
  if(a==='shoprem'){shopRemSheet();return}
  if(a==='clearlate'){el.disabled=true;await clearLate();const b=$('#lateB');if(b)b.remove();toast('انشال المتأخر ✓');return}
  if(a==='paylate'){paySheet(el.dataset.id);return}
  if(a==='paykeys'){const id=sheetId,ks=el.dataset.k.split(',');closeSheet();for(const k of ks)await pay(id,k,ks.length>1);if(ks.length>1){const o=S.ob.find(x=>x.id===id);if(o)tell(`دُفع ${o.name} · ${fmt(o.amount*ks.length)} — ${me()}`)}toast('اندفع ✓');return}
  if(a==='payskip'){const id=sheetId,ks=el.dataset.k.split(',');closeSheet();await write(()=>db.collection('ob').doc(id).update({paid:Object.fromEntries(ks.map(k=>[k,'skip']))}));toast('انشال المتأخر ✓');return}
  if(a==='batreq'){try{await BAT.request()}catch(e){}setTimeout(checkBat,1500);return}
  if(a==='batopen'){try{await BAT.openLaunch()}catch(e){}return}
  if(a==='fixedgo'){closeSheet();go('fixed');return}
  if(a==='food'){foodSheet();return}
  if(a==='foodunpay'){const i=el.dataset.id,k=el.dataset.k;closeSheet();await unpay(i,k);toast('انشالت الدفعة ✓');return}
  if(a==='flexnew'){flexNewSheet();return}
  if(a==='flexdel'){const n=el.dataset.v,old=flexList();closeSheet();await setFlex(old.filter(x=>x!==n));toast(`انشالت خانة ${fnm(n)}`,()=>setFlex(old));return}
  if(a==='almore'){S.alOpen=true;render();return}
  if(a==='undo'){const f=undoFn;undoFn=null;hideToast();if(f)await f();return}
  if(a==='atab'){S.aTab=el.dataset.v;render();return}
  if(a==='item'){itemSheet(el.dataset.v);return}
  if(a==='sgadd'){el.disabled=true;const x=itemStats().find(i=>i.key===el.dataset.v);if(x)await addReq(x.key,x.last.qty||'',x.cat);return}
  if(a==='sghide'){LS.set('sghide',ymd(new Date()));render();return}
  if(a==='got'){el.disabled=true;await write(()=>db.collection('shoplog').doc(el.dataset.id).update({got:Date.now()}));toast('وصلت ✓');return}
  if(a==='reset'){resetSheet();return}
  if(a==='resetpick'){resetConfirm(el.dataset.v);return}
  if(a==='resetundo'){el.disabled=true;await undoReset();return}
  if(a==='logview'){logSheet(el.dataset.id);return}
  if(a==='logrepeat'){const x=S.shoplog.find(y=>y.id===el.dataset.id);closeSheet();if(x){const have=new Set(pendingReq().filter(r=>!r.done).map(r=>r.title));for(const i of x.items||[]){const t=i.title||i;if(have.has(t))continue;const st=S.staples.find(y=>y.title===t);await write(()=>db.collection('req').add({title:t,qty:i.qty||'',list:'week',staple:st?st.id:null,done:false,ts:Date.now(),by:S.uid||''}))}go('shop')}return}
  if(a==='rtoggle'){popId=el.dataset.id;const r=S.routine.find(x=>x.id===el.dataset.id);if(r)await write(()=>db.collection('routine').doc(r.id).update({doneAt:rDone(r)?0:Date.now()}));return}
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
  else if(a==='reqtoggle'){popId=el.dataset.id;const r=S.req.find(x=>x.id===el.dataset.id);if(r){el.disabled=true;await reqToggle(r)}}
  else if(a==='reqclose')reqCloseSheet(S.reqList,false);
  else if(a==='addstaple'){const x=S.staples.find(y=>y.id===el.dataset.id);if(x){const l='week';await write(()=>db.collection('req').add({title:x.title,qty:'',list:l,staple:x.id,done:false,ts:Date.now(),by:S.uid||''}));}}
  else if(a==='role'){await write(()=>db.collection('profiles').doc(S.uid).set({role:el.dataset.v,name:Store.meta.myName||''}));if(sheetKind==='settings')setTimeout(paintSettings,60)}
  else if(a==='pushon'||a==='pushoff'||a==='pushtest')pushAct(a,el);
  else if(a==='ntest'){const r=await nativeTest();const sEl=$('#pushS');if(sEl)sEl.textContent=r==='push'?'سد التطبيق هسه، يوصلك إشعار بعد 20 ثانية.':r==='ok'?'اقفل الشاشة هسه، لازم يوصلك إشعار بعد دقيقة.':r==='denied'?'ما تم السماح. فعّلها من إعدادات الموبايل ← التطبيقات ← بيتنا ← الإشعارات.':r}
  else if(a==='calsheet')calSheet();
  else if(a==='calcopy')calCopy();
  else if(a==='pay'){el.disabled=true;await pay(el.dataset.id,el.dataset.k)}
  else if(a==='unpay'){el.disabled=true;await unpay(el.dataset.id,el.dataset.k)}
  else if(a==='budget')budget();
  else if(a==='toggle'){const k=el.dataset.kind,t=S[k].find(x=>x.id===el.dataset.id);if(t)await write(()=>db.collection(k).doc(t.id).update({done:!t.done,dts:Date.now()}))}
  else if(a==='itoggle'){popId=el.dataset.id;const i=S.items.find(x=>x.id===el.dataset.id);if(i){el.disabled=true;await itoggle(i)}}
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
  const dq=e.target.closest('#dueSeg .dchip');if(dq){for(const b of dq.parentNode.children)b.classList.toggle('on',b===dq);const d=$('#fDue');d.hidden=dq.dataset.k!=='d';if(!d.hidden&&!d.value)d.value=plusDays(7)}
  const qc=e.target.closest('#qCat .dchip');if(qc){for(const b of qc.parentNode.children)b.classList.toggle('on',b===qc)}
  const o=e.target.closest('#obSeg button');if(o){obKind=o.dataset.k;for(const b of o.parentNode.children)b.classList.toggle('on',b===o);$('#fDayW').hidden=obKind==='once';$('#fEnvW').hidden=obKind!=='monthly';$('#fDateW').hidden=obKind!=='once';$('#fMonW').hidden=obKind!=='yearly'}
});
$('#fab').onclick=()=>quickSheet();
for(const[f,i,k]of[['#qTask','#qTaskIn','tasks']])$(f).addEventListener('submit',async e=>{e.preventDefault();const v=$(i).value.trim();if(!v)return;$(i).value='';await write(()=>db.collection(k).add({title:v,done:false,ts:Date.now(),by:S.uid||''}));tell(k==='shop'?`للتسوق: ${v} — ${me()}`:`مهمة جديدة: ${v} — ${me()}`)});
document.addEventListener('submit',async e=>{
  if(e.target.id==='shopForm'){e.preventDefault();const i=$('#shopIn'),v=i.value.trim();if(!v)return;i.value='';for(const x of splitShop(v))await addReq(x.title,x.qty);if(S.screen!=='shop')toast('انضاف للمسواق ✓');setTimeout(()=>$('#shopIn')&&$('#shopIn').focus(),30)}
  else if(e.target.id==='reqForm'){e.preventDefault();const i=$('#reqIn'),v=i.value.trim();if(!v)return;const l=S.reqList;await write(()=>db.collection('req').add({title:v,qty:'',list:l,done:false,ts:Date.now(),by:S.uid||''}));tell(`${RL[l].full}: ${v} — ${me()}`);setTimeout(()=>$('#reqIn')&&$('#reqIn').focus(),30)}
  else if(e.target.classList.contains('secForm')&&e.target.dataset.staple){e.preventDefault();const l=e.target.dataset.staple,i=e.target.querySelector('input'),v=i.value.trim();if(!v)return;await write(()=>db.collection('staples').add({title:v,list:l,price:'',unit:'',link:'',ts:Date.now()}));setTimeout(()=>{const f=document.querySelector(`.secForm[data-staple="${l}"] input`);f&&f.focus()},30)}
  else if(e.target.classList.contains('secForm2')){e.preventDefault();const i=e.target.querySelector('input'),v=i.value.trim();if(!v)return;i.value='';await write(()=>db.collection('items').add({sec:e.target.dataset.sec,title:v,note:'',done:false,ts:Date.now(),by:S.uid||''}));setTimeout(()=>{const f=document.querySelector('.secForm2 input');f&&f.focus()},30)}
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
function gateShell(inner){gate.innerHTML=`<div class="ghead gut">${WARM?BayArt.scene():''}<h1>بيتنا</h1></div><div class="gbody gut">${inner}</div>`;gate.hidden=false;$('#app').hidden=true}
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
  if(up)setTimeout(()=>{const e=$('#aEmail');if(e&&!f.contains(document.activeElement))e.focus()},50);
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
const SCR={notif:'الإشعارات',needs:'احتياجات المنزل الكمالية',home:'بيتنا',budget:'الميزانية',shop:'المسواق',husb:'الزوج',wife:'الزوجة',kids:'الأطفال',archive:'المسواق السابق',spend:'اللي انصرف',fixed:'المصاريف الثابتة',plan:'المسواق المعتاد بالشهر',prices:'الأسعار',cal:'الرزنامة',notes:'مذكرتي'};
const SCR_BACK={archive:'shop',plan:'shop',prices:'shop',spend:'budget',fixed:'budget'};
const pendingReq=()=>S.req.filter(r=>!r.archived);
const sum=(a,f)=>a.reduce((x,y)=>x+(+f(y)||0),0);
const ICON={needs:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 11V8a3 3 0 0 1 3-3h8a3 3 0 0 1 3 3v3"/><path d="M3 13a2 2 0 0 1 4 0v2h10v-2a2 2 0 0 1 4 0v5H3z"/><path d="M6 18v2M18 18v2"/></svg>',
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
/* ----- الشهر المالي: يبدي باليوم اللي يختاروه (الأساس ٢٨، يوم الراتب) -----
 * إذا اليوم بعد ١٥: شهر k يبدي من الشهر اللي قبله (٢٨ ك١ = كانون الثاني)، وإذا ١٥ أو قبل: يبدي بنفس الشهر */
const CYC0='2026-12'; // أول شهر مالي، ما نطلب تحديده لأن التطبيق بدا بنصّه
let pdTry=0; // للمعاينة قبل الحفظ
const payday=()=>pdTry||+S.settings.payday||28;
const cycDoc=k=>S.cycles.find(c=>c.id===k);
const cycDflt=k=>{const d=payday();return ymd(dueIn(d>15?shiftMonth(k,-1):k,d))};
const cycStart=k=>(cycDoc(k)||{}).start||cycDflt(k);
const cycEnd=k=>{const d=pd(cycStart(shiftMonth(k,1)));d.setDate(d.getDate()-1);return ymd(d)};
const cycRange=k=>`${dlabel(cycStart(k))} – ${dlabel(cycEnd(k))}`;
function curCyc(){const t=ymd(new Date()),k=t.slice(0,7),n=shiftMonth(k,1);return t>=cycStart(n)?n:t>=cycStart(k)?k:shiftMonth(k,-1)}
// مواعيد الالتزام داخل الشهر المالي (ممكن تكون بشهرين تقويميين)
const occC=(o,k)=>{const a=cycStart(k),b=cycEnd(k);return(o.kind==='once'?occ(o,(o.date||'').slice(0,7)):[shiftMonth(k,-1),k,shiftMonth(k,1)].flatMap(m=>occ(o,m))).filter(x=>{const d=ymd(x.d);return d>=a&&d<=b})};
// الشهر اللي ينتظر تحديد ميزانيته: الحالي إذا بعده ما انبدا، أو الجاي إذا باچر أول يوم بيه (الراتب نزل قبل بيوم)
function needStart(){
  const k=curCyc();if(k>CYC0&&!cycDoc(k))return k;
  const n=shiftMonth(k,1),t=today();
  return n>CYC0&&!cycDoc(n)&&cycEnd(k)===ymd(t)?n:null;
}
/* ----- المصاريف الشهرية اللي ما اندفعت: تندمج ويا الشهر الجديد ----- */
const isMonthly=o=>o.kind!=='yearly'&&o.kind!=='once';
const oldOcc=(o,k)=>{if(!isMonthly(o))return[];const a=cycStart(k),e=shiftMonth(k,1),out=[];let m=(o.start||(o.ts?ymd(new Date(o.ts)):a)).slice(0,7);for(let i=0;i<24&&m<=e;i++,m=shiftMonth(m,1))for(const x of occ(o,m))if(ymd(x.d)<a&&ymd(x.d)>=(S.settings.lateFrom||''))out.push(x);return out};
const arrears=(o,k=curCyc())=>oldOcc(o,k).filter(x=>!isPaid(o,x.k));
const owed=(o,k=curCyc())=>[...arrears(o,k),...occC(o,k).filter(x=>!isPaid(o,x.k))]; // المتأخر + دفعة هذا الشهر
// ما مسجّل دفعها بالأشهر السابقة، بس هي مدفوعة: تنشال من هذا الشهر كلها مرة وحدة
async function clearLate(){const k=needStart()||curCyc(),L=S.ob.map(o=>[o,arrears(o,k)]).filter(x=>x[1].length);for(const[o,A]of L)await write(()=>db.collection('ob').doc(o.id).update({paid:Object.fromEntries(A.map(x=>[x.k,'skip']))}));lnSig='';return L.length}
const dbl=n=>n===2?'دبل':n<=10?`${n} أشهر`:`${n} شهر`;
const mNames=xs=>xs.map(x=>MONTHS[+x.k.slice(5)-1]).join(' و');
const short=n=>{n=Math.round(+n||0);const a=Math.abs(n),s=n<0?'−':'';return s+(a>=1e6?String(+(a/1e6).toFixed(2))+' مليون':a>=1000?Math.round(a/1000)+' ألف':String(a))};
const isShopTx=t=>!!t.req||t.cat==='أكل وبقالة';
const savedYear=()=>{const y=curCyc().slice(0,4);return sum(S.savings.filter(x=>(x.into||'').slice(0,4)===y),x=>x.amount)};
// الأقساط: السنوية، وأي مصروف تصنيفه قسط (مثل قسط مدرسة)
const isInst=t=>!t.ob&&/قسط|[أا]قساط/.test((t.cat||'')+(t.cat&&t.cat!=='أخرى'?'':' '+(t.note||'')));
const obOf=t=>t.ob?S.ob.find(x=>x.id===t.ob):null;
// المصاريف الجارية: كل شي مو ثابت ولا قسط (مسواق، مطاعم، طلعات، كماليات البيت…)
const isRun=t=>{if(t.type==='income')return false;if(t.ob){const o=obOf(t);return!!o&&isEnv(o)}return!isInst(t)};
const instTx=k=>txOf(k).filter(t=>t.type!=='income'&&isInst(t));
function budgetCalc(k=curCyc()){
  const c=cycDoc(k)||{},isYr=t=>{const o=obOf(t);return!!o&&o.kind==='yearly'},all=txOf(k).filter(t=>t.type!=='income'),spent=sum(all.filter(t=>!isYr(t)),t=>t.amount);
  const run=sum(all.filter(isRun),t=>t.amount),instPaid=sum(instTx(k),t=>t.amount);
  const incomes=Array.isArray(S.settings.incomes)?S.settings.incomes:[],goal=+S.settings.yearGoal||0,inst=sum(S.ob.filter(o=>o.kind==='yearly'),o=>o.amount),fixedOb=S.ob.filter(o=>isMonthly(o)&&!isEnv(o));
  const txIds=new Set(all.map(t=>t.id)),unpaid=sum(fixedOb,o=>(+o.amount||0)*owed(o,k).length);
  let income,fixedM,plan=0,instM,saveM;
  if(c.closed)({income,fixedM,instM,saveM}=c);
  else{
    income=sum(incomes,x=>x.amount);
    fixedM=sum(fixedOb,o=>(+o.amount||0)*(Math.max(1,occC(o,k).length)+oldOcc(o,k).filter(x=>!isPaid(o,x.k)||txIds.has(o.paid[x.k])).length))+sum(S.ob.filter(o=>o.kind==='once'&&occC(o,k).length),o=>o.amount);
    instM=inst/12;saveM=c.save!==undefined&&c.save!==''?+c.save:goal/12;
  }
  const sv=income?Math.max(0,saveM||0):0,instAll=(instM||0)+instPaid;
  const limit=income-fixedM-sv-instAll; // حد المصاريف الجارية
  return{k,incomes,income,fixedM,plan,inst,goal,instM,saveM,instAll,spent,sv,run,limit,out:fixedM+sv+instAll+run,remaining:limit-run,surplus:income-fixedM+(c.closed?0:unpaid)-instAll-run};
}
/* ----- حد الأسبوع: من السبت للجمعة، للمصاريف الجارية بس ----- */
const weekCfg=()=>({amt:100000,off:false,...(S.settings.week||{})});
const weekStart=()=>ymd(new Date(periodStart('week')));
const weekTx=()=>{const a=weekStart(),e=pd(a);e.setDate(e.getDate()+6);const z=ymd(e);return S.tx.filter(t=>isRun(t)&&(t.date||'')>=a&&(t.date||'')<=z)};
const weekRun=()=>sum(weekTx(),t=>t.amount);
const weekOver=()=>{const c=weekCfg(),r=weekRun();return!c.off&&+c.amt>0&&r>c.amt?{run:r,amt:+c.amt}:null};
// أول ما نعبر الحد: إشعار للطرف الثاني وإشعار على هذا الجهاز، مرة وحدة بالأسبوع
let wkT=null;
function checkWeek(){clearTimeout(wkT);wkT=setTimeout(async()=>{
  const o=S.weekReady&&S.loaded?weekOver():null,ws=weekStart();if(!o||(S.weekDoc||{}).sent===ws)return;
  const last=weekTx().sort((a,b)=>(b.ts||0)-(a.ts||0))[0]||{};
  if(last.by&&last.by!==S.uid&&Date.now()-(last.ts||0)<6e5)return; // الجهاز اللي سجّل هو اللي يبعث
  const text=`⚠️ عبرنا حد الأسبوع: صرفنا ${fmt(o.run)} من ${fmt(o.amt)}`;
  await write(()=>db.doc('settings/week').set({sent:ws,ts:Date.now(),by:S.uid||''}));
  tell(text);toast(`عبرتوا حد الأسبوع ${short(o.amt)}`);
  if(LN)try{await LN.schedule({notifications:[{id:220010,title:'بيتنا',body:text,channelId:CH,smallIcon:'ic_stat_notify',extra:{kind:'budget'},schedule:{at:new Date(Date.now()+3000),allowWhileIdle:true}}]})}catch(e){}
},1500)}
function weekSheet(){
  const c=weekCfg();sheetKind='week';sheetId='w';
  showSheet(`<h3>حد الأسبوع</h3><div class="how">${kv('صرفتوا هذا الأسبوع',esc(fmt(weekRun())))}</div>${fld('fWk','ننبهكم إذا عبرتوا (دينار)',comma(c.amt),'inputmode="numeric"')}
  <div class="note" style="text-align:start;margin:-4px 0 10px">من السبت للجمعة، للمصاريف الجارية بس.</div><div class="acts"><button class="btn">حفظ</button></div>`,async()=>{const a=num(g('#fWk'));if(!a)return mark('#fWk');closeSheet();await write(()=>db.doc('settings/main').update({week:{amt:a,off:false}}));checkWeek()});
}
/* تنبيه تجاوز الميزانية: سطر واحد، والحلول تنفتح من تدوس عليه */
function budgetTips(){
  const m=txOf(curCyc()).filter(isRun);const tot=sum(m,x=>x.amount);if(!tot)return['أجّلوا أي شراء مو ضروري للشهر الجاي.'];
  const by={};for(const x of m){const c=x.cat||'أخرى';by[c]=(by[c]||0)+(+x.amount||0)}
  const tips=[];
  for(const[c,v]of Object.entries(by).sort((a,b)=>b[1]-a[1]).slice(0,2)){const p=Math.round(v/tot*100);
    if(c==='مطاعم')tips.push(`الأكل برا ${p}٪ من صرفكم (${fmt(v)}). إذا تخلّوه مرة بالأسبوع توفرون تقريباً ${fmt(v/2)}.`);
    else if(c==='أكل وبقالة')tips.push(`المسواق ${p}٪ من الصرف. اشتروا من القائمة بس، والأرخص بهالموسم: ${cheapest()}.`);
    else if(c==='ترفيه وطلعات')tips.push(`الطلعات ${p}٪ (${fmt(v)}). حددوا إلها مبلغ ثابت بالأسبوع.`);
    else if(c==='وقود ومواصلات'||c==='السيارة')tips.push(`المواصلات والسيارة ${p}٪ (${fmt(v)}). جمّعوا المشاوير بطلعة وحدة.`);
    else tips.push(`${c} ${p}٪ من صرفكم (${fmt(v)}). راجعوه إذا تكدرون تقللونه.`)}
  tips.push('أجّلوا أي شراء مو ضروري للشهر الجاي.');
  return tips;
}
function budgetAlert(){
  const b=budgetCalc();if(!b.income||!b.run||b.limit<=0)return null;
  const len=Math.round((pd(cycEnd(b.k))-pd(cycStart(b.k)))/864e5)+1,left=daysTo(pd(cycEnd(b.k))),day=len-left,pct=b.run/b.limit;
  if(pct>1)return{lvl:2,text:`عبرتوا حد المصاريف الجارية بـ ${short(b.run-b.limit)}`,tips:budgetTips()};
  if((pct>=.8&&left>=5)||(day>=7&&pct>=.5&&pct>day/len*1.25))return{lvl:1,text:`صرفتوا ${Math.round(pct*100)}٪ من الجارية وباقي ${left} يوم`,tips:budgetTips()};
  return null;
}
// وين راحت: المدفوع فعلاً من بداية الشهر المالي، والأكبر أول
function howSheet(){
  const b=budgetCalc(),by={};sheetKind='how';sheetId='h';
  const add=(n,v)=>{if(+v)by[n]=(by[n]||0)+ +v},tx=txOf(b.k).filter(t=>t.type!=='income');
  for(const t of tx)if(isRun(t))add(isShopTx(t)||t.ob?'المسواق':QNAME[t.cat]||t.cat||'أخرى',t.amount);
  add('المصاريف الثابتة',b.fixedM);add('الأقساط',b.instAll);add('الادخار',b.sv);
  const L=Object.entries(by).sort((x,y)=>y[1]-x[1]);
  showSheet(`<h3>وين راحت؟</h3><div class="note" style="text-align:start;margin:-10px 0 8px">${esc(cycRange(b.k))}</div><div class="how">${L.map(([n,v])=>kv(esc(n),esc(fmt(v)))).join('')}<div class="kv tot"><span>صرفت</span><b>${esc(fmt(b.out))}</b></div></div>
  <div class="acts" style="margin-top:14px"><button class="btn ghost" type="button" data-act="spendlist">كل المصاريف بالتفصيل</button></div>`);
}
// شنو اشترينا هذا الشهر: كل شي عدا المصاريف الثابتة والأقساط، والمسواق بأسماء أغراضه
function boughtSheet(){
  const k=curCyc(),a=cycStart(k),z=cycEnd(k),tx=txOf(k).filter(isRun),tot=sum(tx,t=>t.amount),fixed=budgetCalc(k).fixedM;sheetKind='bought';sheetId='b';
  const rows=tx.map(t=>{const l=S.shoplog.find(x=>x.tx===t.id),shop=isShopTx(t),names=l?(l.items||[]).map(i=>i.title||i):Array.isArray(t.items)?t.items:[];
    return{d:t.date||'',ts:t.ts||0,v:fmt(t.amount),t:shop&&names.length?'مسواق':t.note||(shop?'مسواق':fnm(t.cat||'أخرى')),s:names.length?names.join('، '):t.note&&!shop?fnm(t.cat||''):'',act:l?`data-act="logview" data-id="${esc(l.id)}"`:`data-act="edit" data-kind="tx" data-id="${esc(t.id)}"`}});
  // مسواق اكتمل بدون ما تنكتب كلفته: يظهر بالقائمة وما يدخل بالمجموع
  for(const l of S.shoplog)if(!l.tx&&!+l.cost&&l.date>=a&&l.date<=z)rows.push({d:l.date,ts:l.ts||0,v:logSum(l)?fmt(logSum(l)):'أضف الكلفة',nc:1,t:'مسواق',s:(l.items||[]).map(i=>i.title||i).join('، '),act:`data-act="logcost" data-id="${esc(l.id)}"`});
  rows.sort((x,y)=>y.d.localeCompare(x.d)||y.ts-x.ts);const G={};for(const r of rows)(G[r.d]=G[r.d]||[]).push(r);
  showSheet(`<h3>المصاريف الجارية</h3><div class="note" style="text-align:start;margin:-10px 0 8px">${esc(cycRange(k))}</div>
  ${rows.length?`<div class="how"><div class="kv tot" style="border-top:0!important"><span>المجموع</span><b>${esc(fmt(tot))}</b></div></div>${Object.entries(G).map(([d,xs])=>`<div class="day">${esc(dfull(d))}</div><div class="card">${xs.map(r=>`<div class="row" ${r.act}><div class="main"><div class="t">${esc(r.t)}</div>${r.s?`<div class="s">${esc(r.s)}</div>`:''}</div><span class="${r.nc?'nc':'amt'}">${esc(r.v)}</span></div>`).join('')}</div>`).join('')}`:'<p>ماكو مشتريات هذا الشهر.</p>'}
  ${fixed>0?`<button type="button" class="linkrow" data-act="fixedgo"><span>المصاريف الثابتة وحدها</span><span class="amt">${esc(fmt(fixed))}</span></button>`:''}`);
}
const QNAME={'مطاعم':'أكل برا','ترفيه وطلعات':'طلعات وسفر','وقود ومواصلات':'مواصلات'};
function tipsSheet(){
  const al=budgetAlert();if(!al)return;sheetKind='tips';sheetId='t';
  showSheet(`<h3>${esc(al.text)}</h3><div class="card">${al.tips.map(t=>`<div class="row"><div class="main">${esc(t)}</div></div>`).join('')}</div>`);
}
const LS={get:k=>{try{return localStorage.getItem('bay_'+k)}catch(e){return null}},set:(k,v)=>{try{localStorage.setItem('bay_'+k,v)}catch(e){}}};
/* ----- المهلة: خلال شكد لازم تخلص الشغلة ----- */
const DUE_SECS=['h-home','h-repairs','h-car'];
const dueN=i=>daysTo(pd(i.due));
const dueLabel=n=>n===0?'موعدها اليوم':n===1?'باقي يوم':n===2?'باقي يومين':n>0?`باقي ${n} ${n<=10?'أيام':'يوم'}`:n===-1?'متأخر يوم':n===-2?'متأخر يومين':`متأخر ${-n} ${-n<=10?'أيام':'يوم'}`;
const dueItems=()=>S.items.filter(i=>DUE_SECS.includes(i.sec)&&i.due&&!i.done).sort((a,b)=>a.due.localeCompare(b.due));
const plusDays=n=>{const d=today();d.setDate(d.getDate()+n);return ymd(d)};
const DUES=[['','بدون'],['3','3 أيام'],['7','أسبوع'],['30','شهر'],['d','تاريخ']];
const dueField=it=>`<div class="f"><label>خلال شكد لازم تخلص؟</label><div class="days" id="dueSeg">${DUES.map(([k,l])=>`<button type="button" class="dchip${(it.due?'d':'')===k?' on':''}" data-k="${k}">${l}</button>`).join('')}</div><input id="fDue" type="date" aria-label="آخر موعد" value="${esc(it.due||'')}" ${it.due?'':'hidden'}></div>`;
function readDue(old){const k=(document.querySelector('#dueSeg .on')||{dataset:{k:''}}).dataset.k,due=k===''?'':k==='d'?g('#fDue'):plusDays(+k);return{due,dueFrom:!due?'':due===old.due?(old.dueFrom||ymd(new Date())):ymd(new Date())}}
function postponeSheet(id){
  const i=S.items.find(x=>x.id===id);if(!i)return;sheetKind='postpone';sheetId=id;
  showSheet(`<h3>${esc(i.title)}</h3><div class="f"><label>أجّلها</label><div class="two" style="grid-template-columns:repeat(3,1fr)">${DUES.slice(1,4).map(([k,l])=>`<button type="button" class="btn ghost" data-act="postponeto" data-v="${k}">${l}</button>`).join('')}</div></div>`);
}
/* ----- الرئيسية ----- */
function tile(k,line,badge,o={}){return`<button class="tile${o.wide?' wide':''}" data-act="scr" data-v="${k}">${badge?`<i class="bdg${o.late?' red':''}">${badge}</i>`:''}${ICON[k]}<div class="tl"><b>${SCR[k]}</b>${line?`<span>${line}</span>`:''}${o.extra||''}</div></button>`}
const bar=(p,over,calm)=>`<i class="pbar${over?' over':p>=.8&&!calm?' warn':''}"><i style="width:${Math.max(2,Math.min(100,Math.round(p*100)))}%"></i></i>`;
function routineToday(){
  const dow=today().getDay();
  return S.routine.filter(r=>{const m=rMode(r);return m!=='days'||rDays(r).includes(dow)}).map(r=>({...r,isDone:rDone(r)}));
}
function homeAlerts(){
  const out=[],role=myRole(),open=pendingReq().filter(r=>!r.done);
  const ns=role!=='wife'&&needStart();if(ns)out.push(['','💰','نزل الراتب؟ حدد مصاريف الشهر','data-act="startmonth"']);
  const nl=newLogs();if(nl.length)out.push(['','🛍️',`${nl[0].who||''} كمّل المسواق: ${(nl[0].items||[]).slice(0,3).map(i=>i.title).join('، ')}${nl[0].items.length>3?'…':''}`,'data-act="scr" data-v="'+(role==='husband'?'archive':'wife')+'"']);
  if(open.length)out.push(['','🛒',`مسواق بالانتظار: ${open.length} ${open.length===1?'غرض':'أغراض'}`,'data-act="scr" data-v="shop"']);
  if(role!=='wife'){const d=dueItems().filter(i=>dueN(i)<=0);if(d.length)out.push(['red','🔧',`${d[0].title}: ${dueLabel(dueN(d[0]))}${d.length>1?` · و${d.length-1} غيرها`:''}`,'data-act="scr" data-v="husb"'])}
  const fd=food();if(fd&&fd.left<0&&fd.used>fd.cap)out.push(['gold','🛒',`${fd.e.name} زادت ${short(-fd.left)}`,'data-act="food"']);
  const wo=weekOver();if(wo)out.push(['red','⚠️',`عبرتوا حد الأسبوع: ${short(wo.run)} من ${short(wo.amt)}`,'data-act="scr" data-v="budget"']);
  const al=budgetAlert();if(al)out.push([al.lvl===2?'red':'gold','⚠️',al.text,'data-act="tips"']);
  const late=S.ob.filter(o=>arrears(o).length);if(late.length){const o=late[0],n=owed(o).length;out.unshift(['red','💳',`${o.name} ${n>1?`صار ${dbl(n)}: ${short(o.amount*n)}`:`ما اندفع ${mNames(arrears(o))}`}${late.length>1?` · و${late.length-1} غيره`:''}`,late.length>1?'data-act="scr" data-v="fixed"':`data-act="paylate" data-id="${esc(o.id)}"`])}
  if(NATIVE&&batOff)out.push(['gold','🔔','اسمح للإشعارات تشتغل بالخلفية','data-act="batreq"']);
  const due=upcoming().filter(d=>!late.includes(d.o));if(due.length)out.push([due[0].n<0?'red':'','💳',`${due[0].o.name} ${rel(due[0].n)}${due.length>1?` · و${due.length-1} غيره`:''}`,'data-act="scr" data-v="fixed"']);
  return out;
}
function scrHome(){
  const b=budgetCalc(),open=pendingReq().filter(r=>!r.done);
  const hOpen=S.items.filter(i=>DUE_SECS.includes(i.sec)&&!i.done).length+carAlerts().length,hLate=dueItems().filter(i=>dueN(i)<0).length;
  const rt=routineToday(),rtLeft=rt.filter(r=>!r.isDone).length,laund=S.items.filter(i=>i.sec==='w-laundry'&&(+i.stage||0)<3).length;
  const wOpen=S.items.filter(i=>['w-home','w-clothes'].includes(i.sec)&&!i.done).length;
  const kOpen=S.items.filter(i=>i.sec==='kid'&&!i.done).length,role=myRole();
  const all=homeAlerts(),fold=WARM&&!S.alOpen&&all.length>(open.length?2:1),shopA=all.find(x=>x[3].includes('data-v="shop"')),al=fold?[...new Set([shopA,all.find(x=>x[0]==='red')||all.find(x=>x!==shopA)])].filter(Boolean):all.slice(0,WARM?9:3);
  let h=al.length?`<div class="card alerts${fold?' alr':''}">${al.map(([c,ic,t,act])=>`<button class="arow ${c}" ${act}><span aria-hidden="true">${ic}</span><span class="tx">${esc(t)}</span>${fold?'':'<span class="go">‹</span>'}</button>`).join('')}${fold?`<button class="more" data-act="almore">${all.length-al.length===1?'وواحد غيره':`و${all.length-al.length} غيرها`}</button>`:''}</div>`:'';
  const bx=b.income?gauge(b)+gaugeRun(b):'';
  const bl=b.income?'':b.out?`صرفت <em>${short(b.out)}</em> لحد الآن`:'حدد دخلك';
  h+=`<div class="tiles">
  ${tile('budget',bl,0,{wide:true,extra:bx})}
  ${tile('shop','',open.length)}
  ${tile('kids','',kOpen)}
  ${tile('husb','',hOpen,{late:hLate})}
  ${tile('wife','',rtLeft+laund+wOpen+(role==='wife'?newLogs().length:0))}
  ${tile('needs','',S.items.filter(i=>i.sec==='need'&&!i.done).length,{wide:true})}
  </div>`;
  const mt=myToday();
  h+=`<button class="spendq" data-act="spendq"><span>${WARM?'':'💸 '}${mt?`صرفت اليوم ${esc(fmt(mt))}`:'صرفت شي اليوم؟'}</span><span class="go">${mt?'+ ثاني':'سجّل'}</span></button>`;
  return h;
}
function spendSheet(){
  sheetKind='spendq';sheetId='q';
  showSheet(`<h3>💸 صرفت شي اليوم؟</h3>${fld('fAmt','شكد صرفت؟ (دينار)','','inputmode="numeric"')}
  <div class="f"><label>على شنو؟ (اختياري)</label><div class="days" id="qCat">${QUICK.map(([l,c],i)=>`<button type="button" class="dchip${i===0?' on':''}" data-c="${esc(c)}">${l}</button>`).join('')}</div></div>
  ${fld('fDate','التاريخ',ymd(new Date()),'type="date"')}
  ${fld('fNote','ملاحظة (اختياري)','')}
  <div class="acts"><button class="btn">حفظ</button></div>`,async()=>{const a=num(g('#fAmt'));if(!a)return mark('#fAmt');const on=document.querySelector('#qCat .on'),n=g('#fNote'),d=g('#fDate');closeSheet();await saveDaily(a,on?on.dataset.c:'أخرى',n,d)});
}
const QUICK=[['أكل برا','مطاعم'],['طلعة','ترفيه وطلعات'],['تكسي','وقود ومواصلات'],['غيرها','أخرى']];
async function saveDaily(a,cat,note,date){await write(()=>db.collection('tx').add({type:'expense',amount:a,cat,date:date||ymd(new Date()),note:note||'',daily:true,ts:Date.now(),by:S.uid||''}))}
/* ----- الإضافة السريعة: سطر واحد والتطبيق يعرف وين يحطه ----- */
const enNum=s=>String(s||'').replace(/[٠-٩]/g,d=>'٠١٢٣٤٥٦٧٨٩'.indexOf(d)).replace(/(\d)[,٬](?=\d{3}(\D|$))/g,'$1');
const NUMW={واحد:1,اثنين:2,ثلاثة:3,ثلاث:3,اربعة:4,أربعة:4,خمسة:5,خمس:5,ستة:6,سبعة:7,ثمانية:8,تسعة:9,عشرة:10,عشر:10,خمسطعش:15,عشرين:20,ثلاثين:30,اربعين:40,أربعين:40,خمسين:50,ستين:60,سبعين:70,ثمانين:80,تسعين:90,مية:100,مئة:100,ميتين:200};
const FRAC={نص:.5,نصف:.5,ربع:.25};
const isK=w=>/^([أا]لف|[آا]لاف)$/.test(w),isM=w=>/^(مليون|ملايين)$/.test(w);
// يرجع {amt, thousand, rest}: المبلغ، وهل انذكر ألف/مليون، وباقي الكلام
function readAmount(v){
  const w=enNum(v).replace(/(\d)([أاآم])/g,'$1 $2').split(/\s+/).filter(Boolean),bare=x=>x.replace(/^و(?=.)/,''),used=new Set();
  let amt=0,th=false;
  for(let i=0;i<w.length&&!amt;i++){
    let j=i,n=0,any=false;
    while(j<w.length){const x=j===i?w[j].replace(/^ب(?=\d)/,''):bare(w[j]);const val=/^\d+(\.\d+)?$/.test(x)?+x:NUMW[x];if(val===undefined)break;n+=val;any=true;j++}
    const u=w[j]||'';
    if(any){if(isK(u)){n*=1000;th=true;j++}else if(isM(u)){n*=1e6;th=true;j++}}
    else if(/^[أا]لفين$/.test(w[i])){n=2000;th=true;j=i+1}
    else if(isK(w[i])||isM(w[i])){n=isM(w[i])?1e6:1000;th=true;j=i+1}
    else if(FRAC[w[i]]&&(isK(w[i+1]||'')||isM(w[i+1]||''))){n=FRAC[w[i]]*(isM(w[i+1])?1e6:1000);th=true;j=i+2}
    else continue;
    const f=FRAC[bare(w[j]||'')];if(th&&f&&/^و/.test(w[j])){n+=f*(isM(w[j-1])?1e6:1000);j++}
    amt=n;for(let q=i;q<j;q++)used.add(q);
  }
  return{amt,th,rest:w.filter((_,i)=>!used.has(i)).join(' ')};
}
const SPENT=/(^|\s)(صرفت|صرفنا|دفعت|دفعنا|انطيت|كلفني|كلفتني|كلف|اشتريت|اشترينا|شريت|شرينا)(?=\s|$)/;
const spendCat=t=>{for(const[r,c]of[[/تكسي|تاكسي|كروة|بانزين|بنزين|وقود/,'وقود ومواصلات'],[/مطعم|اكل|أكل|غدا|عشا|ريوك|كباب|بيتزا|دولمة|برغر|شاورما/,'مطاعم'],[/طلعة|سفر|فندق|طيران|كافيه|كهوة|قهوة|سينما|العاب|ألعاب|جماعتي/,'ترفيه وطلعات'],[/دوا|صيدل|دكتور|طبيب|تحليل|عيادة/,'صحة'],[/حذاء|احذية|أحذية|قندرة|جزمة|بوت(?=\s|$)/,'أحذية'],[/ملابس|قميص|بنطرون|تراكسوت|دشداشة|جاكيت/,'ملابس'],[/كماليات|عطر|مكياج|ساعة يد|اكسسوار|إكسسوار/,'كماليات'],[/هدي/,'هدايا ومناسبات'],[/رصيد|نت(?=\s|$)|انترنت|إنترنت/,'اتصالات وإنترنت'],[/مدرس|دروس/,'مدارس وتعليم'],[/مسواق|خضرة|خضروات|فواكه|لحم|دجاج|بقالة/,'أكل وبقالة']])if(r.test(t))return c;return catItem(t)?'أكل وبقالة':'أخرى'};
const UNIT='كيلوات|كيلو|كغم|لتر|علبة|علب|كيس|أكياس|اكياس|باكيت|طبقة|طبقات|حبة|حبات|كارتون|قطعة|قطع|ربطة|باقة|دزينة';
const NOSPLIT=/^(ورق|ورد|ولاع|وايت|وجب|ويفر|وساد|وصل|وقود|وعاء|وشاح|ورك)/;
function splitShop(v){
  v=enNum(v).replace(/^(نحتاج|محتاجين|أريد|اريد|نريد|جيب|جيبلي|للمسواق)\s+/,'');
  const parts=[];for(const seg of v.split(/[،,\n]+/)){let cur=[];for(const t of seg.trim().split(/\s+/)){if(!t)continue;if(cur.length&&/^و\S{2,}/.test(t)&&!NOSPLIT.test(t)&&!FRAC[t.slice(1)]){parts.push(cur.join(' '));cur=[t.slice(1)]}else if(t==='و'&&cur.length){parts.push(cur.join(' '));cur=[]}else cur.push(t)}if(cur.length)parts.push(cur.join(' '))}
  return parts.map(p=>{const m=p.match(new RegExp(`(?:^|\\s)(\\d+(?:\\.\\d+)?|نص|نصف|ربع)(?:\\s*(${UNIT}))?(?=\\s|$)`));let qty='',title=p;if(m){qty=[m[1],m[2]].filter(Boolean).join(' ');title=(p.slice(0,m.index)+' '+p.slice(m.index+m[0].length)).replace(/\s+/g,' ').trim()}return title?{title,qty}:null}).filter(Boolean);
}
const QT={shop:'للمسواق',exp:'مصروف',fix:'إصلاح',note:'مذكرتي'};
function parseQuick(v,force){
  v=v.trim();const a=readAmount(v),hasUnit=new RegExp(`(^|\\s)(${UNIT})(?=\\s|$)`).test(v);
  let t=force||(SPENT.test(v)&&a.amt?'exp':/^(ملاحظة|ملاحظه|ذكرني|لا تنسى|سجل)(?=\s|$)/.test(v)?'note':/^(تصليح|صلّح|صلح|اصلاح|إصلاح)(?=\s|$)|خربان|عطلان|عاطل|مكسور|تسريب/.test(v)?'fix':a.amt&&!hasUnit&&(a.th||a.amt>=1000)?'exp':'shop');
  if(t==='exp'){const amt=a.amt&&!a.th&&a.amt<1000?a.amt*1000:a.amt; /* "صرفت 20" يعني عشرين ألف */
    const note=a.rest.replace(SPENT,' ').replace(/(^|\s)(دينار|د\.ع|على|بـ?|من|اليوم)(?=\s|$)/g,' ').replace(/\s+/g,' ').trim();return{t,amt,note,cat:spendCat(note||v)}}
  if(t==='shop')return{t,items:splitShop(v)};
  if(t==='fix')return{t,title:v.replace(/^(إصلاح|اصلاح|تصليح)\s+/,'')};
  return{t,title:v.replace(/^(ملاحظة|ملاحظه|سجل)[:\s]+/,'')};
}
function quickSheet(){
  sheetKind='quick';sheetId=null;let force='';
  showSheet(`<h3>إضافة سريعة</h3><div class="f"><label for="fName">مثل: طماطة وخيار، أو صرفت 20 ألف تكسي</label><input id="fName" autocomplete="off" enterkeyhint="done"></div>
  <div class="days" id="qaSeg">${Object.entries(QT).map(([k,l])=>`<button type="button" class="dchip" data-k="${k}">${l}</button>`).join('')}</div>
  <div class="qprev" id="qaPrev" aria-live="polite"></div>
  <div class="acts"><button class="btn">أضف</button></div>`,async()=>{
    const v=g('#fName');if(!v)return mark('#fName');const p=parseQuick(v,force);
    if(p.t==='exp'&&!p.amt){$('#qaPrev').textContent='اكتب المبلغ، مثل: 20 ألف';return mark('#fName')}
    if(p.t==='shop'&&!p.items.length)return mark('#fName');
    closeSheet();
    if(p.t==='exp'){await saveDaily(p.amt,p.cat,p.note);toast(`تسجّل مصروف ${fmt(p.amt)}`)}
    else if(p.t==='shop'){for(const x of p.items)await addReq(x.title,x.qty);toast(`انضاف للمسواق: ${p.items.map(x=>x.title).join('، ')}`)}
    else if(p.t==='fix'){await write(()=>db.collection('items').add({sec:'h-repairs',title:p.title,note:'',done:false,ts:Date.now(),by:S.uid||''}));toast('انضاف للإصلاحات')}
    else{await write(()=>db.collection('note').add({title:p.title,note:'',remind:'',ts:Date.now(),by:S.uid||''}));toast('انضاف لمذكرتك')}
  });
  const up=()=>{const v=g('#fName'),p=v?parseQuick(v,force):null;for(const b of document.querySelectorAll('#qaSeg .dchip'))b.classList.toggle('on',!!p&&b.dataset.k===p.t||(!p&&b.dataset.k===force));
    $('#qaPrev').textContent=!p?'':p.t==='exp'?(p.amt?`${fmt(p.amt)} · ${p.cat}`:'اكتب المبلغ'):p.t==='shop'?p.items.map(x=>x.title+(x.qty?` (${x.qty})`:'')).join(' + '):p.title};
  $('#fName').addEventListener('input',up);
  $('#qaSeg').addEventListener('click',e=>{const b=e.target.closest('[data-k]');if(b){force=b.dataset.k;up()}});
}
async function addReq(title,qty,cat){const st=S.staples.find(y=>y.title===title),c=catItem(title);await write(()=>db.collection('req').add({title,qty:qty||'',list:'week',staple:st?st.id:null,cat:cat||(c?c[0]:(st&&st.cat)||''),done:false,ts:Date.now(),by:S.uid||''}))}
let toastT=null;
let undoFn=null;
const hideToast=()=>{const e=$('#toast');if(e)e.className=''};
function toast(t,undo){let el=$('#toast');if(!el){el=document.createElement('div');el.id='toast';el.setAttribute('role','status');document.body.appendChild(el)}undoFn=undo||null;el.innerHTML=`<span>${esc(t)}</span>${undo?'<button type="button" data-act="undo">تراجع</button>':''}`;el.className=undo?'on act':'on';clearTimeout(toastT);toastT=setTimeout(()=>{hideToast();undoFn=null},undo?7000:2600)}
/* ----- الميزانية: أسماء بس، والتفاصيل من تدوس ----- */
const kv=(l,v,act='')=>`<div class="kv" ${act}><span>${l}</span><b>${v}</b></div>`;
function scrBudget(){
  const b=budgetCalc(),al=budgetAlert();
  const why='<div class="glinks"><button class="linkbtn" data-act="how">وين راحت؟</button><button class="linkbtn" data-act="spendlist">كل المصاريف بالتاريخ</button></div>',wk=weekCfg();
  let h=`<div class="gbig">${gauge(b,true)}</div><div class="gbig">${gaugeRun(b,true)}</div>`+why;
  if(al)h+=`<button class="alert1 ${al.lvl===2?'red':''}" data-act="tips"><span>⚠️ ${esc(al.text)}</span><span>الحل ‹</span></button>`;
  const ns=myRole()!=='wife'&&needStart();if(ns)h+=`<button class="btn wideb" data-act="startmonth">ابدأ الشهر الجديد</button>`;
  const acc=(id,n,body)=>{const on=S.bOpen===id;return`<div class="acc${on?' on':''}"><button class="acch" data-act="bopen" data-v="${id}" aria-expanded="${on}"><span>${n}</span><span class="go">‹</span></button>${on?`<div class="accb">${body()}</div>`:''}</div>`};
  const act=(t,a)=>`<button class="linkbtn" ${a}>${t}</button>`;
  h+=`<div class="card" style="margin-bottom:12px"><div class="row"><div class="main" data-act="weeksheet"><div class="t">تنبيه إذا عبرنا ${esc(short(wk.amt))} بالأسبوع</div><div class="s${weekOver()?' neg':''}">هذا الأسبوع ${esc(fmt(weekRun()))}</div></div><button type="button" class="sw${wk.off?'':' on'}" role="switch" aria-checked="${!wk.off}" aria-label="تنبيه الأسبوع" data-act="weektog"><i></i></button></div></div>`;
  h+=`<div class="card"><div class="acc"><button class="acch" data-act="scr" data-v="fixed"><span>المصاريف الثابتة</span><span class="go">‹</span></button></div>`
  +acc('inc','الدخل الشهري',()=>b.incomes.map(x=>kv(esc(x.name||'دخل'),esc(fmt(x.amount)))).join('')+act(b.incomes.length?'تعديل':'+ أضف دخلك','data-act="incomes"'))
  +acc('day','بداية الشهر',()=>kv('يبدي يوم',payday())+kv('هذا الشهر',esc(cycRange(b.k)))+act('غيّر اليوم','data-act="payday"'))
  +acc('inst','الأقساط السنوية',()=>S.ob.filter(o=>o.kind==='yearly').sort((x,y)=>(+x.month-+y.month)||(+x.day-+y.day)).map(o=>kv(esc(o.name)+` <small>${esc(dlabel(ymd(dueIn(nextYearKey(o),+o.day||1))))}</small>`,esc(fmt(o.amount)),`data-act="edit" data-kind="ob" data-id="${esc(o.id)}"`)).join('')+(b.inst?kv('تنحط على جنب كل شهر',esc(fmt(b.instM))):'')+act('+ قسط سنوي','data-act="newyearly"'))
  +`</div>`;
  const past=S.cycles.filter(c=>c.closed).sort((x,y)=>y.id.localeCompare(x.id));
  if(past.length)h+=`<div class="card" style="margin-top:12px">`+acc('past','الأشهر السابقة',()=>past.map(c=>kv(esc(monthLabel(c.id)),`${esc(short(c.spent))} <small>من ${esc(short(c.income))}</small>`,`data-act="pastmonth" data-v="${esc(c.id)}"`)).join(''))+`</div>`;
  return h;
}
/* شاشة وحدة ببداية الشهر: أرقام الشهر السابق جاهزة، تعدّل اللي تغيّر بس */
function startSheet(){
  const k=needStart();if(!k)return;const p=shiftMonth(k,-1),pb=budgetCalc(p),known=!!cycDoc(p),left=Math.round(pb.surplus);
  sheetKind='start';sheetId=k;
  const inc=pb.incomes.length?pb.incomes:[{name:'الراتب',amount:''}],ob=S.ob.filter(o=>o.kind!=='yearly'&&o.kind!=='once'),late=S.ob.filter(o=>arrears(o,k).length);
  const r=(attr,n,v,sm='')=>`<label class="srow"><span>${esc(n)}${sm?` <small>${sm}</small>`:''}</span><input ${attr} inputmode="numeric" value="${v?esc(Math.round(v).toLocaleString('en-US')):''}"></label>`;
  const lateH=late.length?`<div class="alert1 red" id="lateB" style="display:block;margin-top:10px">${late.map(o=>{const x=owed(o,k);return`<div>${esc(o.name)} صار ${dbl(x.length)}: ${esc(fmt(o.amount*x.length))}، ما مسجّل دفع ${esc(mNames(arrears(o,k)))}</div>`}).join('')}<button type="button" class="linkbtn" data-act="clearlate" style="margin-top:4px;min-height:44px">${late.length>1?'اندفعن كلهن، لا تضيفهن':'اندفع، لا تضيفه'}</button></div>`:'';
  showSheet(`<h3>${esc(monthLabel(k))}</h3><div class="note" style="text-align:start;margin:-8px 0 12px">عدّل اللي تغيّر بس.</div>
  <h2>الدخل</h2><div class="card">${inc.map((x,i)=>r(`data-inc2="${i}"`,x.name||'دخل',+x.amount)).join('')}</div>
  ${ob.length?`<h2>المصاريف الثابتة</h2><div class="card">${ob.map(o=>r(`data-ob2="${esc(o.id)}"`,o.name,+o.amount)).join('')}</div>${lateH}`:''}
  <h2>الادخار</h2><div class="card">${r('id="stSave"','ادخار هذا الشهر',pb.goal/12)}
  ${known&&left<0?`<label class="srow"><span>${esc(monthLabel(p).split(' ').slice(0,-1).join(' '))} طلع ناقص ${esc(fmt(-left))}، أخصمه من الادخار؟</span><input type="checkbox" id="stDef"></label>`:r('id="stLeft"',`شكد زاد من ${monthLabel(p).split(' ').slice(0,-1).join(' ')}؟`,known?left:0,'يروح للادخار')}</div>
  <div class="acts sticky"><button class="btn">ابدأ الشهر</button></div>`,async()=>{
    const all=s=>[...document.querySelectorAll('#sForm '+s)];
    const incomes=all('[data-inc2]').map(el=>({name:inc[+el.dataset.inc2].name||'دخل',amount:num(el.value)})).filter(x=>x.amount);
    const obs=all('[data-ob2]').map(el=>[el.dataset.ob2,num(el.value)]);
    const save=num(g('#stSave')),sv=$('#stDef')?($('#stDef').checked?left:0):num(g('#stLeft')),early=ymd(new Date())<cycStart(k);
    closeSheet();
    const strip=d=>{const{id,...x}=d||{};return x};
    // ١) نحفظ الشهر السابق مثل ما طلع، قبل ما تتغير الأرقام
    await write(()=>db.collection('cycles').doc(p).set({...strip(cycDoc(p)),start:cycStart(p),closed:true,income:pb.income,fixedM:pb.fixedM,plan:pb.plan,instM:pb.instM,saveM:pb.saveM,spent:pb.spent,ts:Date.now()}));
    if(sv)await write(()=>db.collection('savings').doc(p).set({amount:sv,into:k,ts:Date.now(),by:S.uid||''}));
    // ٢) أرقام الشهر الجديد
    if(incomes.length)await write(()=>db.doc('settings/main').set({...S.settings,incomes}));
    for(const[id,a]of obs){const o=S.ob.find(x=>x.id===id);if(o&&a&&a!==+o.amount)await write(()=>db.collection('ob').doc(id).update({amount:a}))}
    await write(()=>db.collection('cycles').doc(k).set({start:early?ymd(new Date()):cycStart(k),save,ts:Date.now(),by:S.uid||''}));
    lnSig='';go('home');toast(`بدا ${monthLabel(k)} ✓`);
  });
}
function incomesSheet(){
  sheetKind='incomes';sheetId='i';
  const rows=(Array.isArray(S.settings.incomes)&&S.settings.incomes.length?S.settings.incomes:[{name:'الراتب',amount:''}]);
  const r=(x,i)=>`<div class="two" data-inc="${i}">${fld('iName'+i,'المصدر',x.name)}${fld('iAmt'+i,'المبلغ الشهري (دينار)',+x.amount||'','inputmode="numeric"')}</div>`;
  showSheet(`<h3>الدخل الشهري الثابت</h3><div id="incRows">${rows.map(r).join('')}</div>
  <button class="linkbtn" type="button" data-act="addinc">+ مصدر دخل ثاني</button>
  <div class="acts"><button class="btn">حفظ</button></div>`,async()=>{
    const out=[];for(const el of document.querySelectorAll('[data-inc]')){const i=el.dataset.inc,nm=g('#iName'+i),a=num(g('#iAmt'+i));if(a)out.push({name:nm||'دخل',amount:a})}
    closeSheet();await write(()=>db.doc('settings/main').set({...S.settings,incomes:out}));
  });
}
function goalSheet(){
  sheetKind='goal';sheetId='g';const b=budgetCalc();
  showSheet(`<h3>هدف الادخار السنوي</h3>${fld('fGoal','شكد تريد تدخر بالسنة؟ (دينار)',+S.settings.yearGoal||'','inputmode="numeric"')}
  <div class="acts"><button class="btn">حفظ</button></div>`,async()=>{const v=num(g('#fGoal')),cd=cycDoc(curCyc());closeSheet();await write(()=>db.doc('settings/main').set({...S.settings,yearGoal:v}));if(cd&&cd.save!==undefined)await write(()=>db.collection('cycles').doc(cd.id).update({save:Math.round(v/12)}))});
}
/* ----- المسواق ----- */
function shopRow(r){const w=who(r.by),pr=priceOf(r),sub=[r.qty,pr?'~'+fmt(pr):'',w&&w!=='أنت'?w:''].filter(Boolean).join(' · ');return`<div class="row${r.done?' done':''}"><button class="check${r.done?' on':''}" data-act="reqtoggle" data-id="${esc(r.id)}" aria-label="انشترى">${r.done?'✓':''}</button><div class="main" data-act="edit" data-kind="req" data-id="${esc(r.id)}"><div class="t">${esc(r.title)}</div>${sub?`<div class="s">${esc(sub)}</div>`:''}</div>${r.done?'':`<button class="x rx" data-act="reqcancel" data-id="${esc(r.id)}" aria-label="إلغاء ${esc(r.title)}">✕</button>`}</div>`}
// الإلغاء ينحفظ كعلامة، حتى الطرف اللي طلب الغرض يعرف، والتراجع يرجّعه مثل ما كان
async function cancelReqs(rs){
  if(!rs.length)return;
  for(const r of rs)await write(()=>db.collection('req').doc(r.id).update({archived:true,cancelled:Date.now(),cby:S.uid||''}));
  toast(rs.length===1?`انلغى: ${rs[0].title}`:`انلغت القائمة (${rs.length})`,async()=>{for(const r of rs)await write(()=>db.collection('req').doc(r.id).update({archived:null,cancelled:null,cby:null}))});
}
const cancelledForMe=()=>S.req.filter(r=>r.cancelled&&r.by===S.uid&&r.cby&&r.cby!==S.uid&&!r.cseen&&Date.now()-r.cancelled<3*864e5);
function cancelAllSheet(){
  const o=pendingReq().filter(r=>!r.done);if(!o.length)return;sheetKind='cancelall';sheetId='c';
  showSheet(`<h3>تلغي القائمة كلها؟</h3><p style="margin:0 0 14px">${esc(o.slice(0,12).map(r=>r.title).join('، '))}${o.length>12?'…':''}</p>
  <div class="acts"><button class="btn dngb">ألغيها</button><button class="btn ghost" type="button" data-act="close">لا</button></div>`,async()=>{closeSheet();await cancelReqs(o)});
}
function shareText(open){let t='🛒 مسواق بيتنا\n';for(const[k,n,e,xs]of groupByCat(open))t+=`\n${e} ${n}:\n`+xs.map(r=>'• '+r.title+(r.qty?` (${r.qty})`:'')).join('\n')+'\n';const est=sum(open,priceOf);if(est)t+=`\nالتقدير: ~${fmt(est)}`;return t}
const lastSent=()=>Math.max(0,...S.nudge.filter(x=>x.kind==='list').map(x=>+x.ts||0));
function scrShop(){
  const pend=pendingReq(),open=pend.filter(r=>!r.done).sort((a,b)=>(a.ts||0)-(b.ts||0)),bought=pend.filter(r=>r.done).sort((a,b)=>(b.doneAt||0)-(a.doneAt||0));
  let h=`<form class="addshop" id="shopForm" autocomplete="off"><input id="shopIn" aria-label="أضف للمسواق"><button>أضف</button></form>`;
  const cx=cancelledForMe();if(cx.length)h+=`<button type="button" class="alert1" data-act="cseen"><span>انلغى: ${esc(cx.map(r=>r.title).join('، '))}</span><span>✕</span></button>`;
  const sg=LS.get('sghide')===ymd(new Date())?[]:runOut().slice(0,4);
  const fd=food();if(fd)h+=`<button type="button" class="foodb" data-act="food"><span>${esc(fd.e.name)}</span><b class="${fd.left<0?'neg':''}">${esc(foodLine(fd))}</b></button>`;
  h+=`<div class="cats">${CATS.map(([k,n,e])=>{const c=open.filter(r=>catOf(r)===k).length;return`<button type="button" class="catb" data-act="cat" data-v="${k}"><span aria-hidden="true">${e}</span>${n}${c?`<i>${c}</i>`:''}</button>`}).join('')}</div>`;
  if(sg.length)h+=`<div class="sgr"><span>يمكن خلص:</span>${sg.map(x=>`<button type="button" class="dchip" data-act="sgadd" data-v="${esc(x.key)}">+ ${esc(x.key)}</button>`).join('')}<button type="button" class="x" data-act="sghide" aria-label="مو هسه">✕</button></div>`;
  if(open.length||bought.length)h+=`<h2>بالانتظار <small>${open.length}${pend.length?` · من ${esc(dlabel(ymd(new Date(Math.min(...pend.map(r=>+r.ts||Date.now()))))))}`:''}</small></h2><div class="card">${groupByCat(open).map(([k,n,e,xs])=>`<div class="ghd">${e} ${n}</div>${xs.map(shopRow).join('')}`).join('')}${bought.length?`<div class="ghd">✓ انشترى</div>${bought.map(shopRow).join('')}`:''}</div>`;
  else h+=`<div class="allgood" style="margin-top:14px">ماكو مسواق بالانتظار ✓</div>`;
  if(open.length){
    if(myRole()!=='husband')h+=open.some(r=>(r.ts||0)>lastSent())?`<button type="button" class="btn wideb" data-act="sendlist">خلصت القائمة، أرسلها للزوج</button>`:`<div class="pills"><button type="button" class="pill" data-act="nudge">👋 ذكّر الزوج</button></div>`;
    h+=`<div class="pills"><a class="pill" href="https://wa.me/?text=${esc(encodeURIComponent(shareText(open)))}" target="_blank" rel="noopener">📤 واتساب</a></div>`;
  }
  if(pend.length){const est=sum(open,priceOf)+sum(bought,priceOf);h+=`<div class="shopbar"><div><small>${bought.length?`انشترى ${bought.length} من ${pend.length}`:'الكلفة الكلية'}</small><b>${est?'~'+esc(fmt(est)):'—'}</b></div><button type="button" data-act="shopdone" ${bought.length?'':'disabled'}>اكتملت</button></div>`}
  if(open.length>1)h+=`<div style="text-align:center;margin-top:14px"><button class="linkbtn dng" data-act="cancelall">إلغاء القائمة كلها</button></div>`;
  h+=`<div class="pills foot"><button class="pill" data-act="shoprem">🔔 ${esc(remTxt())}</button><button class="pill" data-act="scr" data-v="archive">🗂 السابق</button><button class="pill" data-act="scr" data-v="prices">🏷 الأسعار</button></div>`;
  return h;
}
const qtyLabel=(q,u)=>q===1?'':u==='كغم'?(q===.5?'نص كيلو':`${q} كيلو`):String(q);
function catSheet(k){
  const c=CATN[k];if(!c)return;sheetKind='cat';sheetId=k;
  const pendT=new Set(pendingReq().filter(r=>!r.done).map(r=>r.title));
  const xs=CATALOG.filter(x=>x[0]===k).map(x=>({t:x[1],u:x[2],p:unitPrice(x[1])}));
  for(const st of S.staples)if(st.cat===k&&!xs.some(x=>x.t===st.title))xs.push({t:st.title,u:st.unit||'',p:+st.price||0});
  const Q=xs.map(()=>0);
  showSheet(`<div class="shd"><h3>${c[2]} ${c[1]}</h3><button type="button" class="xbtn" data-act="close" aria-label="إغلاق">✕</button></div>
  <div class="sbd">${xs.map((x,i)=>{const on=pendT.has(x.t);return`<div class="row pk${on?' have':''}" data-i="${i}"><button type="button" class="check${on?' on':''}" aria-label="${esc(x.t)}" ${on?'disabled':''}>${on?'✓':''}</button><div class="main"><div class="t">${esc(x.t)}</div><div class="s">${on?'بالمسواق':x.p?esc(fmt(x.p))+(x.u?' / '+esc(x.u==='كغم'?'كيلو':x.u):''):''}</div></div><div class="stp" hidden><button type="button" data-d="-1" aria-label="ناقص">−</button><b></b><button type="button" data-d="1" aria-label="زائد">+</button></div></div>`}).join('')}
  <div style="padding:12px 14px 4px">${fld('fOther','غرض ثاني','','autocomplete="off"')}</div></div>
  <div class="sft"><div><small id="catN"></small><b id="catT"></b></div><button class="btn" id="catGo" disabled>أضف للمسواق</button></div>`,async()=>{
    const sel=xs.map((x,i)=>[x.t,qtyLabel(Q[i],x.u),Q[i]]).filter(x=>x[2]),o=g('#fOther');
    if(!sel.length&&!o)return;closeSheet();
    for(const[t,q]of sel)await addReq(t,q,k);
    if(o&&!sel.some(x=>x[0]===o)){await addReq(o,'',k);if(!catItem(o)&&!S.staples.some(x=>x.title===o))await write(()=>db.collection('staples').add({title:o,cat:k,price:'',unit:'',ts:Date.now()}))}
  },'cols');
  const f=$('#sForm'),up=()=>{
    const o=g('#fOther');let n=o?1:0,t=o?unitPrice(o):0;
    f.querySelectorAll('.pk:not(.have)').forEach(r=>{const q=Q[+r.dataset.i],x=xs[+r.dataset.i],ck=r.querySelector('.check');if(q){n++;t+=q*x.p}ck.classList.toggle('on',q>0);ck.textContent=q?'✓':'';r.querySelector('.stp').hidden=!q;r.querySelector('.stp b').textContent=q===.5?'½':q});
    $('#catN').textContent=n?(n===1?'غرض واحد':n===2?'غرضين':`${n} أغراض`):'ما اخترت شي';$('#catT').textContent=t?'~'+fmt(t):'';$('#catGo').disabled=!n;
  };
  f.querySelector('.sbd').addEventListener('click',e=>{
    const r=e.target.closest('.pk:not(.have)');if(!r)return;const i=+r.dataset.i,d=e.target.closest('[data-d]'),half=xs[i].u==='كغم';
    if(d){if(d.dataset.d==='1')Q[i]=Q[i]===.5?1:Math.min(30,Q[i]+1);else Q[i]=Q[i]===1?(half?.5:0):Q[i]===.5?0:Q[i]-1}
    else if(e.target.closest('.stp'))return;else Q[i]=Q[i]?0:1;
    up();
  });
  $('#fOther').addEventListener('input',up);up();
}
async function sendToHusband(kind,text){
  await write(()=>db.collection('nudge').add({text,kind,ts:Date.now(),by:S.uid||''}));
  for(const x of S.nudge.slice().sort((a,b)=>(b.ts||0)-(a.ts||0)).slice(10))await write(()=>db.collection('nudge').doc(x.id).delete());
  tell(text);
  toast(Store.meta.members===1?'انحفظت، بس الطرف الثاني بعده ما منضم للتطبيق':navigator.onLine?'انبعثت للزوج ✓':'تنبعث أول ما يرجع النت');
}
async function sendList(){
  const open=pendingReq().filter(r=>!r.done);if(!open.length)return;
  await sendToHusband('list',`🛒 ${me()||'البيت'}: قائمة المسواق جاهزة، ${open.length} ${open.length===1?'غرض':'أغراض'}`);
}
async function nudge(){
  const open=pendingReq().filter(r=>!r.done);if(!open.length)return;
  if(Date.now()-Math.max(0,...S.nudge.map(x=>+x.ts||0))<10*60e3){toast('انبعث قبل شوية ✓');return}
  await sendToHusband('nudge',`👋 ${me()||'البيت'} تذكّرك بالمسواق: ${open.slice(0,6).map(r=>r.title).join('، ')}${open.length>6?'…':''}`);
}
function scrPlan(){
  const plan=S.plan.slice().sort((a,b)=>(a.order||0)-(b.order||0)||(a.ts||0)-(b.ts||0));
  let h=`<div class="bigsum"><small>المتوقع بالشهر</small><b>${esc(Math.round(sum(plan,planAmt)).toLocaleString('en-US'))}</b></div>`;
  h+=`<div class="card lines">`+plan.map(x=>{const auto=!+x.amount&&x.cat,v=planAmt(x);return`<div class="row"><div class="main" data-act="edit" data-kind="plan" data-id="${esc(x.id)}"><div class="t">${esc(x.name)}</div>${auto?'<div class="s">تلقائي</div>':''}</div>${safeUrl(x.link)?`<a class="lnk" href="${esc(x.link)}" target="_blank" rel="noopener" aria-label="الرابط">🔗</a>`:''}<span class="amt" data-act="edit" data-kind="plan" data-id="${esc(x.id)}">${v?(auto?'~':'')+esc(fmt(v)):'<span style="color:var(--brand)">حدد</span>'}</span></div>`}).join('');
  h+=`<div class="row" style="min-height:48px"><button class="linkbtn" data-act="new" data-kind="plan">+ خانة</button></div></div>`;
  return h;
}
function scrPrices(){
  const si=seasonIdx();
  let h=`<div class="day" style="margin:0 4px 6px;line-height:1.7">أسعار ${SEASONS[si]} التقريبية</div>`;
  for(const[k,n,e]of CATS){
    const xs=CATALOG.filter(c=>c[0]===k),extra=S.staples.filter(x=>x.cat===k&&!xs.some(c=>c[1]===x.title));
    h+=`<h2>${e} ${n}</h2><div class="card">`+xs.map(c=>{const o=ovStaple(c[1]);return`<div class="row" data-act="price" data-v="${esc(c[1])}"><div class="main"><div class="t">${esc(c[1])}</div><div class="s">${esc(c[2])}${o?' · معدّل':''}</div></div><span class="amt${o?' in':''}">${esc(fmt(unitPrice(c[1])))}</span></div>`}).join('')+extra.map(x=>`<div class="row" data-act="price" data-v="${esc(x.title)}"><div class="main"><div class="t">${esc(x.title)}</div><div class="s">${esc(x.unit||'')}</div></div><span class="amt">${+x.price?esc(fmt(x.price)):'<span style="color:var(--teal);font-weight:600">حدد</span>'}</span></div>`).join('')+`</div>`;
  }
  const other=S.staples.filter(x=>!x.cat&&!catItem(x.title));
  if(other.length)h+=`<h2>📦 غيرها</h2><div class="card">`+other.map(x=>`<div class="row" data-act="price" data-v="${esc(x.title)}"><div class="main"><div class="t">${esc(x.title)}</div></div><span class="amt">${+x.price?esc(fmt(x.price)):'—'}</span></div>`).join('')+`</div>`;
  return h;
}
function priceSheet(t){
  const c=catItem(t),st=S.staples.find(x=>x.title===t),o=st&&+st.price,auto=c&&c[1]===t?c[3][seasonIdx()]:0;sheetKind='price';sheetId=t;
  showSheet(`<h3>🏷 ${esc(t)}</h3>${fld('fPrice',`السعر${c&&c[1]===t?' / '+esc(c[2]):''} (دينار)`,o||auto||'','inputmode="numeric"')}
  <div class="acts"><button class="btn">حفظ</button></div>
  ${o&&auto?`<div style="text-align:center;margin-top:10px"><button type="button" class="linkbtn" data-act="pricereset">رجّع السعر التلقائي</button></div>`:''}
  ${st&&!auto?`<div style="text-align:center;margin-top:10px"><button type="button" class="x" style="width:auto;padding:0 16px" data-act="del" data-kind="staples" data-id="${esc(st.id)}">حذف الغرض</button></div>`:''}`,async()=>{
    const p=num(g('#fPrice'));closeSheet();if(!p)return;if(auto&&p===auto&&!o)return;
    if(st)await write(()=>db.collection('staples').doc(st.id).update({price:p,priceAt:Date.now()}));
    else await write(()=>db.collection('staples').add({title:t,cat:c?c[0]:'',unit:c?c[2]:'',price:p,priceAt:Date.now(),ts:Date.now()}));
  });
}
function shopDoneSheet(){
  const bought=pendingReq().filter(r=>r.done);if(!bought.length)return;
  let skip=false;sheetKind='shopdone';sheetId='d';const E=bought.map(r=>Math.round(priceOf(r)||0)),N=v=>v?Math.round(v).toLocaleString('en-US'):'';
  showSheet(`<h3>اكتمل المسواق 🎉</h3>
  ${fld('fAmt','المبلغ الكلي (دينار)',N(sum(E,x=>x)),'inputmode="numeric"')}
  <button type="button" class="linkbtn" id="noCost" style="margin:-8px 0 8px" hidden>ما أعرف المبلغ هسه، كمّلها بدونه</button>
  ${fld('fDate','تاريخ الشراء',ymd(new Date()),'type="date"')}
  <h2>${bought.length===1?'غرض واحد':bought.length===2?'غرضين':bought.length+(bought.length<=10?' أغراض':' غرض')} <small>عدّل السعر اللي تعرفه</small></h2>
  <div class="card">${bought.map((r,i)=>`<label class="srow"><span>${esc(r.title)}${r.qty?` <small>${esc(r.qty)}</small>`:''}</span><input data-pr="${i}" inputmode="numeric" value="${N(E[i])}"></label>`).join('')}</div>
  <div class="acts sticky"><button class="btn">اكتملت</button></div>`,async()=>{
    const a=num(g('#fAmt'));if(!a&&!skip){$('#noCost').hidden=false;return mark('#fAmt')}
    const pr=[...document.querySelectorAll('#sForm [data-pr]')].map(i=>num(i.value)),date=g('#fDate')||ymd(new Date());closeSheet();let txId=null;
    if(a){const ref=await db.collection('tx').add({type:'expense',amount:a,cat:'أكل وبقالة',date,note:`مسواق · ${bought.length} غرض`,req:'week',items:bought.map(r=>r.title),ts:Date.now(),by:S.uid||''});txId=ref.id}
    const log=await db.collection('shoplog').add({date,items:bought.map((r,i)=>({title:r.title,qty:r.qty||'',price:pr[i]||'',est:pr[i]===E[i],cat:catOf(r)})),cost:a||'',tx:txId,nocost:!a,who:me(),ts:Date.now(),by:S.uid||''});
    for(const r of bought)await write(()=>db.collection('req').doc(r.id).update({archived:true,log:log.id}));
    tell(`🛍️ ${me()||'البيت'} كمّل المسواق: ${bought.slice(0,3).map(r=>r.title).join('، ')}${bought.length>3?` و${bought.length-3} غيرها`:''}`);
    setTimeout(()=>{const f=a&&food();toast(f?`اكتمل ✓ ${f.e.name}: ${foodLine(f)}`:'اكتمل المسواق ✓')},60);
  });
  // المبلغ الكلي يتبع مجموع الأسعار، لحد ما تكتبه إنت
  let own=false;
  $('#sForm').addEventListener('input',e=>{if(e.target.id==='fAmt')own=true;else if(e.target.dataset.pr&&!own)$('#fAmt').value=N([...document.querySelectorAll('#sForm [data-pr]')].reduce((x,i)=>x+num(i.value),0))});
  $('#noCost').onclick=()=>{skip=true;$('#sForm').requestSubmit()};
}
// كلفة القائمة: المبلغ المكتوب، وإذا ماكو فمجموع أسعار أغراضها
const logSum=l=>sum(l.items||[],i=>+i.price||qAmt(i.qty));
const logCost=l=>+l.cost||logSum(l);
const logTx=l=>'log-'+l.id; // معرّف ثابت: الجهازين ما يسجلون نفس القائمة مرتين
const putLogTx=(l,a)=>write(async()=>{await db.collection('tx').doc(logTx(l)).set({type:'expense',amount:a,cat:'أكل وبقالة',date:l.date,note:`مسواق · ${(l.items||[]).length} غرض`,req:'week',items:(l.items||[]).map(i=>i.title||i),ts:l.ts||Date.now(),by:l.by||S.uid||''});await db.collection('shoplog').doc(l.id).update({cost:a,tx:logTx(l)})});
// قائمة من هذا الشهر بيها أسعار وما انحسبت: تنحسب وحدها ضمن المصاريف الجارية
let logT=null;
function checkLogs(){clearTimeout(logT);logT=setTimeout(async()=>{
  if(!S.loaded||Store.status.state!=='ok'||Store.status.pending)return;const a=cycStart(curCyc());
  for(const l of S.shoplog)if(!l.tx&&!+l.cost&&!l.nocost&&(l.date||'')>=a){const t=logSum(l);if(t)await putLogTx(l,t)}
},1200)}
function costSheet(id){
  const x=S.shoplog.find(y=>y.id===id);if(!x)return;const t=logCost(x);sheetKind='cost';sheetId=id;
  showSheet(`<h3>كلفة مسواق ${esc(dfull(x.date))}</h3><div class="note" style="text-align:start;margin:-8px 0 12px">${esc((x.items||[]).map(i=>i.title||i).join('، '))}</div>
  ${fld('fAmt','الكلفة الكلية (دينار)',t?comma(t):'','inputmode="numeric"')}
  <div class="acts"><button class="btn">حفظ</button></div>`,async()=>{
    const a=num(g('#fAmt'));if(!a)return mark('#fAmt');closeSheet();
    if(x.tx&&S.tx.some(y=>y.id===x.tx)){await write(()=>db.collection('tx').doc(x.tx).update({amount:a}));await write(()=>db.collection('shoplog').doc(id).update({cost:a}))}
    else await putLogTx(x,a);
    toast('انحفظت الكلفة ✓');
  });
}
/* ----- سجل كل مادة: كم مرة، بشكد، وشكد تكفي ----- */
const isKg=t=>{const c=catItem(t);return!!c&&c[2]==='كغم'};
const qtyTxt=(t,n)=>isKg(t)?`${+n.toFixed(2)} كيلو`:String(+n.toFixed(2));
const tq=(t,a)=>timesTxt(a.times)+(isKg(t)||a.n!==a.times?`، ${qtyTxt(t,a.n)}`:'');
const daysTxt=n=>n===1?'يوم':n===2?'يومين':n<=10?`${n} أيام`:`${n} يوم`;
const timesTxt=n=>n===1?'مرة':n===2?'مرتين':n<=10?`${n} مرات`:`${n} مرة`;
function itemStats(){
  const m=new Map();
  for(const l of S.shoplog)for(const i of l.items||[]){
    const t=String(i.title||i).trim();if(!t)continue;const c=CATALOG.find(x=>x[1]===t)||null,key=c?c[1]:t;
    if(!m.has(key))m.set(key,{key,cat:i.cat||(c?c[0]:''),buys:[]});
    m.get(key).buys.push({date:l.date,ts:l.ts||0,qty:i.qty||'',n:qtyMul(i.qty),price:+i.price||0,est:i.est!==false});
  }
  const k=curCyc(),a=cycStart(k),b=cycEnd(k),pa=cycStart(shiftMonth(k,-1));
  const agg=xs=>({times:xs.length,n:sum(xs,x=>x.n),cost:sum(xs,x=>x.price),est:xs.some(x=>x.est||!x.price)});
  return[...m.values()].map(x=>{
    x.buys.sort((p,q)=>q.date.localeCompare(p.date)||q.ts-p.ts);x.last=x.buys[0];
    x.now=agg(x.buys.filter(y=>y.date>=a&&y.date<=b));x.prev=agg(x.buys.filter(y=>y.date>=pa&&y.date<a));
    // شكد تكفي: الأيام بين أول وآخر شراء مقسومة على الكمية اللي انصرفت بيناتهم (تحتاج ٣ مواعيد)
    const ds=[...new Set(x.buys.map(y=>y.date))];
    if(ds.length>=3){const span=daysBetween(ds[ds.length-1],ds[0]),used=sum(x.buys.filter(y=>y.date<ds[0]),y=>y.n),ln=sum(x.buys.filter(y=>y.date===ds[0]),y=>y.n);if(span&&used)x.lasts=Math.max(1,Math.round(span/used*ln));x.lastN=ln}
    return x;
  });
}
const daysBetween=(a,b)=>Math.round((pd(b)-pd(a))/864e5);
// أغراض المفروض خلصت حسب عادتكم، وما انطلبت من جديد
function runOut(){
  const have=new Set(pendingReq().map(r=>r.title)),t=ymd(new Date());
  return itemStats().filter(x=>{if(!x.lasts||have.has(x.key))return false;const d=daysBetween(x.last.date,t);return d>=x.lasts&&d<=x.lasts*2+7});
}
const cost=(v,est)=>v?(est?'~':'')+fmt(v):'';
function scrArchive(){
  const L=S.shoplog.slice().sort((a,b)=>(b.ts||0)-(a.ts||0));
  if(!L.length)return`<div class="allgood">ماكو مسواق سابق.</div>`;
  const tab=S.aTab||'lists';
  let h=`<div class="seg" style="margin-bottom:14px">${[['lists','القوائم'],['items','المواد']].map(([k,n])=>`<button type="button" data-act="atab" data-v="${k}" class="${tab===k?'on':''}">${n}</button>`).join('')}</div>`;
  if(tab==='items'){
    const xs=itemStats(),now=xs.filter(x=>x.now.times).sort((a,b)=>b.now.cost-a.now.cost||b.now.times-a.now.times),old=xs.filter(x=>!x.now.times).sort((a,b)=>b.last.date.localeCompare(a.last.date));
    const row=(x,s,v)=>`<div class="row" data-act="item" data-v="${esc(x.key)}"><div class="main"><div class="t">${esc(x.key)}</div><div class="s">${esc(s)}</div></div><span class="amt">${esc(v)}</span></div>`;
    if(now.length)h+=`<h2>هذا الشهر</h2><div class="card">${now.map(x=>row(x,tq(x.key,x.now),cost(x.now.cost,x.now.est))).join('')}</div>`;
    if(old.length)h+=`<h2>قبل هذا الشهر</h2><div class="card">${old.map(x=>row(x,`آخر مرة ${dlabel(x.last.date)}`,'')).join('')}</div>`;
    return h;
  }
  return h+`<div class="card">${L.map(x=>`<div class="row"><div class="main" data-act="logview" data-id="${esc(x.id)}"><div class="t">${esc(dfull(x.date))}</div><div class="s">${[`${(x.items||[]).length} ${(x.items||[]).length===1?'غرض':'أغراض'}`,logCost(x)?fmt(logCost(x)):'بدون كلفة',x.who?'كمّلها '+x.who:''].filter(Boolean).map(esc).join(' · ')}</div></div><button class="x" data-act="logdel" data-v="${esc(x.id)}">مسح</button></div>`).join('')}</div>${L.length>1?`<div style="text-align:center;margin-top:12px"><button class="linkbtn dng" data-act="logdel" data-v="all">امسح الكل</button></div>`:''}`;
}
function itemSheet(key){
  const x=itemStats().find(i=>i.key===key);if(!x)return;sheetKind='item';sheetId=key;
  const per=(n,a)=>a.times?kv(n,`${esc(tq(key,a))}${a.cost?`، ${esc(cost(a.cost,a.est))}`:''}`):kv(n,'ما اشتريتوا');
  showSheet(`<h3>${esc(key)}</h3><div class="how">${per('هذا الشهر',x.now)}${per('الشهر السابق',x.prev)}${kv('شكد تكفيكم',x.lasts?`${esc(qtyTxt(key,x.lastN))} تكفي ~${daysTxt(x.lasts)}`:'<small>تنحسب بعد 3 مرات شراء</small>')}</div>
  <h2>كل المشتريات</h2><div class="card">${x.buys.slice(0,40).map(y=>`<div class="row" style="min-height:48px"><div class="main"><div class="t">${esc(dlabel(y.date))}</div></div><span style="color:var(--mute)">${esc(qtyTxt(key,y.n))}</span><span class="amt">${esc(cost(y.price,y.est))}</span></div>`).join('')}</div>`);
}
/* ----- انشترى: آخر مسواق عند الزوجة ----- */
const newLogs=()=>S.shoplog.filter(l=>l.who!==undefined&&!l.got&&l.by!==S.uid&&Date.now()-(l.ts||0)<864e5).sort((a,b)=>(b.ts||0)-(a.ts||0));
function boughtBlock(){
  const N=newLogs();
  if(!N.length)return''; // بعد يوم يختفي، والقوائم تبقى بـ"السابق" بشاشة المسواق
  const open=pendingReq().filter(r=>!r.done),cx=cancelledForMe();
  return`<h2>🛍️ انشترى</h2>`+N.map((l,i)=>`<div class="card bought"><div class="ghd">${esc(l.who||'')} ${esc(dfull(l.date))}</div>${(l.items||[]).map(x=>`<div class="row" style="min-height:44px;padding-block:8px"><div class="main"><div class="t">${esc(x.title)}</div></div><span style="color:var(--mute)">${esc(qAmt(x.qty)?'':x.qty||'')}</span></div>`).join('')}${logCost(l)?totRow(logCost(l),l.id):''}${i===0&&open.length?`<div class="bx">بعده بالانتظار: ${esc(open.slice(0,8).map(r=>r.title).join('، '))}${open.length>8?'…':''}</div>`:''}${i===0&&cx.length?`<div class="bx">انلغى: ${esc(cx.map(r=>r.title).join('، '))}</div>`:''}<div style="padding:10px 14px"><button class="btn" style="width:100%" data-act="got" data-id="${esc(l.id)}">وصلت ✓</button></div></div>`).join('');
}
function logDelSheet(v){
  const xs=v==='all'?S.shoplog.slice():S.shoplog.filter(x=>x.id===v);if(!xs.length)return;
  const cost=sum(xs.filter(x=>x.tx),x=>x.cost);sheetKind='logdel';sheetId=v;
  showSheet(`<h3>${xs.length>1?`تمسح ${xs.length} قوائم؟`:'تمسح هذه القائمة؟'}</h3><p style="margin:0 0 14px">تنمسح عند الاثنين وما ترجع.${cost?` وتنشال كلفتها ${esc(fmt(cost))} من المصروف.`:''}</p>
  <div class="acts"><button class="btn dngb">امسح</button><button class="btn ghost" type="button" data-act="close">لا</button></div>`,async()=>{
    closeSheet();
    for(const x of xs){
      if(x.tx&&S.tx.some(t=>t.id===x.tx))await write(()=>db.collection('tx').doc(x.tx).delete());
      for(const r of S.req.filter(r=>r.archived&&r.log===x.id))await write(()=>db.collection('req').doc(r.id).delete());
      await write(()=>db.collection('shoplog').doc(x.id).delete());
    }
    toast('انمسح ✓');
  });
}
const totRow=(t,id)=>`<div class="row totr" data-act="logcost" data-id="${esc(id)}"><div class="main">الكلفة الكلية</div><span class="${t?'amt':'nc'}">${t?esc(fmt(t)):'أضف الكلفة'}</span></div>`;
function logSheet(id){
  const x=S.shoplog.find(y=>y.id===id);if(!x)return;sheetKind='log';sheetId=id;
  const tot=logCost(x);
  showSheet(`<h3>مسواق ${esc(dfull(x.date))}</h3><div class="card">${(x.items||[]).map(i=>{const pr=+i.price||qAmt(i.qty);return`<div class="row"><div class="main"><div class="t">${esc(i.title||i)}</div>${i.qty&&!qAmt(i.qty)?`<div class="s">${esc(i.qty)}</div>`:''}</div>${pr?`<span class="amt">${esc(fmt(pr))}</span>`:''}</div>`}).join('')}${totRow(tot,id)}</div>
  <div class="acts" style="margin-top:14px"><button class="btn" type="button" data-act="logrepeat" data-id="${esc(id)}">رجّعها للمسواق</button></div>`);
}
/* ----- الزوج والزوجة والأطفال ----- */
function addShopBox(){return`<form class="addshop" id="shopForm" autocomplete="off"><input id="shopIn" aria-label="أضف للمسواق"><button>+ للمسواق</button></form>`}
function secBlock(sec,title){const cfg=SEC[sec];return`<h2>${esc(title||cfg.name)} <button class="linkbtn" data-act="new" data-kind="${sec}">+ أضف</button></h2>`+vItems(sec)}
// المذكرة خاصة: الخادم نفسه ما يوصلها للطرف الثاني
const noteLink=()=>`<button class="linkrow" data-act="scr" data-v="notes"><span>📝 مذكرتي${S.note.length?` <small style="color:var(--mute)">${S.note.length}</small>`:''}</span><span class="go">‹</span></button>`;
function scrNotes(){
  const xs=S.note.slice().sort((a,b)=>(b.uts||b.ts||0)-(a.uts||a.ts||0));
  let h=`<div style="display:flex;gap:8px;margin-bottom:12px">${xs.length>4?`<input id="noteQ" class="srch" type="search" aria-label="بحث بالمذكرة" autocomplete="off">`:'<span style="flex:1;align-self:center;color:var(--mute);font-size:14px">🔒 تشوفها إنت بس</span>'}<button class="btn" data-act="new" data-kind="note">+ ملاحظة</button></div>`;
  if(xs.length)h+=`<div class="card" id="noteL">${xs.map(n=>`<div class="row"><div class="main" data-act="edit" data-kind="note" data-id="${esc(n.id)}"><div class="t">${esc(n.title)}</div>${n.note?`<div class="body">${esc(n.note)}</div>`:''}${n.remind?`<div class="s">${esc(remLabel(n.remind))}</div>`:''}</div></div>`).join('')}</div>`;
  return h;
}
document.addEventListener('input',e=>{if(e.target.id!=='noteQ')return;const q=e.target.value.trim();document.querySelectorAll('#noteL .row').forEach(r=>r.hidden=!!q&&!r.textContent.includes(q))});
// صفحة الزوج: سطر واحد للمسواق، والقائمة تنفتح من ينضغط
function wantedBlock(){
  const n=pendingReq().filter(r=>!r.done).length;if(!n)return'';
  return`<button class="linkrow" data-act="scr" data-v="shop" style="margin-bottom:10px"><span>🛒 المسواق المطلوب <small style="color:var(--mute)">${n} ${n===1?'غرض':'أغراض'}</small></span><span class="go">‹</span></button>`;
}
function scrHusb(){
  const c=S.car,ca=carAlerts();
  let h=addShopBox()+wantedBlock();
  if(myRole()!=='wife')h+=noteLink();
  h+=secBlock('h-repairs','إصلاحات المنزل');
  h+=secBlock('h-home');
  h+=secBlock('h-car');
  h+=`<div class="card" style="margin-top:10px"><div class="row"><div class="main" data-act="carprofile"><div class="t">${esc(c.model||'بيانات السيارة')}</div></div><span class="go" style="color:var(--mute)">‹</span></div>${ca.map(a=>`<div class="row"><div class="main"><div class="t">${esc(a.t)}</div><div class="s">${esc(a.s)}</div></div><span class="chip ${a.late?'late':'gold'}">${a.late?'متأخر':'قريب'}</span></div>`).join('')}</div>`;
  return h;
}
const DOW=['الأحد','الاثنين','الثلاثاء','الأربعاء','الخميس','الجمعة','السبت'];
const STARTER=[['غسل الصحون','day'],['ترتيب الغرف','day'],['تنظيف المطبخ','day'],['تنظيف الحمام','days',[4]],['تغيير الشراشف','days',[5]],['تنظيف الثلاجة','days',[4]],['مسح الأرضيات','days',[1,4]]];
function scrWife(){
  const rt=routineToday(),left=rt.filter(r=>!r.isDone).length;
  let h=addShopBox();
  h+=boughtBlock();
  if(myRole()!=='husband')h+=noteLink();
  h+=`<h2>روتين اليوم <small class="prog">${DOW[today().getDay()]}${rt.length?` · باقي ${left} من ${rt.length}`:''}</small></h2>`;
  if(rt.length)h+=`<div class="card">${rt.sort((a,b)=>a.isDone-b.isDone||(a.rtime||'99').localeCompare(b.rtime||'99')).map(r=>`<div class="row${r.isDone?' done':''}"><button class="check${r.isDone?' on':''}" data-act="rtoggle" data-id="${esc(r.id)}" aria-label="تم">${r.isDone?'✓':''}</button><div class="main" data-act="edit" data-kind="routine" data-id="${esc(r.id)}"><div class="t">${esc(r.title)}</div><div class="s">${esc(rLabel(r))}</div></div></div>`).join('')}</div>`;
  else if(!S.routine.length)h+=`<div class="card"><div class="empty" style="padding:16px"><button class="linkbtn" data-act="starter">+ أضيفي روتين جاهز</button></div></div>`;
  else h+=`<div class="allgood">ماكو شغل اليوم ✓</div>`;
  h+=`<div style="display:flex;gap:16px;margin-top:8px"><button class="linkbtn" data-act="new" data-kind="routine">+ شغلة للروتين</button>${S.routine.length?`<button class="linkbtn" data-act="rall">كل الروتين (${S.routine.length})</button>`:''}</div>`;
  h+=secBlock('w-laundry');
  h+=secBlock('w-home');
  h+=secBlock('w-clothes');
  return h;
}
/* ----- احتياجات المنزل الكمالية: قائمة الاثنين، بدون موعد، وتتأشر من تنشترى ----- */
function scrNeeds(){
  const all=S.items.filter(i=>i.sec==='need'),open=all.filter(i=>!i.done).sort((a,b)=>(a.ts||0)-(b.ts||0)),done=all.filter(i=>i.done).sort((a,b)=>(b.bdate||'').localeCompare(a.bdate||'')||(b.dts||0)-(a.dts||0));
  const row=i=>`<div class="row${i.done?' done':''}"><button class="check${i.done?' on':''}" data-act="itoggle" data-id="${esc(i.id)}" aria-label="${i.done?'رجّعها':'انشترت'}">${i.done?'✓':''}</button><div class="main" data-act="edit" data-kind="need" data-id="${esc(i.id)}"><div class="t">${esc(i.title)}</div><div class="s">${esc([i.done?'انشترت '+dfull(i.bdate||ymd(new Date(i.dts||Date.now()))):'انضافت '+dlabel(ymd(new Date(i.ts||Date.now()))),!i.done&&who(i.by)&&who(i.by)!=='أنت'?who(i.by):'',i.note].filter(Boolean).join(' · '))}</div></div>${+(i.done?i.paid:i.amount)?`<span class="amt">${i.done?'':'~'}${esc(fmt(i.done?i.paid:i.amount))}</span>`:''}</div>`;
  const est=sum(open,i=>i.amount),tot=sum(done,i=>i.paid),T=v=>v?`<div class="row totr"><div class="main">المجموع</div><span class="amt">${v}</span></div>`:'';
  let h=`<form class="addshop secForm2" data-sec="need" autocomplete="off"><input aria-label="أضف للقائمة"><button>أضف</button></form>`;
  h+=open.length?`<h2>نريد نشتري <small>${open.length}</small></h2><div class="card">${open.map(row).join('')}${T(est?'~'+esc(fmt(est)):'')}</div>`:'';
  if(done.length)h+=`<h2>انشترت <small>${done.length}</small></h2><div class="card">${done.map(row).join('')}${T(tot?esc(fmt(tot)):'')}</div>`;
  return h;
}
function needBuySheet(i){
  sheetKind='needbuy';sheetId=i.id;
  showSheet(`<h3>اشتريتوا: ${esc(i.title)}</h3>${fld('fAmt','بشكد؟ (اختياري)',+i.amount?comma(i.amount):'','inputmode="numeric"')}${fld('fDate','تاريخ الشراء',ymd(new Date()),'type="date"')}
  <div class="note" style="text-align:start;margin:-4px 0 10px">المبلغ ينحسب ضمن المصاريف الجارية.</div><div class="acts"><button class="btn">انشترت ✓</button></div>`,async()=>{
    const a=num(g('#fAmt')),date=g('#fDate')||ymd(new Date());closeSheet();let tx=null;
    if(a){let ref=null;if(!await write(async()=>{ref=await db.collection('tx').add({type:'expense',amount:a,cat:SEC.need.buy,date,note:i.title,item:i.id,ts:Date.now(),by:S.uid||''})}))return;tx=ref.id}
    await write(()=>db.collection('items').doc(i.id).update({done:true,dts:Date.now(),bdate:date,paid:a||'',tx}));toast('انشترت ✓');
  });
}
function routineAllSheet(){
  sheetKind='rall';sheetId='r';
  const xs=S.routine.slice().sort((a,b)=>(rMode(a)>rMode(b)?1:-1)||(a.ts||0)-(b.ts||0));
  showSheet(`<h3>كل الروتين</h3><div class="card">${xs.map(r=>`<div class="row"><div class="main" data-act="edit" data-kind="routine" data-id="${esc(r.id)}"><div class="t">${esc(r.title)}</div><div class="s">${esc(rLabel(r))}</div></div><button class="x" data-act="del" data-kind="routine" data-id="${esc(r.id)}">حذف</button></div>`).join('')}</div>`);
}
function scrKids(){
  let h=addShopBox();
  const ks=S.kids.slice().sort((a,b)=>(a.ts||0)-(b.ts||0));
  if(!ks.length)return h+`<div class="card"><div class="empty" style="padding:16px"><button class="linkbtn" data-act="newkid">+ طفل</button></div></div>`;
  for(const k of ks){
    h+=`<h2><button class="kidn" data-act="editkid" data-id="${esc(k.id)}">🧒 ${esc(k.name)}</button> <button class="linkbtn" data-act="new" data-kind="kid" data-kid="${esc(k.id)}">+ ملاحظة</button></h2>`;
    h+=vItems('kid',i=>i.kid===k.id);
  }
  h+=`<div style="margin-top:16px"><button class="linkbtn" data-act="newkid">+ طفل</button></div>`;
  return h;
}
function kidSheet(id){
  const k=id?S.kids.find(x=>x.id===id)||{}:{};sheetKind='kidp';sheetId=id||null;
  showSheet(`<h3>${id?'تعديل':'طفل جديد'}</h3>${fld('fName','الاسم',k.name)}
  <div class="acts"><button class="btn">حفظ</button></div>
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
  for(const i of dueItems())if(i.due===ds)out.push({t:'🔧 '+i.title,s:'آخر موعد',dot:1,act:`data-act="edit" data-kind="${i.sec}" data-id="${esc(i.id)}"`});
  for(const n of S.note)if(n.remind&&n.remind.slice(0,10)===ds)out.push({t:'📝 '+n.title,s:t12(n.remind.slice(11)),dot:1,act:`data-act="edit" data-kind="note" data-id="${esc(n.id)}"`});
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
  if(s==='needs')return scrNeeds();
  if(s==='notif')return scrNotif();
  if(s==='archive')return scrArchive();
  if(s==='plan')return scrPlan();
  if(s==='prices'||s==='staples')return scrPrices();
  if(s==='cal')return scrCal();
  if(s==='notes')return scrNotes();
  if(s==='spend')return vMoney();
  if(s==='fixed')return vOb();
  return scrHome();
}
function go(scr){if(scr==='shop'&&!['archive','prices','shop'].includes(S.screen))SCR_BACK.shop=S.screen==='husb'?'husb':'home';if(scr==='notes')SCR_BACK.notes=S.screen==='wife'?'wife':'husb';if(scr==='budget'&&S.screen==='home')S.bOpen=null;if(scr==='spend'||scr==='fixed')S.month=curCyc();S.screen=scr;S.gOpen=null;render();scrollTo(0,0);syncHist()}
const goBought=()=>{closeSheet();go(myRole()==='husband'?'archive':'wife')};
/* زر العودة بالمتصفح (وبالتطبيق المنصّب من المتصفح): كل شاشة أو نافذة تنفتح إلها خطوة بسجل المتصفح،
 * فالعودة ترجّع خطوة وحدة داخل بيتنا، وما يطلع إلا من الرئيسية. تطبيق الأندرويد عنده backButton */
let HS=[0],histSkip=0,histT=null;
const histDepth=()=>{let n=0,x=S.screen;while(x&&x!=='home'&&n<6){x=SCR_BACK[x]||'home';n++}return n+(sheetKind?1:0)};
function syncHist(){if(NATIVE)return;clearTimeout(histT);histT=setTimeout(()=>{
  if(histSkip)return;const w=histDepth();let back=0;
  while(HS.length>1&&HS[HS.length-2]>=w){HS.pop();back++}
  if(back){histSkip=1;history.go(-back);return} // يكمل من popstate
  const top=HS[HS.length-1];
  if(top<w){HS.push(w);history.pushState({d:w,i:HS.length-1},'')}
  else if(top>w){HS[HS.length-1]=w;history.replaceState({d:w,i:HS.length-1},'')}
},0)}
function goBack(){if(sheetKind){closeSheet();return true}if(S.screen==='home')return false;go(SCR_BACK[S.screen]||'home');return true}

/* ---------- تطبيق الأندرويد: إشعارات على الجهاز ---------- */
const CAP=window.Capacitor,NATIVE=!!(CAP&&CAP.isNativePlatform&&CAP.isNativePlatform());
if(!NATIVE){
  const i0=(history.state&&history.state.i)||0;if(i0>0){histSkip=1;history.go(-i0)}
  addEventListener('popstate',e=>{
    if(histSkip){histSkip=0;syncHist();return}
    const st=e.state||{},d=st.d||0;HS=HS.slice(0,Math.min(HS.length,(st.i||0)+1));
    for(let n=0;n<8&&histDepth()>d&&goBack();n++);
    syncHist();
  });
}
const PL=n=>NATIVE&&CAP.Plugins?CAP.Plugins[n]:null;
const LN=PL('LocalNotifications'),BR=PL('CapacitorBackgroundRunner'),BAT=PL('Battery'),CApp=PL('App'),PU=PL('BayPush');
let lnSig='',lnTimer=null,batOff=false,batBrand='';
const CH='home'; // قناة بأولوية عالية: صوت واهتزاز وتطلع فوق الشاشة
async function checkBat(){if(!BAT)return;try{const r=await BAT.status(),off=!r.ignoring;batBrand=String(r.brand||'').toLowerCase();if(off!==batOff){batOff=off;render()}if(sheetKind==='settings')paintPush()}catch(e){}}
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
  // المذكرة: موجودة على جهاز صاحبها بس
  for(const n of S.note)if(n.remind){const[d,tm]=n.remind.split('T');if(!tm)continue;const[hh,mm]=tm.split(':').map(Number);const at=pd(d);at.setHours(hh,mm,0,0);push(at,`📝 ${n.title}`)}
  // المهلة: بنصها، قبلها بيوم، بيومها، وبعدها كل يوم لحد ما تخلص
  if(forMe('husband'))for(const i of dueItems()){const d=pd(i.due),len=Math.round((d-pd(i.dueFrom||i.due))/864e5),offs=new Set([1,0]);if(len>=3)offs.add(Math.ceil(len/2));for(let k=Math.max(1,-dueN(i));k<=Math.max(1,-dueN(i))+30;k++)offs.add(-k);for(const o of offs)add(d,o,`🔧 ${i.title}: ${dueLabel(o)}`)}
  // الروتين بوقته
  if(forMe('wife'))for(const r of S.routine)if(r.rtime){const[hh,mm]=r.rtime.split(':').map(Number),m=rMode(r),dd=rDays(r);for(let k=0;k<7;k++){const at=new Date(t.getFullYear(),t.getMonth(),t.getDate()+k,hh,mm,0);if(m==='days'&&!dd.includes(at.getDay()))continue;if(k===0&&rDone(r))continue;if(m==='week'&&rDone(r))continue;push(at,`🧹 ${r.title}`)}}
  // اللي ما اندفع: تنبيه قبل نهاية الشهر بـ٣ أيام، وأول يوم بالشهر الجديد إنه صار دبل، وبعدها كل ٣ أيام
  if(role!=='wife'){const c=curCyc(),end=pd(cycEnd(c)),at9=(d,n)=>new Date(d.getFullYear(),d.getMonth(),d.getDate()+n,9,0,0);
    for(const o of S.ob.filter(isMonthly)){const W=owed(o),A=arrears(o);if(!W.length)continue;const tot=n=>fmt(o.amount*n);
      if(W.every(x=>x.d<=end)){push(at9(end,-2),`💳 ${o.name} بعده ما اندفع. إذا عبر الشهر يصير ${dbl(W.length+1)}: ${tot(W.length+1)}`);push(at9(end,1),`⚠️ ${o.name} صار ${dbl(W.length+1)} هذا الشهر: ${tot(W.length+1)}، لأن ما اندفع ${mNames(W)}`)}
      if(A.length)for(let i=0;i<30;i+=3)push(at9(pd(cycStart(c)),i),`💳 ${o.name} ${W.length>1?`${dbl(W.length)}: ${tot(W.length)}`:tot(1)}، ما اندفع ${mNames(A)}`)}}
  // تذكير المسواق بالأيام والساعة اللي اختاروها (للزوج بس)
  const open=pendingReq().filter(r=>!r.done);
  const sr=shopRem();if(role!=='wife'&&!sr.off&&(open.length||sr.days.length<7)){const[hh,mm]=sr.time.split(':').map(Number),names=open.slice(0,5).map(r=>r.title).join('، ')+(open.length>5?'…':'');
    for(let i=0;i<14;i++){const at=new Date(t.getFullYear(),t.getMonth(),t.getDate()+i,hh,mm,0);if(sr.days.includes(at.getDay()))push(at,open.length?`🛒 أكو ${open.length} ${open.length===1?'غرض':'أغراض'} بالمسواق بالانتظار: ${names}`:'🛒 اليوم يوم المسواق، اكتبوا القائمة')}}
  return Object.entries(out).sort((a,b)=>a[0]-b[0]).slice(0,120);
}
function nativeReschedule(){if(!LN||!S.loaded)return;clearTimeout(lnTimer);lnTimer=setTimeout(doReschedule,2500)}
async function doReschedule(){
  try{
    const perm=await LN.checkPermissions();if(perm.display!=='granted')return;
    const plan=plannedReminders(),extra=extraNotifs(),sig=JSON.stringify([plan,extra]);if(sig===lnSig)return;lnSig=sig;
    const pend=await LN.getPending();const mine=(pend.notifications||[]).filter(n=>(n.id>=100000&&n.id<200000)||(n.id>=210000&&n.id<220000)||(n.id>=230000&&n.id<240000));
    if(mine.length)await LN.cancel({notifications:mine.map(n=>({id:n.id}))});
    const list=plan.map(([at,lines],i)=>({id:100000+i,title:lines.length>1?`بيتنا · ${lines.length} تذكيرات`:'بيتنا · تذكير',body:lines.length>1?lines.join(' | '):lines[0],largeBody:lines.join('\n'),smallIcon:'ic_stat_notify',schedule:{at:new Date(+at),allowWhileIdle:true}})).concat(extra);
    if(list.length)await LN.schedule({notifications:list.map(n=>({...n,channelId:CH}))});
  }catch(e){console.warn('reschedule',e)}
}
// إشعار "صرفت شي اليوم؟" الساعة ٩ بالليل، وتنبيه الميزانية، وخلاصة الشهر
function extraNotifs(){
  const out=[],now=Date.now(),t=today(),tk=ymd(t);
  const logged=myToday()>0||LS.get('nospend')===tk;
  for(let k=0;k<7;k++){const at=new Date(t.getFullYear(),t.getMonth(),t.getDate()+k,21,0,0);if(+at<=now+60000||(k===0&&logged))continue;out.push({id:210000+k,title:'بيتنا',body:'💸 صرفت شي اليوم؟ اكتب المبلغ هنا',actionTypeId:'SPEND',extra:{kind:'spend',day:ymd(at)},smallIcon:'ic_stat_notify',schedule:{at,allowWhileIdle:true}})}
  const cy=curCyc(),al=budgetAlert(),ak=cy+':'+(al?al.lvl:0),prev=LS.get('balert')||'';
  if(al&&(prev.slice(0,7)!==cy||+prev.slice(8)<al.lvl)){LS.set('balert',ak);out.push({id:220000+al.lvl,title:'بيتنا · الميزانية',body:al.text+' — '+(al.tips[0]||''),largeBody:[al.text,...al.tips.map(x=>'• '+x)].join('\n'),extra:{kind:'budget'},smallIcon:'ic_stat_notify',schedule:{at:new Date(now+5000),allowWhileIdle:true}})}
  // يوم الراتب: تحديد ميزانية الشهر الجديد، ويتكرر يومين إذا ما انحددت
  if(myRole()!=='wife')for(const n of[0,1]){const k=shiftMonth(curCyc(),n);if(k<=CYC0||cycDoc(k))continue;const d0=pd(cycDflt(k));for(let j=0;j<3;j++){const at=new Date(d0.getFullYear(),d0.getMonth(),d0.getDate()+j,10,0,0);if(+at>now+60000)out.push({id:230000+n*10+j,title:'بيتنا',body:'💰 نزل الراتب؟ يلا نحدد مصاريف الشهر الجديد',extra:{kind:'start'},smallIcon:'ic_stat_notify',schedule:{at,allowWhileIdle:true}})}}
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
  if(ex.kind==='start'){go('home');startSheet();return}
}
async function nativeConfigRunner(){
  if(!BR)return;const h=Store.meta.household;if(!h||!h.cal_token||!S.uid)return;
  try{await BR.dispatchEvent({label:'com.bayitana.check',event:'config',details:{url:window.BAYITANA_CONFIG.supabaseUrl,token:h.cal_token,uid:S.uid}})}catch(e){console.warn('runner',e)}
}
// فتح الشاشة اللي يقصدها الإشعار
const openFrom=v=>{if(v==='shop')go('shop');else if(v==='bought')goBought();else if(v==='budget')go('budget')};
/* تسجيل الموبايل عند الخادم حتى يدز الإشعار مباشرة، والتطبيق مسدود.
 * pushSt: '' ما نعرف بعد، 'ok' مسجّل، 'wait' ينتظر نت، 'fail' خدمات غوغل رفضت */
let pushSt='',pushBusy=false,pushAt=0;
async function pushInit(force){
  if(!PU||pushBusy||!S.uid||(!force&&pushSt==='ok'&&Date.now()-pushAt<12*3600e3))return pushSt;pushBusy=true;
  try{
    if(!navigator.onLine){pushSt=pushSt||'wait';return pushSt}
    // أول تسجيل يفشل أحياناً من خدمات غوغل، فنعيد المحاولة
    for(let n=0;n<4;n++){let st='';
      await PU.register({vapid:window.BAYITANA_CONFIG.vapidPublic});
      for(let i=0;i<12&&!st;i++){await new Promise(f=>setTimeout(f,1500));const r=await PU.get();
        if(r.error)st='fail';else if(r.endpoint){await Store.saveNativePush(r);st='ok';pushAt=Date.now()}}
      pushSt=st||'fail';if(pushSt==='ok')break;
      await new Promise(f=>setTimeout(f,8000*(n+1)))}
    if(!pushSt)pushSt='fail';
  }catch(e){console.warn('push',e);pushSt=navigator.onLine?'fail':'wait'}finally{pushBusy=false;if(sheetKind==='settings')paintPush()}
  return pushSt;
}
async function nativeInit(){
  if(!NATIVE)return;
  try{const p=await LN.checkPermissions();if(p.display==='prompt'||p.display==='prompt-with-rationale')await LN.requestPermissions()}catch(e){}
  try{await LN.createChannel({id:CH,name:'بيتنا',description:'تذكيرات البيت',importance:4,visibility:1,vibration:true})}catch(e){console.warn('channel',e)}
  checkBat();
  try{await LN.registerActionTypes({types:[{id:'SPEND',actions:[{id:'amt',title:'سجّل المبلغ',input:true,inputButtonTitle:'حفظ',inputPlaceholder:'المبلغ بالدينار'},{id:'none',title:'ما صرفت'}]}]});LN.addListener('localNotificationActionPerformed',onNotifAction)}catch(e){console.warn('actions',e)}
  if(BR)try{BR.addListener('backgroundRunnerNotificationReceived',e=>{if(!e)return;if(e.actionTypeId==='SHOP')go('shop');else if(e.actionTypeId==='BOUGHT')goBought()})}catch(e){}
  if(PU)try{PU.addListener('open',e=>openFrom(e&&e.go));openFrom((await PU.launch()).go)}catch(e){}
  nativeReschedule();setTimeout(nativeConfigRunner,4000);setTimeout(()=>pushInit(),5000);
  if(CApp)CApp.addListener('backButton',()=>{if(!goBack())CApp.exitApp()});
  if(CApp)CApp.addListener('appStateChange',st=>{if(st.isActive){Store.syncNow();nativeReschedule();checkBat();pushInit()}});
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
    if(await pushInit(true)==='ok'){const n=await Store.testPush(20);if(n)return'push'}
    await LN.schedule({notifications:[{id:199999,title:'بيتنا',body:'الإشعارات تشتغل ✓',channelId:CH,smallIcon:'ic_stat_notify',schedule:{at:new Date(Date.now()+60000),allowWhileIdle:true}}]});lnSig='';nativeReschedule();return'ok'}catch(e){return String(e.message||e)}
}

let nlN=0;setInterval(()=>{if(!db||!S.loaded)return;const n=newLogs().length;if(n!==nlN){nlN=n;if(!sheetKind)render()}},60000);
if(WARM)setInterval(()=>{if(db&&BayArt.phase()!==lastPh)paintTheme()},60000);
/* ---------- التشغيل ---------- */
let started=false;
function startApp(){
  gate.hidden=true;gate.innerHTML='';$('#app').hidden=false;
  if(started){render();return}started=true;
  db=Store.db;user=Store.user;S.uid=Store.meta.uid;
  Store.onStatus(paintSync);Store.onStatus(st=>{if(st.state==='ok'&&!st.pending)checkLogs()});
  const cols=['ob','tx','tasks','shop','req','staples','plan','routine','shoplog','items','profiles','kids','nudge','notif','note','cycles','savings','undo'];
  for(const k of cols)db.collection(k).onSnapshot(s=>{S[k]=s.docs.map(d=>({...d.data(),id:d.id}));S.loaded=1;render();if(k==='shop'&&S.shop.length)migrateShop();if(k==='undo'&&S.undo.length)purgeUndo();if(k==='tx')checkWeek();if(k==='shoplog')checkLogs()});
  setInterval(autoReset,60*60*1000);document.addEventListener('visibilitychange',()=>{if(document.visibilityState==='visible')autoReset()});
  db.doc('settings/main').onSnapshot(s=>{S.settings=s.exists?{...s.data()}:{};render()});
  db.doc('settings/week').onSnapshot(s=>{S.weekDoc=s.exists?{...s.data()}:{};S.weekReady=1;checkWeek()});
  db.doc('settings/car').onSnapshot(s=>{S.car=s.exists?{...s.data()}:{};render()});
  render();nativeInit();
  if(/^#(shop|bought|budget)$/.test(location.hash)){const v=location.hash.slice(1);history.replaceState(null,'',location.pathname);setTimeout(()=>openFrom(v),300)}
  if(navigator.serviceWorker)navigator.serviceWorker.addEventListener('message',e=>{if(e.data)openFrom(e.data.go)});
}
function route(r){if(r==='ready')startApp();else if(r==='household')showHousehold();else showAuth()}
Store.init().then(route).catch(e=>{console.error(e);showAuth('تعذّر تشغيل التطبيق: '+(e.message||e))});
})();
