/* بيتنا — الثيم الهادئ: ظل بيت بسيط بلون واحد، وضوء الشبابيك بالغروب والليل هو اللون الوحيد. يشتغل بدون نت. */
(function(){
function phase(d){
  d=d||new Date();const h=d.getHours()+d.getMinutes()/60,m=d.getMonth()+1;
  const set=m>=11||m<=2?17:m>=5&&m<=8?19.5:18.3,rise=m>=11||m<=2?6.5:5.5;
  return h<rise||h>=set+.6?'night':h<11?'morning':h<set-1.6?'day':'dusk';
}
const greet=d=>{const h=(d||new Date()).getHours();return h>=4&&h<12?'صباح الخير':'مساء الخير'};
const sq=(x,y,w,h)=>`<rect class="w" x="${x}" y="${y}" width="${w}" height="${h}" rx="1.5"/>`;
const wide=p=>`<svg class="scene" viewBox="0 0 390 150" preserveAspectRatio="none" aria-hidden="true">${p}</svg>`;
const scene=()=>wide('<path class="g1" d="M0 118c60-22 130-20 200-8s130 8 190-6v46H0z"/>')+`<svg class="scene" viewBox="0 0 390 150" preserveAspectRatio="xMinYMax meet" aria-hidden="true">
  <circle class="orb" cx="164" cy="58" r="12"/>
  <g class="smoke"><circle cx="93" cy="60" r="3"/><circle cx="93" cy="60" r="3.8"/></g>
  <path class="t" d="M31 128v-14h3v14z"/><ellipse class="t" cx="32.500" cy="105" rx="11" ry="14"/>
  <path class="b" d="M52 128V95h-5a1.500 1.500 0 0 1-1-2.600L74 68.500a3 3 0 0 1 4 0l11 9.600V66h8v19l9 7.400a1.500 1.500 0 0 1-1 2.600h-5v33z"/>
  ${sq(60,100,10,10)}${sq(82,100,10,10)}<path class="w" d="M71 88a5 5 0 0 1 10 0z"/><path class="d" d="M71 128v-12a5 5 0 0 1 10 0v12z"/>
</svg>`+wide('<path class="g2" d="M0 130c70-10 150-6 220 0s120 4 170-2v22H0z"/>');
window.BayArt={phase,greet,scene};
})();
