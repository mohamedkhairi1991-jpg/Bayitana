/* بيتنا — رسومات الثيم: مشهد البيت (يتغير حسب الوقت) ورسمة لكل مربع. كلها مرسومة هنا وتشتغل بدون نت. */
(function(){
// الأوقات: الصبح، النهار، الغروب، الليل. الغروب يتبع الموسم بالموصل تقريباً
function phase(d){
  d=d||new Date();const h=d.getHours()+d.getMinutes()/60,m=d.getMonth()+1;
  const set=m>=11||m<=2?17:m>=5&&m<=8?19.5:18.3,rise=m>=11||m<=2?6.5:5.5;
  return h<rise||h>=set+.6?'night':h<11?'morning':h<set-1.6?'day':'dusk';
}
const greet=d=>{const h=(d||new Date()).getHours();return h>=4&&h<12?'صباح الخير':'مساء الخير'};
const arch=(x,y,w,h,c)=>`<path class="${c}" d="M${x} ${y+h}V${y+w/2}a${w/2} ${w/2} 0 0 1 ${w} 0V${y+h}z"/>`;
// شباك موصلي: إطار مرمر وقوس وقاطع
const win=(x,y,w,h)=>arch(x-2.5,y-2.5,w+5,h+5,'marble')+arch(x,y,w,h,'glass')+`<path class="bar" d="M${x+w/2} ${y}V${y+h}M${x} ${y+h*.55}H${x+w}"/>`;
const leafy=(x,y,s)=>`<g transform="translate(${x} ${y}) scale(${s})"><path class="trunk" d="M-3 0c2-12-3-20-9-28l4-2c4 5 7 9 8 14 1-9 5-14 11-18l3 3c-8 7-11 16-10 31z"/><g class="sway"><ellipse class="lf2" cx="-13" cy="-38" rx="17" ry="13"/><ellipse class="lf2" cx="14" cy="-41" rx="18" ry="14"/><ellipse class="lf1" cx="0" cy="-50" rx="21" ry="15"/><ellipse class="lf3" cx="-5" cy="-55" rx="10" ry="6"/><ellipse class="lf3" cx="15" cy="-46" rx="7" ry="4"/></g></g>`;
const palm=(x,y,s)=>`<g transform="translate(${x} ${y}) scale(${s})"><path class="trunk" d="M-3 0C-1-24 0-44 3-62l5 1C5-42 4-22 5 0z"/><g class="sway slow">${[[-34,-12],[-27,8],[-16,-24],[34,-14],[28,6],[17,-26],[2,-30]].map(([dx,dy])=>`<path class="frond" d="M5-62q${dx*.5} ${dy-10} ${dx} ${dy+6}q${-dx*.25} ${-dy*.2-4} ${-dx} ${-dy-6}z"/>`).join('')}</g></g>`;
const cloud=(x,y,s,c)=>`<g class="cloud ${c}"><g transform="translate(${x} ${y}) scale(${s})"><rect x="0" y="10" width="78" height="15" rx="7.5"/><rect x="14" y="0" width="38" height="22" rx="11"/><rect x="38" y="4" width="28" height="18" rx="9"/></g></g>`;
function scene(){
  const stars=[[24,30],[58,62],[96,22],[130,74],[152,34],[196,18],[214,66],[262,28],[300,84],[338,26],[372,60],[18,96],[250,96],[386,104]];
  return`<svg class="scene" viewBox="0 0 400 290" preserveAspectRatio="xMidYMax slice" aria-hidden="true">
  <defs><linearGradient id="sky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" class="s1"/><stop offset="1" class="s2"/></linearGradient>
  <clipPath id="moonC"><path d="M0-40H60V60H-60V-40zM-12-20a17 17 0 1 0 0 26a17 17 0 1 0 0-26" clip-rule="evenodd"/></clipPath></defs>
  <rect width="400" height="290" fill="url(#sky)"/>
  <g class="stars">${stars.map(([x,y],i)=>`<circle cx="${x}" cy="${y}" r="${i%3?1.1:1.7}" style="animation-delay:${-(i*.7)}s"/>`).join('')}</g>
  <g class="orb"><circle class="halo" r="46"/><circle class="halo" r="32"/><circle class="disc" r="20"/></g>
  <g class="moon"><circle class="halo" r="34"/><path class="mn" d="M8-19A20 20 0 1 0 19 8A16 16 0 0 1 8-19z"/></g>
  ${cloud(6,112,.95,'c1')}${cloud(312,140,.6,'c2')}
  <path class="h1" d="M0 196c40-26 84-30 128-14s78 10 118-10 104-22 154 6v112H0z"/>
  <path class="river" d="M0 214c70-14 120 6 190 2s140-18 210-6v20H0z"/>
  <path class="h2" d="M0 226c60-22 120-14 190-4s140-10 210-12v80H0z"/>
  ${palm(344,226,.95)}${palm(372,232,.72)}
  <g class="smoke"><circle cx="167" cy="118" r="5"/><circle cx="167" cy="118" r="6"/><circle cx="167" cy="118" r="7"/></g>
  <g class="house">
    <rect class="wall2" x="196" y="176" width="86" height="72"/><rect class="trim" x="192" y="170" width="94" height="8" rx="2"/>
    <rect class="wall2" x="160" y="122" width="13" height="22"/><rect class="trim" x="157" y="118" width="19" height="6" rx="1.5"/>
    <rect class="wall1" x="92" y="140" width="110" height="108"/>
    <path class="trim" d="M88 134h118v8H88zM92 126h10v9H92zM112 126h10v9h-10zM132 126h10v9h-10zM152 126h8v9h-8zM176 126h6v9h-6zM192 126h10v9h-10z"/>
    <path class="stone" d="M98 166h12M104 178h10M184 168h12M178 214h14M98 226h9M206 190h12M262 234h12M266 192h10"/>
    <rect class="trim" x="92" y="190" width="110" height="3"/>
    ${win(108,153,19,28)}${win(137.5,153,19,28)}${win(167,153,19,28)}
    ${arch(130,200,34,48,'marble')}${arch(134,204,26,44,'door')}<path class="bar" d="M147 206v42"/><circle class="knob" cx="143" cy="230" r="1.6"/><circle class="knob" cx="151" cy="230" r="1.6"/>
    ${win(106,207,14,24)}${win(174,207,14,24)}
    ${arch(210,192,24,56,'shade')}${arch(244,192,24,56,'shade')}${arch(206,188,32,4,'none')}
    <path class="arcline" d="M208 248V204a14 14 0 0 1 28 0V248M242 248V204a14 14 0 0 1 28 0V248"/>
    <circle class="lamp" cx="222" cy="206" r="9"/><circle class="bulb" cx="222" cy="206" r="2.6"/>
    <path class="pot" d="M248 240h14l-2 9h-10z"/><ellipse class="lf1" cx="255" cy="235" rx="10" ry="8"/><circle class="fl" cx="251" cy="232" r="1.8"/><circle class="fl" cx="258" cy="235" r="1.8"/><circle class="fl" cx="256" cy="229" r="1.8"/>
  </g>
  <path class="h3" d="M0 250c50-14 96-8 150-4s120 6 170-2 60-8 80-4v50H0z"/>
  <path class="path" d="M136 247h24c2 14 10 26 34 43h-56c-6-16-6-30-2-43z"/>
  ${leafy(52,262,1.15)}${leafy(300,258,.8)}
  <g class="lf1"><ellipse cx="96" cy="252" rx="13" ry="8"/><ellipse cx="192" cy="252" rx="10" ry="6"/></g>
  </svg>`;
}
// رسمة صغيرة ملوّنة لكل مربع
const A={
 budget:'<path fill="#fff" fill-opacity=".75" stroke="#6d7f4c" stroke-width="2" d="M18 22h28v4c5 3 8 7 8 13v10a7 7 0 0 1-7 7H17a7 7 0 0 1-7-7V39c0-6 3-10 8-13z"/><path fill="#e2a33c" d="M12 40h40v9a5 5 0 0 1-5 5H17a5 5 0 0 1-5-5z"/><g fill="#f2c462" stroke="#c98722" stroke-width="1.5"><ellipse cx="22" cy="40" rx="8" ry="3.4"/><ellipse cx="42" cy="40" rx="8" ry="3.4"/><ellipse cx="32" cy="37" rx="8" ry="3.4"/><ellipse class="coin" cx="32" cy="10" rx="7" ry="7"/></g><rect x="16" y="17" width="32" height="6" rx="3" fill="#6d7f4c"/>',
 shop:'<g><ellipse cx="22" cy="25" rx="7" ry="9" fill="#6f9447"/><path d="M22 34c-4-10-3-20 0-24 3 4 4 14 0 24z" fill="#8bb05c"/><circle cx="34" cy="25" r="8.5" fill="#d8563c"/><path d="M34 17c-2-1-4 0-5 1 2 1 4 1 5 0 1 1 3 1 5 0-1-1-3-2-5-1z" fill="#5d7c37"/><path d="M42 28 52 9c3-1 5 1 4 4L49 30z" fill="#e8c48b"/><path d="M50 14l4 2M47 20l4 2" stroke="#c4934e" stroke-width="1.6"/></g><path fill="#c98d4f" d="M8 29h48l-5 24a5 5 0 0 1-5 4H18a5 5 0 0 1-5-4z"/><path d="M10 37h44M12 45h40M20 30l3 26M32 30v26M44 30l-3 26" stroke="#a56c33" stroke-width="1.8" fill="none"/><rect x="6" y="26" width="52" height="6" rx="3" fill="#b47940"/>',
 kids:'<path d="M32 40c-6 6 4 9-2 16" stroke="#8a6b52" stroke-width="1.8" fill="none"/><g class="kite"><path d="M32 4 50 22 32 42 14 22z" fill="#5a9bb0"/><path d="M32 4 50 22H32z" fill="#e9b04c"/><path d="M32 42 14 22h18z" fill="#d8694c"/><path d="M32 4v38M14 22h36" stroke="#fff" stroke-width="1.6"/></g><path d="M26 47l5 3-5 3zM36 47l-5 3 5 3z" fill="#e9b04c"/>',
 husb:'<path d="M24 24v-6a4 4 0 0 1 4-4h8a4 4 0 0 1 4 4v6" fill="none" stroke="#6b5a46" stroke-width="3.4"/><g transform="rotate(-24 20 20)"><rect x="17" y="6" width="5" height="24" rx="2" fill="#b98a55"/><path d="M10 4h16a4 4 0 0 1 4 4v3H10z" fill="#75838a"/></g><path d="M47 6a7 7 0 0 0-4 12v12h8V18a7 7 0 0 0-4-12v7l-3 2z" fill="#93a1a7" transform="rotate(14 47 18)"/><rect x="7" y="25" width="50" height="30" rx="5" fill="#4f7f8d"/><rect x="7" y="35" width="50" height="4" fill="#3d6572"/><rect x="27" y="32" width="10" height="10" rx="2.5" fill="#efc56b"/>',
 wife:'<path fill="#e6b98c" d="M10 28 32 9l22 19v25a3 3 0 0 1-3 3H13a3 3 0 0 1-3-3z"/><path d="M5 30 32 7l27 23" stroke="#a3583a" stroke-width="5" fill="none" stroke-linecap="round" stroke-linejoin="round"/><path fill="#fff6e6" d="M25 56V40a7 7 0 0 1 14 0v16z"/><path fill="#b7485b" d="M32 37c-2-4-8-3-8 1 0 4 5 7 8 9 3-2 8-5 8-9 0-4-6-5-8-1z" transform="translate(0 -12)"/><path fill="#7d9a52" d="M9 56c0-5 3-8 7-8s6 3 6 8zM42 56c0-5 3-8 7-8s6 3 6 8z"/>'
};
const tile=k=>`<svg class="art" viewBox="0 0 64 60" aria-hidden="true">${A[k]||''}</svg>`;
window.BayArt={phase,greet,scene,tile};
})();
