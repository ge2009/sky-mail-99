// Each destination has its own sky, terrain, local landmark and flying decorations.
const routes=[
 null,
 ['#5acaff','#ffeeb9','#70cd96','#3cb879','风车转呀转，送信去花田！'],
 ['#ffadbf','#ffe8c5','#ff96a4','#b8cb51','草莓成熟啦，穿过甜甜的果园！'],
 ['#59d6bc','#fff5b9','#64bfa6','#1d947d','竹叶沙沙响，跟着熊猫找竹林！'],
 ['#ffb433','#fff4ac','#efac49','#e67e37','嗡嗡嗡，蜜蜂带路去蜂巢！'],
 ['#73b5ff','#feddff','#b19be7','#a57fda','穿过彩虹门，寻找七彩云！'],
 ['#ff9170','#fff1a3','#ffa449','#589e65','夕阳下的橘子树，亮起小灯笼！'],
 ['#609ccd','#e3f8ff','#a9d7f1','#76badc','飞过雪山，去看企鹅滑冰！'],
 ['#242558','#855bc9','#674599','#372e72','点亮小星星，飞进银河！'],
 ['#141b4c','#436dbe','#334980','#243065','绕过月亮，和小虎一起看地球！']
];
function landmark(i){
 const seed=(n,fn)=>Array.from({length:n},(_,j)=>fn(j)).join('');
 const g=(x,y,s,shape,a=0)=>`<g transform="translate(${x} ${y}) rotate(${a}) scale(${s})">${shape}</g>`;
 const berry=`<path fill="#ff485f" stroke="#ab3547" stroke-width="4" d="M0-36C43-58 73-8 13 42Q0 54-13 42C-73-8-43-58 0-36"/><path fill="#55b852" stroke="#337342" stroke-width="3" d="M0-36Q-26-64-31-27L-12-30L-19-12L0-23L21-13L13-32L32-28Q25-59 0-36"/><path stroke="#fff098" stroke-linecap="round" stroke-width="6" d="M-26-8v3M-10 5v3M6-6v3M21 7v3M0 25v3"/> `;
 const leaves='<path d="M0 0Q-52-37-53-75Q-4-54 0 0M1-2Q26-69 84-57Q55-17 1-2" fill="#37955d"/>';
 const honey='<path fill="#ffd34d" stroke="#cc731a" stroke-width="4" d="M-32 0L-16-28H16L32 0L16 28H-16Z"/><path fill="none" stroke="#fff2a4" stroke-linecap="round" stroke-width="6" d="M-23 1L-11-21H10"/>';
 const rainbow=['#ff605a','#ff9843','#ffdc40','#67db88','#4ac9eb','#6677de','#bc79ec'].map((c,n)=>`<path d="M${-126+n*12} 30A${126-n*12} ${126-n*12} 0 0 1 ${126-n*12} 30" stroke="${c}" fill="none" stroke-width="13"/>`).join('');
 const fir='<use href="#fir"/><path d="M-23-56L-4-102L5-103L22-57L9-65L0-56L-12-65Z" fill="white"/>';
 const planet='<circle r="48" fill="#f19866"/><path d="M-46-10Q-7-3 39-27M-39 22Q-10 32 46 0" stroke-width="12" fill="none" stroke="#ffca78"/><path fill="none" d="M-48-14C-161-10-11 44 79 12Q105 3 46-12" stroke="#fcde9b" stroke-width="10"/>';
 const moon='<circle r="74" fill="#fff1ad" stroke="#ffe08d" stroke-width="4"/><g fill="#f6d680"><circle cx="-37" cy="-16" r="15"/><circle cx="36" cy="-26" r="12"/><circle cx="18" cy="40" r="21"/><circle cx="-14" cy="-46" r="6"/><circle cx="-29" cy="34" r="7"/></g>';
 switch(i){
 case 1:return g(137,269,1.32,'<use href="#windmill"/>')+g(257,269,.74,'<use href="#house"/>')+g(37,256,.91,'<use href="#fir"/>');
 case 2:return g(122,196,1.75,berry,-12)+g(229,224,.94,berry,24)+g(50,251,.65,leaves)+g(117,213,.8,'<rect x="-18" y="-14" width="44" height="66" rx="22" fill="#a84949" stroke="#fff1c2" stroke-width="6"/><circle cx="14" cy="21" r="4" fill="gold"/>');
 case 3:return seed(6,k=>g(15+44*k,270,1-.11*(k%3),seed(4,j=>g(0,-65*j,1,'<rect x="-13" y="-67" width="26" height="67" rx="6" fill="#80cb58" stroke="#226953" stroke-width="3"/><path d="M-6-60v50" stroke="#d7f279" stroke-width="5"/><path d="M-14 -3H14" stroke="#fff098" stroke-width="4"/>'))+g(0,-122,.81,leaves)+g(4,-188,.78,leaves,34),k%2?6:-7));
 case 4:return seed(7,k=>g(129+(k?Math.cos(k*Math.PI/3)*65:0),183+(k?Math.sin(k*Math.PI/3)*65:0),1.16,honey,30))+
 g(122,78,.92,'<g stroke="#7f461d" stroke-width="4"><ellipse cx="-12" cy="-19" rx="17" ry="23" fill="#fff"/><ellipse cx="14" cy="-19" rx="17" ry="23" fill="#dbfaff"/><ellipse rx="36" ry="24" fill="#ffcb34"/><path d="M-15-20Q-22 0-15 20M-2-23Q-9 0-3 23" stroke-width="10" fill="none"/><circle cx="19" cy="-4" r="3"/><path d="M17 7q4 6 10 0" fill="none"/></g>',-12);
 case 5:return g(153,184,1.15,rainbow)+'<use href="#cloudy" width="177" height="75" x="-38" y="177"/><use href="#cloudy" width="151" height="75" x="184" y="180"/>';
 case 6:return '<path d="M118 268L123 138L153 141L167 270" fill="#8e4933"/><g fill="#479956" stroke="#277846" stroke-width="5"><circle cx="82" cy="150" r="65"/><circle cx="181" cy="142" r="63"/><circle cx="135" cy="94" r="63"/></g>'+seed(8,k=>g(125+Math.cos(k*.94)*[87,74,18][k%3],132+Math.sin(k*.94)*76,.89,'<circle r="26" fill="#ff9117" stroke="#d75d1d" stroke-width="4"/><path d="M-16-6Q-12-15-5-15" fill="none" stroke="#ffdc66" stroke-width="6" stroke-linecap="round"/>'+g(0,-25,.29,leaves),k*31));
 case 7:return g(50,266,1.9,fir)+g(237,270,1.65,fir)+'<g stroke="#5f9abb" stroke-width="4" fill="#fff"><circle cx="148" cy="218" r="58"/><circle cx="145" cy="135" r="41"/></g><path d="M100 163Q139 179 192 161L194 184L160 189L184 226L161 235L139 189L98 185" fill="#ee535a"/><path d="M98 116H191M115 107Q143 36 177 107" stroke="#452b57" stroke-width="12" fill="#453864" stroke-linecap="round"/><path d="M133 135h1m27 0h1" stroke="#244364" stroke-width="9" stroke-linecap="round"/><path fill="#ff8f33" d="M145 135L179 149L143 147"/>';
 case 8:return g(115,119,1.17,planet,-21)+g(215,210,1.7,'<use href="#goldstar"/>')+g(57,237,1,'<use href="#goldstar"/>')+'<path d="M190 32L237 75L296 25L315 110" stroke="#d8dcff" stroke-width="2" fill="none"/>'+[[190,32],[237,75],[296,25],[315,110]].map(([x,y])=>g(x,y,.84,'<use href="#twinkle"/>')).join('');
 case 9:return g(123,115,1,moon)+g(230,182,.83,'<path fill="#ff6353" stroke="#843444" stroke-width="5" d="M-25 0Q-68 13-55 66L0 32L55 66Q68 13 25 0"/><path fill="#fff8e5" stroke="#553b5e" stroke-width="5" d="M-24 46Q-49-30 0-87Q49-30 24 46Z"/><path d="M0-84L-22-45H22Z" fill="#f25649"/><circle r="18" cy="-8" stroke="#245982" fill="#6de5fd" stroke-width="5"/><path d="M-18 49L0 97L18 49" fill="#ffb236"/>',32)
 }
}
function setIslandScene(cls){
 const index=(cls==='lesson'||cls==='endScreen')&&r?.level||0;
 const world=$('.world');
 if(world.dataset.island===String(index))return;
 world.dataset.island=index;world.querySelector('.landscape')?.remove();
 world.style.background='';
 if(!index)return;
 const [sky,haze,hill,land]=routes[index];
 world.style.background=`linear-gradient(${sky},${haze})`;
 const snow=index===7,night=index>7;
 const scenic=landmark(index);
 world.insertAdjacentHTML('beforeend',`<div class="landscape">
 ${index===5?'<div class="skybow"></div>':''}
 ${night?'<div class="nebula"></div>':''}
 ${repeat(night?65:18,i=>`<i class="drift" style="left:${(37*i+7)%99}%;top:${(51*i+17)%91}%;animation-delay:-${i*.77}s;font-size:${10+(i%4)*6}px">${night?'✦':snow?'❄':['','✿','❀','❧','✧','✦','✿'][index]}</i>`)}
 <svg class="ranges" viewBox="0 0 1300 350" preserveAspectRatio="none">
 <path fill="${hill}" d="M0 110Q130 92 335 202Q541 80 712 201Q900 86 1020 191Q1110 94 1300 70V350H0Z"/>
 <path fill="${land}" d="M0 151Q318 246 505 237Q816 85 956 227Q1118 153 1300 171V350H0Z"/>
 <path fill="${snow?'#defaff':night?'#9da6ff':'#fff5c3'}" opacity=".5" d="M274 350L769 233H849L662 350Z"/>
 </svg>
 ${['left','right'].map(side=>`<svg class="vista ${side}" viewBox="0 0 340 300"><g>${scenic}</g></svg>`).join('')}
 <svg class="foreground" viewBox="0 0 1300 125" preserveAspectRatio="none"><path d="M0 10Q280 5 555 91Q672 135 818 72Q1132 6 1300 11V125H0Z" fill="${snow?'#effcff':land}"/><path d="M0 64Q275 80 414 125H0ZM1300 57Q1077 48 878 125H1300Z" fill="${hill}"/></svg>
 ${repeat(23,i=>art(night?'goldstar':'twinkle','','groundDot',`left:${(i*37)%98}%;bottom:${i%5}%;width:${7+(i%3)*5}px`))}</div>`)
}
