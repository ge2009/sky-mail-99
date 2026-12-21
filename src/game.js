'use strict';
const $=s=>document.querySelector(s),app=$('#app'),dlg=$('#dialog');
const icon=n=>icons[n]||'';
const art=(id,box='',cls='',style='')=>`<svg aria-hidden="true" class="${cls}" style="${style}" viewBox="${box||({plane:'0 -20 696 530',letter:'-39 -27 78 54',goldstar:'-32 -32 64 64',twinkle:'-16 -20 32 40',isle:'-132 -123 264 204',cloudy:'0 0 340 139',aerostat:'0 0 140 188',land:'0 0 1440 389',pup:'-135 -140 270 232'}[id])}"><use href="#${id}"/></svg>`;
const btn=(a,label,cls='',attr='')=>`<button type="button" data-do="${a}" class="${cls}" ${attr}>${label}</button>`;
const named=(a,n,label,cls='round')=>btn(a,icon(n),cls,`aria-label="${label}" title="${label}"`);
const plane=()=>art('plane');
const repeat=(n,fn)=>Array.from({length:n},(_,i)=>fn(i)).join('');
function scene(){
const clouds=[[-8,11,28],[31,9,12],[70,6,18],[88,17,27],[-12,45,36],[32,53,22],[78,47,36],[6,60,25],[53,60,28]];
$('.world').innerHTML=clouds.map(([x,y,w],i)=>art('cloudy','','skyCloud',`left:${x}%;top:${y}%;width:${w}%;animation-delay:-${i*3}s;opacity:${i===1?.5:.86}`)).join('')+
art('aerostat','','balloon', 'width:5.5%;left:48%;top:12%;color:#fa7653')+
repeat(13,i=>art('twinkle','','dec',`left:${(i*37+6)%96}%;top:${(i*17+19)%69+5}%;width:${i%3+1.1}%;animation-delay:-${i*.3}s`))+
art('land') .replace('class=""','class="land"').replace('</svg>',repeat(90,i=>{
const x=(i*137)%530,y=298+(i*47)%90+x*.085;
return `<g transform="translate(${i%2?1440-x:x} ${y}) scale(${.5+(i%4)*.21})"><path d="M0 0l3 16" stroke="#26965d" stroke-width="3"/><path stroke="${['#fff9c0','#fff','#ff9549'][i%3]}" stroke-width="7" stroke-linecap="round" d="M-6 0H6M0 -6V6"/><circle r="4" fill="#ffbf20"/></g>`}).concat('</svg>'));
}
let toastTimer;
function toast(msg){if(dlg.open){let note=dlg.querySelector('.dialogNote');if(!note){note=document.createElement('p');note.className='dialogNote';dlg.append(note)}note.textContent=msg;return}$('#live').textContent=msg;clearTimeout(toastTimer);toastTimer=setTimeout(()=>$('#live').textContent='',2350)}
const key='cloudmail-cn-v1';
let save={delivered:[],stamps:[],weak:[],records:{},due:{},sound:true,run:null},persistent=true;
try{Object.assign(save,JSON.parse(localStorage.getItem(key)||'{}'))}catch{persistent=false}
function persist(){try{localStorage.setItem(key,JSON.stringify(save))}catch{if(persistent)toast('这里不能保存进度，请保持页面打开');persistent=false}}
function audioButton(){return named('sound',save.sound?'volume-2':'volume-x',save.sound?'关闭声音':'开启声音','round sound')}
function show(html,cls=''){tabMode=false;if(dlg.open)dlg.close();$('#live').textContent='';app.innerHTML=`<div class="screen ${cls}">${html}</div>`;scrollTo(0,0);setIslandScene(cls)}
function home(){
show(`<header>${btn('book',art('letter')+'<span class="wide">已送达</span><span class="headStat"><b>'+save.delivered.length+'</b> / 45</span>','pill')}<div class="row">${btn('shortcuts',icon('keyboard')+'快捷键','soft keyHelp','aria-label="快捷键"')}${save.stamps.length?named('colors','palette','飞机换装'):''}${btn('book',icon('book-open')+'口诀本','soft')}${audioButton()}</div></header>
<main class="homeMain">
<section class="hero">
<div class="eyebrow">${art('goldstar')}乘法口诀大冒险${art('goldstar')}</div>
<div class="titleWrap"><h1 aria-label="九九飞行邮局"><span data-text="九九">九九</span><span data-text="飞行邮局">飞行邮局</span></h1></div>
<p>${dueNow().length?btn('mix',icon('refresh-cw')+'有旧信回来啦，温习一下！','revisit'):'和小柯一起，把 45 封信送到 9 座小岛！'}</p>
<div class="actions center">${btn('go',icon('send')+(save.run?'继续飞行':save.stamps.length===9?'再飞一轮':save.stamps.length?'继续送信':'开始送信'),'primary')}${btn('map',icon('map')+'航线图','aux')}</div>
${wechatHomeCard()}
<div class="testPortal">${btn('tests',icon('trophy')+(save.exam?'继续测验':'随机测验')+keyBadge('T'),'testButton')}${btn('raceMenu',icon('goal')+'双人飞行赛'+keyBadge('P'),'testButton duelButton')}</div>
</section>
<section class="flyer"><svg class="speed" viewBox="0 0 400 200"><path d="M0 150Q130 85 400 50M20 178Q220 94 420 82" fill="none" stroke="#fff" stroke-width="17" stroke-linecap="round" opacity=".66"/></svg>${btn('hello',plane(),'','aria-label="和小柯打招呼"')}</section>
</main>`,'landing')
}
scene();
const cn='零一二三四五六七八九';
const numberName=n=>n<10?cn[n]:(n>=20?cn[Math.floor(n/10)]:'')+'十'+(n%10?cn[n%10]:'');
const product=n=>n===10?'一十':(n<10?'得':'')+numberName(n);
const ids=Array.from({length:9},(_,i)=>Array.from({length:i+1},(_,j)=>10*(j+1)+i+1)).flat();
function fact(id){const a=Math.floor(id/10),b=id%10,n=a*b,front=cn[a]+cn[b],back=product(n);return {a,b,n,front,back,chant:front+back}}
const island=['','风车岛','草莓岛','竹林岛','蜂蜜岛','彩虹岛','橘子岛','雪花岛','星光岛','月亮岛'];
const friends=[null,
['小兔','粉粉','#ffd7d4','第一封信里藏着一粒种子。我把它种在风车旁，明天就能看见它的第一片叶子啦！'],
['小猫','布丁','#ffbb53','我和妹妹一人分到一双雨靴，正好四只！这下可以一起去踩水坑啦。'],
['熊猫','团团','#f9f6ea','三根竹竿，每根挂三盏灯笼。今晚九盏灯一起亮，给你的飞机带路！'],
['小熊','阿蜜','#cd8b4c','你的信里是蜂蜜饼干的配方！我烤了四盘，每盘四块。十六块饼干，分你一半！'],
['小猪','桃桃','#ffb5bb','我用五种颜色，每种画五颗星。二十五颗星里，有一颗长了小柯的耳朵！'],
['狐狸','橙子','#ff904a','六棵橘子树，每棵结了六个橘子。三十六个橘子都榨成了果汁，快降落来喝一杯！'],
['企鹅','冰冰','#354765','七队小企鹅，每队七只。四十九只小企鹅一起滑下山坡，差点把雪山变成了滑梯！'],
['小鼠','米粒','#a5a7d4','今晚有八串星星，每串八颗。我数到第六十四颗的时候，看见你的小飞机啦！'],
['小虎','闪闪','#ffb540','九排座位，每排九个。八十一位小伙伴都坐好啦，等你来参加月亮音乐会！']];
function face(i){
const c=friends[i][2],ear=i===1?'rx="12" ry="34" cy="-35"':([2,6].includes(i)?'rx="16" ry="24" cy="-23"':'rx="16" ry="16" cy="-21"');
return `<svg aria-hidden="true" viewBox="-57 -70 114 116" stroke="#543834" stroke-width="3.6" stroke-linejoin="round">${i===7?'':[-1,1].map(s=>`<g transform="scale(${s} 1) translate(${i===1?17:31} 0) rotate(${i===1?10:19})"><ellipse ${ear} fill="${i===3?'#423940':c}"/><ellipse ${ear} fill="#ff9d9b" stroke="none" transform="translate(0 -9) scale(.57 .64)"/></g>`).join('')}
<path d="M-43 5Q-43-34 0-34Q43-34 43 5Q46 38 0 38Q-46 38-43 5" fill="${c}"/>
${i===7?'<path d="M0-8Q28-36 34 6Q38 32 0 35Q-38 32-34 6Q-28-36 0-8" stroke="none" fill="white"/>':''}
${i===9?'<path d="M0-30V-12M-10-26H10M-7-19H7M-41-1L-30 3M41-1L30 3" stroke-linecap="round"/>':''}
<ellipse cy="17" rx="${i===5?15:19}" ry="12" fill="${i===5?'#f67884':'#ffefd9'}" stroke="none"/>
${[-1,1].map(s=>`<g transform="scale(${s} 1)">${i===3?'<ellipse cx="19" cy="3" rx="12" ry="15" fill="#453739" transform="rotate(22 19 3)"/>':''}<ellipse fill="#ff9484" cx="28" cy="13" rx="7" ry="4" stroke="none"/><ellipse cx="18" cy="2" rx="4" ry="6" fill="#302132" stroke="none"/><circle cx="17" cy="0" r="1.7" stroke="none" fill="white"/></g>`).join('')}
${i===5?'<path d="M-5 13v6M5 13v6" stroke-linecap="round"/>':'<path d="M-5 10Q0 8 5 10L0 14Z" fill="'+(i===7?'orange':'#432839')+'"/><path d="M-9 17Q-4 22 0 17Q5 22 9 17" fill="none" stroke-width="2.5" stroke-linecap="round"/>'}</svg>`
}
let ctx,voiceTimer,reading=0,readTimer;
function enableAudio(){if(!save.sound)return;try{ctx||=new (window.AudioContext||window.webkitAudioContext)();if(ctx.state==='suspended')ctx.resume()}catch{}}
let fxBus,airNoise;
function duckEffects(soft){
 if(!fxBus||!ctx)return;
 const vol=fxBus.gain,now=ctx.currentTime;
 vol.cancelScheduledValues(now);vol.setTargetAtTime(soft?.2:1,now,soft?.015:.07)
}
function muteEffects(){
 if(fxBus){fxBus.disconnect();fxBus=null}
}
function sfx(type='tap'){
 if(!save.sound||!ctx||document.hidden)return;
 if(!fxBus){fxBus=ctx.createGain();fxBus.gain.value=activeVoice?.2:1;fxBus.connect(ctx.destination)}
 const t=ctx.currentTime;
 function note(f,offset,duration,loud=.04,to=f,shape='sine'){
  const o=ctx.createOscillator(),g=ctx.createGain(),at=t+offset;
  o.type=shape;o.frequency.setValueAtTime(f,at);o.frequency.exponentialRampToValueAtTime(to,at+duration*.86);
  g.gain.setValueAtTime(.00001,at);g.gain.linearRampToValueAtTime(loud,at+.009);g.gain.exponentialRampToValueAtTime(.00001,at+duration);
  o.connect(g);g.connect(fxBus);o.start(at);o.stop(at+duration+.01)
 }
 function air(length,low,high,vol,delay=0){
  if(!airNoise){
    airNoise=ctx.createBuffer(1,ctx.sampleRate,ctx.sampleRate);
    const arr=airNoise.getChannelData(0);
    for(let i=0;i<arr.length;i++)arr[i]=Math.random()*2-1
  }
  const wind=ctx.createBufferSource(),filter=ctx.createBiquadFilter(),g=ctx.createGain(),at=t+delay;
  wind.buffer=airNoise;filter.type='bandpass';filter.Q.value=1.35;
  filter.frequency.setValueAtTime(low,at);filter.frequency.exponentialRampToValueAtTime(high,at+length);
  g.gain.setValueAtTime(0,at);g.gain.linearRampToValueAtTime(vol,at+length*.3);g.gain.exponentialRampToValueAtTime(.00001,at+length);
  wind.connect(filter);filter.connect(g);g.connect(fxBus);wind.start(at);wind.stop(at+length)
 }
 function bell(notes,beat=.09){
  notes.forEach((f,i)=>{note(f,i*beat,.47,.057);note(f*2.005,i*beat,.22,.012)})
 }
 switch(type){
  case 'fly':air(.58,260,2400,.12);note(128,0,.64,.065,390,'triangle');note(148,.06,.54,.05,455,'triangle');break;
  case 'mail':air(.14,3400,900,.13);air(.11,900,3100,.08,.08);note(470,.09,.17,.055,740);break;
  case 'stamp':air(.075,1800,320,.16);note(212,0,.16,.12,73,'triangle');note(690,.055,.15,.025,725);break;
  case 'good':bell([523,659,784,1047],.062);break;
  case 'hint':note(523,0,.25,.048,470);note(392,.13,.29,.04,425);break;
  case 'star':bell([784,1175,1568],.07);break;
  case 'flip':air(.145,800,3700,.12);note(390,0,.14,.038,605);break;
  case 'win':bell([523,659,784,1047,988,1175,1318],.105);note(262,0,.9,.066,262,'triangle');break;
  case 'test':bell([392,523,659,784],.11);air(.42,380,1900,.065);break;
  case 'perfect':bell([523,659,784,1047,1318,1175,1568],.12);[262,330,392].forEach(f=>note(f,.72,1,.043,f,'triangle'));air(.84,750,2900,.052,.45);break;
  case 'score':bell([440,554,659,880],.15);break;
  case 'tick':note(670,0,.105,.043,920);break;
  default:note(580,0,.13,.04,430)
 }
}
function stopReading(){
reading++;clearTimeout(readTimer);
dlg.querySelectorAll('.reading').forEach(e=>e.classList.remove('reading'));
const button=dlg.querySelector('.readAlong');
if(button){button.innerHTML=icon('volume-2')+'整岛跟读';button.removeAttribute('aria-pressed')}
}
let activeVoice=null,voiceSerial=0;
const voiceBuffers=new Map();
function hush(){
  stopReading();clearTimeout(voiceTimer);voiceSerial++;duckEffects(false);
  if(activeVoice){
    activeVoice.onended=null;
    try{activeVoice.stop();activeVoice.disconnect()}catch{}
    activeVoice=null
  }
  try{speechSynthesis.cancel()}catch{}
}
async function voiceBuffer(text){
  if(voiceBuffers.has(text))return voiceBuffers.get(text);
  const data=voiceBank[text];
  if(!data)throw Error('Missing audio');
  const bytes=Uint8Array.from(atob(data),c=>c.charCodeAt(0));
  const buffer=await ctx.decodeAudioData(bytes.buffer);
  if(voiceBuffers.size>=16)voiceBuffers.delete(voiceBuffers.keys().next().value);
  voiceBuffers.set(text,buffer);return buffer
}
async function speak(t,manual=false,after){
  if(!after)hush();
  if(!save.sound){if(manual)toast(dlg.open?'声音已关闭，关掉小窗后点喇叭开启':'声音已关闭，点右上角喇叭开启');return}
  const serial=++voiceSerial;
  try{
    enableAudio();
    if(!ctx)throw Error('Web Audio unavailable');
    if(ctx.state!=='running')await ctx.resume();
    const buffer=await voiceBuffer(t);
    if(serial!==voiceSerial||!save.sound||document.hidden)return;
    const src=ctx.createBufferSource();
    src.buffer=buffer;src.connect(ctx.destination);
    src.onended=()=>{
      src.disconnect();
      if(serial!==voiceSerial)return;
      activeVoice=null;duckEffects(false);if(after)after()
    };
    activeVoice=src;duckEffects(true);src.start();
  }catch{
    if(serial!==voiceSerial||!save.sound||document.hidden)return;
    activeVoice=null;
    const failed=()=>{if(serial!==voiceSerial)return;if(after)stopReading();if(manual)toast('这台设备暂时读不出声，看看屏幕上的口诀吧')};
    try{
      const u=new SpeechSynthesisUtterance(t);
      u.lang='zh-CN';u.rate=.87;
      u.onend=()=>{if(serial===voiceSerial&&after)after()};
      u.onerror=failed;speechSynthesis.speak(u)
    }catch{failed()}
  }
}
function say(id,manual=false){const f=fact(id);speak(f.front+'，'+f.back+'。',manual)}
function syncSound(){document.querySelectorAll('.sound').forEach(e=>e.outerHTML=audioButton())}
const shuffle=list=>{const x=[...list];for(let i=x.length-1;i>0;i--){let j=Math.floor(Math.random()*(i+1));[x[i],x[j]]=[x[j],x[i]]}return x};
function burst(x=innerWidth/2,y=innerHeight*.4){
if(matchMedia('(prefers-reduced-motion: reduce)').matches)return;
for(let i=0;i<30;i++){
const e=document.createElement('i'),a=2*Math.PI*Math.random(),s=65+Math.random()*190;
e.style.cssText=`position:fixed;left:${x}px;top:${y}px;width:10px;height:14px;border-radius:3px;pointer-events:none;z-index:20;background:${['#ff5352','#ffc71e','#00b399','#fffbce','#467aff'][i%5]}`;
document.body.append(e);e.animate([{transform:'scale(.3)'},{transform:`translate(${Math.cos(a)*s}px,${Math.sin(a)*s-60}px) rotate(220deg)`},{transform:`translate(${Math.cos(a)*s*1.4}px,${Math.sin(a)*s+130}px) rotate(500deg)`,opacity:0}],{duration:850+Math.random()*380,easing:'ease-out'}).onfinish=()=>e.remove()
}}
function modal(body,cls=''){hush();dlg.className=cls;dlg.innerHTML=named('close','x','关闭','close round')+body;if(!dlg.open)dlg.showModal();dlg.scrollTop=0}
const back=(name='home')=>named(name,name==='home'?'house':'arrow-left',name==='home'?'回到首页':'返回');
const pageHeader=(title,extra='')=>`<header>${back()}<h2 class="pageTitle">${title}</h2><div class="row">${extra}${audioButton()}</div></header>`;
const nextIsland=()=>Array.from({length:9},(_,i)=>i+1).find(i=>!save.stamps.includes(i))||1;
function mapView(){
let order=[1,2,3,6,5,4,7,8,9];
show(pageHeader('航线图')+`<main class="atlas">
<svg class="trace" viewBox="0 0 900 600" preserveAspectRatio="none"><path d="M150 100H750C935 100 935 300 750 300H150C-35 300-35 500 150 500H750" fill="none" stroke="#fff" stroke-width="7" stroke-linecap="round" stroke-dasharray="9 17"/></svg>
${order.map(i=>btn('island:'+i,`<div class="islandArt" style="--hue:${[0,0,-26,55,15,123,-8,166,210,255][i]}deg">${art('isle')}<div class="miniVista"><svg viewBox="0 0 340 300" aria-hidden="true">${landmark(i)}</svg></div><div class="resident">${face(i)}</div></div><div class="islandName"><b>${i}</b>${island[i]}${save.stamps.includes(i)?art('goldstar'):'<small>'+save.delivered.filter(id=>id%10===i).length+'/'+i+'</small>'}</div>`,'station '+(i===nextIsland()&&save.stamps.length<9?'next':''))).join('')}</main>
<div class="center mapFoot">${btn('stars',icon('star')+'星空飞行','soft nightBtn')}${btn('mix',icon('sparkles')+reviewName(),'soft')}${btn('pairs',icon('mail-open')+'翻牌配对','soft')}</div>`,'mapView')
}
function islandInfo(i){
const [animal,name,,letter]=friends[i],won=save.stamps.includes(i);
modal(`<div class="portrait">${face(i)}</div><h2>${island[i]} · ${animal}${name}</h2>
<p class="story">${won?letter:'寄给我的 '+i+' 封信还在天上呢！<br>学会 '+cn[i]+' 的口诀，帮我把信送来吧。'}</p>
<div class="formulas">${ids.filter(id=>id%10===i).map(id=>btn('chant:'+id,fact(id).chant,save.delivered.includes(id)?'learned':'')).join('')}</div>
<div>${btn('along:'+i,icon('volume-2')+'整岛跟读','readAlong')}</div>
${btn('start:'+i,icon('send')+(save.run?.level===i?'继续飞行':won?'再飞一次':'起飞'),'primary')}`,'post')
}
function along(i,el){
if(el.hasAttribute('aria-pressed'))return hush();
if(!save.sound)return toast('声音已关闭，请先回到地图点右上角喇叭。');
hush();const token=reading;el.setAttribute('aria-pressed','true');el.innerHTML=icon('pause')+'停止跟读';
const list=ids.filter(x=>x%10===i);
function run(index){
if(token!==reading||!dlg.open)return;
if(index>=list.length)return stopReading();
const id=list[index],f=fact(id);
dlg.querySelectorAll('.reading').forEach(x=>x.classList.remove('reading'));
dlg.querySelector('[data-do="chant:'+id+'"]').classList.add('reading');
speak(f.front+'，'+f.back+'。',true,()=>{if(token===reading)readTimer=setTimeout(()=>run(index+1),1800)})
}
run(0)
}
function book(){
const count=save.delivered.length;
show(pageHeader('我的口诀本')+`<main class="paper book">
<div class="between bookTop"><span class="row">${art('letter')} 已送达 ${count} / 45</span><span>${save.stamps.length} / 9 枚邮票</span></div>
<div class="collection">${repeat(9,j=>btn('island:'+(j+1),face(j+1),'stamp '+(save.stamps.includes(j+1)?'':'pale'),`aria-label="${island[j+1]}${save.stamps.includes(j+1)?'回信':'介绍'}"`))}</div>
<p class="note">点邮票看回信，点口诀听读或单独练习</p>
<div class="bookGrid">${ids.map(id=>btn('line:'+id,`<span>${fact(id).chant}</span><small>${fact(id).a} × ${fact(id).b} = ${fact(id).n}</small>`,save.weak.includes(id)?'weak':save.delivered.includes(id)?'learned':'')).join('')}</div>
<div class="legend center"><span>还没送</span><span>已送达</span><span>再练练</span></div>
<div class="center bookBtns">${btn('mix',icon('sparkles')+reviewName(),'primary')}${btn('pairs',icon('mail-open')+'翻牌配对','aux')}</div><p class="note">独立答对的口诀，会在第 2 天回来找你。<br>记得越牢，间隔越久。</p></main>`,'bookView')
}
function arrayView(id,rows){
const {a,b}=fact(id);
return `<div class="bundle" style="--a:${a};--b:${b}">${repeat(a,i=>`<div class="pack ${i<rows?'loaded':''}">${repeat(b,()=>art('letter'))}</div>`)}</div>`
}
function detail(id){
const f=fact(id);
modal(`<h2 class="chant">${f.front}<em>${f.back}</em></h2>
<p class="mathSmall">${f.a} × ${f.b} = ${f.n}</p>${arrayView(id,f.a)}<p>每排 ${f.b} 封，${f.a} 排共 ${f.n} 封</p>
<div class="center smallActions">${btn('chant:'+id,icon('volume-2')+'听口诀','soft')}${btn('practice:'+id,'练一练','primary')}</div>`);
say(id)
}
let r=null,typed='',busy=false,flightTimer;
const examTypes=['算乘积','混合题','填因数'];
let examSize=10,examType=1,viewedResult=null;
const currentExam=()=>!!r?.exam;
function scoreOf(result){return Math.round(100*result.items.filter(x=>x.ok).length/result.items.length)}
function examDate(time){
 const d=new Date(time);return (d.getMonth()+1)+'月'+d.getDate()+'日 '+[d.getHours(),d.getMinutes()].map(n=>String(n).padStart(2,'0')).join(':')
}
function examMenu(){
 clearRound();r=null;
 const pending=save.exam,history=save.tests||[];
 show(pageHeader('随机测验')+`<main class="paper testMenu">
 <div class="testTitle">${icon('trophy')}<h2>飞行员小考</h2></div>
 ${pending?`<div class="resumeTest"><span>${examTypes[pending.type]} · 已答 ${pending.done} / ${pending.done+pending.q.length}</span>${btn('resumeExam','继续答题','soft')}</div>`:''}
 <div class="testSet"><h3>选几道题？</h3><div role="group" aria-label="题量">${[10,20,45].map(n=>btn('testSize:'+n,n+' 题','',`aria-pressed="${n===examSize}"`)).join('')}</div></div>
 <div class="testSet"><h3>选一种题型</h3><div role="group" aria-label="题型">${examTypes.map((label,i)=>btn('testType:'+i,label,'',`aria-pressed="${i===examType}"`)).join('')}</div></div>
 <p id="testExample">${exampleText()}</p>
 <p class="testRules">从 45 句口诀中随机抽题，一局不重复。<br>不限时，每题只答一次，最后按答对比例打分。<br>选「不会」算错题，交卷后可以重练。</p>
 ${btn('beginExam',icon('send')+(pending?'重新抽题':'开始测验')+keyBadge('↵'),'primary')}
 ${history.length?`<div class="recent"><h3>最近的成绩</h3>${history.map((entry,i)=>btn('result:'+i,`<span>${examDate(entry.time)}</span><span>${examTypes[entry.type]} · ${entry.items.length} 题</span><b>${scoreOf(entry)} 分</b>${icon('chevron-right')}`)).join('')}</div>`:''}
 </main>`,'testPage')
}
function exampleText(){return ['例如　7 × 8 = ?','例如　7 × 8 = ?　或　? × 8 = 56','例如　? × 8 = 56'][examType]}
function beginExam(replace=false){
 if(save.exam&&!replace)return modal(`<h2>换一套题吗？</h2><p class="story">这次已答的 ${save.exam.done} 题会清空，之前的成绩会保留。</p><div class="center smallActions">${btn('resumeExam','继续原测验','primary')}${btn('replaceExam','重新抽题','soft')}</div>`);
 const sample=shuffle(ids).slice(0,examSize);
 const missing=examType===0?0:examType===2?examSize:Math.floor(examSize/2);
 const kinds=shuffle(sample.map((_,i)=>i<missing?'missing':'recall'));
 save.exam={exam:true,type:examType,level:0,mode:'随机测验',done:0,items:[],q:sample.map((id,i)=>({id,kind:kinds[i]}))};
 persist();resumeExam()
}
function resumeExam(){
 if(!save.exam)return;
 r=save.exam;sfx('test');renderRound()
}
function answerExam(n){
 if(!currentExam()||busy||!r.q.length)return;
 busy=true;
 const ok=n===correctValue(),{id,kind}=current();
 r.items.push({id,kind,answer:n,ok});r.q.shift();r.done++;
 if(r.q.length){
  persist();sfx('stamp');renderRound();return
 }
 const result={type:r.type,time:Date.now(),items:r.items};
 save.tests=[result,...(save.tests||[])].slice(0,5);
 for(const item of result.items){
  if(!item.ok)needPractice(item.id);
  else{save.weak=save.weak.filter(x=>x!==item.id);remember(item.id)}
 }
 save.exam=null;persist();r=null;busy=false;
 scorePage(result,true)
}
function scorePage(result,fresh=false){
 clearRound();r=null;viewedResult=result;
 const {items,type,time}=result,n=items.length,wrong=items.filter(x=>!x.ok),right=n-wrong.length,score=scoreOf(result);
 const headline=score===100?'全对！金牌飞行员':score>=80?'飞得真稳！':score>=60?'再练几句就更棒了！':'慢慢来，一起练一练！';
 function line(x){
  const f=fact(x.id),question=x.kind==='missing'?'? × '+f.b+' = '+f.n:f.a+' × '+f.b+' = ?';
  return btn('chant:'+x.id,`<span>${question}<small>${x.answer===null?'选了「不会」':'你答 '+x.answer}${x.ok?'　✓':'　正确 '+(x.kind==='missing'?f.a:f.n)}</small></span><b>${f.chant}</b>${icon('volume-2')}`,x.ok?'rightLine':'wrongLine')
 }
 show(pageHeader('测验成绩')+`<main class="paper report">
 <p class="resultMeta">${examDate(time)} · ${examTypes[type]} · ${n} 题</p>
 <div class="medal" style="--score:${score}%"><div><strong>${score}</strong> 分</div></div>
 <h2>${headline}</h2>
 <div class="totals"><span>答对 ${right} 题</span><span>待练 ${wrong.length} 题</span></div>
 <div class="center resultBtns">${wrong.length?btn('redoErrors',icon('rotate-ccw')+'练错题','aux'):''}${btn('againExam',icon('refresh-cw')+'再测一次','primary')}</div>
 ${btn('tests','换题型 · 看成绩记录','testLink')}
 <section class="results">${wrong.length?'<h3>再听一遍这些口诀</h3>'+wrong.map(line).join(''):''}
 ${right?`<details><summary>查看答对的 ${right} 题</summary>${items.filter(x=>x.ok).map(line).join('')}</details>`:''}</section>
 </main>`,'scoreScreen')
 if(fresh){sfx(score===100?'perfect':'score');if(score>=80)burst()}
}
function examAction(a,n,el){
 if(a==='tests')examMenu();
 if(a==='testSize'||a==='testType'){
  if(a==='testSize')examSize=n;else examType=n;
  el.parentElement.querySelectorAll('button').forEach(b=>b.setAttribute('aria-pressed',String(b===el)));
  $('#testExample').textContent=exampleText();sfx('tick')
 }
 if(a==='beginExam'||a==='replaceExam')beginExam(a==='replaceExam');
 if(a==='resumeExam')resumeExam();
 if(a==='skipExam')answerExam(null);
 if(a==='result')scorePage(save.tests[n]);
 if(a==='againExam'){examSize=viewedResult.items.length;examType=viewedResult.type;beginExam()}
 if(a==='redoErrors'){clearRound();practice(shuffle(viewedResult.items.filter(x=>!x.ok).map(x=>x.id)),'错题重练')}
}

function start(i){
if(save.run?.level===i){r=save.run;return renderRound()}
const set=ids.filter(id=>id%10===i);
const q=[{kind:'load',id:set[Math.min(i,3)-1]},...set.map(id=>({id,kind:'fly'})),...shuffle(set).map((id,j)=>({id,kind:j%3===1?'missing':'recall'}))];
r=save.run={level:i,q,done:0,letters:[],step:0};persist();renderRound()
}
function practice(list,mode){
r={level:0,q:list.map((id,i)=>({id,kind:i%3===2?'missing':'recall'})),mode,done:0,letters:[],step:0};
renderRound()
}
function dueNow(){return ids.filter(id=>save.due[id]&&save.due[id]<=Date.now()).sort((a,b)=>save.due[a]-save.due[b])}
function reviewName(){return save.weak.length?'错题重飞 '+save.weak.length:dueNow().length?'温习口诀 '+dueNow().length:'混合挑战'}
function mix(){
const due=dueNow();
if(save.weak.length)return practice(shuffle(save.weak).slice(0,8),'错题重飞');
if(due.length)return practice(due.slice(0,6),'温习口诀');
practice(shuffle(ids).slice(0,6),'混合挑战')
}
function remember(id){
const today=new Date(),level=save.records[id]||0;
if(!save.due[id]||save.due[id]<=Date.now()){
save.records[id]=level+1;
today.setDate(today.getDate()+[1,3,7,14,30][Math.min(level,4)]);
today.setHours(0,0,0,0);save.due[id]=today.getTime()
}
}
function needPractice(id){
if(!save.weak.includes(id))save.weak.push(id);
delete save.records[id];delete save.due[id]
}
const current=()=>r.q[0],currentFact=()=>fact(current().id);
function hud(){
const total=r.done+r.q.length,ratio=r.done/total*100;
return `<header>${back(r.level||currentExam()?'home':'book')}<div class="meter"><div class="between"><span>${r.level?`<span class="routeBadge"><svg class="routeArt" aria-hidden="true" viewBox="0 0 340 300">${landmark(r.level)}</svg></span>${island[r.level]}`:r.mode}</span><span>${r.done+1} / ${total}</span></div>
<div class="bar"><div style="width:${ratio}%"></div></div></div>${audioButton()}</header>`
}
function renderRound(){
busy=false;typed='';hush();
const {kind,id}=current(),f=fact(id);
if(current().solved){busy=true;return success()}if(kind==="load")return loadScene();
if(kind==='fly'){
let distractors=shuffle([...new Set([f.n-f.b,f.n+f.b,f.n-f.a,f.n+f.a,f.n-1,f.n+1,f.n+2,f.n+10,f.n-10].filter(n=>n>=1&&n<=81&&n!==f.n))]).slice(0,2);
const choices=shuffle([f.n,...distractors]);
show(hud()+`<main class="flight">
<section class="question"><p>${icon('pointer')} <span class="tapLine">点气球，带小柯飞向答案</span><span class="typeLine">输入答案按回车，或按 A / S / D</span></p><div class="equation">${f.a} × ${f.b} = <em id="answer" aria-live="polite">?</em></div><div class="phrase">${f.front} <b>${f.n<10?'得':''} ？</b></div></section>
<div class="airspace"><div class="smallPlane">${plane()}</div><div class="targets">
${choices.map((n,i)=>btn('choose:'+n,art('aerostat')+`<span>${n}</span>${keyBadge('ASD'[i])}`,'target' ,`aria-label="答案 ${n}" style="--delay:-${i*1.4}s;color:${['#ff6545','#12bba8','#8563ed'][i]}"`)).join('')}</div></div>
${helpButtons()}</main>`,'lesson')
}else{
const missing=kind==='missing';
show(hud()+`<main class="paper recall ${currentExam()?'examCard':''}">
<div class="miniHead">${art('letter')}<span>${currentExam()?(missing?'填上缺少的因数':'算出乘积'):(missing?'找回丢失的数字':'念一念，填好信封')}</span></div>
<div class="equation">${missing?'<em id="answer">?</em> × '+f.b+' = '+f.n:f.a+' × '+f.b+' = <em id="answer">?</em>'}</div>
<div class="phrase">${missing?'<b>？</b>'+cn[f.b]+f.back:f.front+'<b>'+(f.n<10?'得':'')+' ？</b>'}</div>
<div class="keys">${repeat(9,i=>btn('digit:'+(i+1),i+1,'num'))}${named('erase','delete','退格','num erase')}${btn('digit:0','0','num')}${btn('enter',(currentExam()?(r.q.length===1?'交卷':'提交'):'寄出')+keyBadge('↵'),'num enter')}</div>
${helpButtons()}</main>`,'lesson')
}
}
function helpButtons(){
 if(currentExam())return `<div class="center helpers">${btn('listen',icon('volume-2')+'听题'+keyBadge('空格'),'soft')}${btn('skipExam','不会','soft')}</div>`;
 return `<div class="center helpers">${btn('listen',icon('volume-2')+'听题'+keyBadge('空格'),'soft')}${btn('help',icon('lightbulb')+'看提示'+keyBadge('H'),'soft')}</div>`}
function listen(){
const f=currentFact(),miss=current().kind==='missing';
speak(miss?'几乘'+cn[f.b]+'，等于'+numberName(f.n)+'？':cn[f.a]+'乘'+cn[f.b]+'，等于几？',true)
}
function loadScene(){
const f=currentFact(),rows=r.step,ready=rows===f.a;
show(hud()+`<main class="paper loading">
<div class="recipient">${face(r.level)}<div><h2>给${friends[r.level][1]}装信</h2><p>每排 ${f.b} 封，装满 ${f.a} 排</p></div></div>
<div class="routeBanner">${routes[r.level][4]}</div><div id="array">${arrayView(current().id,rows)}</div>
<div class="counting">${rows?Array(rows).fill(f.b).join(' + ')+(rows>1?' = '+rows*f.b:' 封'):'点下面的按钮装信'}</div>
<div class="phrase">${ready?f.chant:'已装 '+rows+' / '+f.a+' 排'}</div>
${ready?btn('launch',icon('send')+'起飞送信'+keyBadge('↵'),'primary'):btn('load',art('letter')+'装一排（+'+f.b+'）'+keyBadge('↵'),'primary')}</main>`,'lesson')
}
function loadPack(){
const f=currentFact();if(r.step>=f.a)return;
r.step++;persist();loadScene();sfx('mail');$('.pack.loaded:nth-child('+r.step+')').classList.add('add');
if(r.step===f.a)say(current().id);else speak((r.step*f.b===2?'两':numberName(r.step*f.b))+'封信。')
}
function advance(){
r.q.shift();r.done++;r.step=0;
if(!r.q.length){if(r.level){if(!save.stamps.includes(r.level))save.stamps.push(r.level);save.run=null}persist();return finish()}
persist();renderRound()
}
const correctValue=()=>current().kind==='missing'?currentFact().a:currentFact().n;
function markWeak(){
const q=current();
if(q.helped)return;
q.helped=true;
needPractice(q.id);
if(!r.q.slice(1).some(t=>t.id===q.id&&t.kind==='recall')){
r.q.splice(Math.min(3,r.q.length),0,{id:q.id,kind:'recall',retry:true})
}
persist()
}
function help(wrong=false){
if(busy)return;
const f=currentFact();markWeak();sfx('hint');
const hint=f.a>1?`${f.a-1} × ${f.b} = ${f.n-f.b}，再加 ${f.b} 就是 ${f.n}`:`只有一排，数一数有 ${f.b} 封`;
modal(`<h2>${wrong?'差一点，再数数看！':'把信排一排'}</h2>
<p class="note">每排 ${f.b} 封，共 ${f.a} 排</p>${arrayView(current().id,f.a)}
<p>${hint}</p><div class="chant">${f.front}<em>${f.back}</em></div>
<div class="center smallActions">${btn('chant:'+current().id,icon('volume-2')+'听口诀','soft')}${btn('close','再试试','primary')}</div>`,'guide')
say(current().id);typed='';paintInput()
}
function digit(n){
if(busy&&!starGame)return;
if(typed.length>=2||typed==='0')typed='';
typed+=n;paintInput();sfx('tap')
}
function submit(n,el){
if(busy)return;
if(r?.duel)return sendAnswer(n);
if(currentExam())return answerExam(n);
if(n!==correctValue()){if(el){el.classList.remove('picked');el.classList.add('missed');el.disabled=true}help(true);return}
busy=true;
const q=current(),id=q.id;
if(!q.helped&&q.kind!=='fly')save.weak=save.weak.filter(x=>x!==id);
if(!save.delivered.includes(id))save.delivered.push(id);
if(!r.letters.includes(id))r.letters.push(id);
if(!q.helped&&q.kind!=='fly')remember(id);
q.solved=true;persist();
if(el){
const planeEl=$('.smallPlane'),p=planeEl.getBoundingClientRect(),t=el.getBoundingClientRect();
el.classList.add('chosen');const dx=t.x+t.width/2-p.x-p.width/2,dy=t.y+t.height/2-p.y-p.height/2;
planeEl.style.transform=`translate(${dx}px,${dy}px) scale(.62)`;
sfx('fly');flightTimer=setTimeout(()=>{burst(t.x+t.width/2,t.y+t.height/2);success()},matchMedia('(prefers-reduced-motion: reduce)').matches?20:650)
}else{burst();success()}
}
function success(){
const f=currentFact(),id=current().id;
sfx('good');
show(hud()+`<main class="paper success">
<div class="delivered">${art('letter')}${icon('check')}</div>
<h2>${current().helped?'学会这句了！':current().retry?'这次记住啦！':current().kind==='fly'?'飞对啦！':'信送到啦！'}</h2>
<p class="note">跟小柯一起大声念</p>
<div class="chant">${f.front}<em>${f.back}</em></div>
<div class="mathSmall">${f.a} × ${f.b} = ${f.n}</div>
<div class="center smallActions">${btn('chant:'+id,icon('volume-2')+'再听一遍','soft')}${btn('next',(r.q.length===1?'去收信':'下一题')+icon('arrow-right')+keyBadge('↵'),'primary')}</div>
</main>`,'lesson')
voiceTimer=setTimeout(()=>say(id),280)
}
function finish(){
sfx('win');burst();const i=r.level,all=save.stamps.length===9;
const text=i?friends[i][3]:'这次又练会了 '+r.letters.length+' 句口诀，点一点就能再听一遍。';
show(pageHeader(i?'收到回信啦！':'练习完成')+`<main class="paper finish">
${i?'<div class="stamp bigStamp">'+face(i)+'</div>':art('goldstar')}
<h2>${i?all?'九岛通航！金牌飞行员':friends[i][1]+'的回信':'漂亮！全部答对啦'}</h2>
<p class="story">${text}</p>${i&&save.stamps.length<=5?btn('colors',icon('palette')+'给飞机换颜色','soft'):''}
<div class="formulas">${r.letters.map(id=>btn('chant:'+id,fact(id).chant,'learned')).join('')}</div>
<div class="center endBtns">${btn(i?'map':'book',icon(i?'map':'book-open')+(i?'航线图':'口诀本'),'aux')}${btn('stars',icon('star')+'星空飞行','aux')}${btn(i&&!all?'start:'+nextIsland():'mix',icon('send')+(i&&!all?'去'+island[nextIsland()]:reviewName()),'primary')}</div></main>`,'endScreen')
}
let deck=[],flipped=null,matching=false,pairTimer,matched=0;
function pairs(){
matched=0;flipped=null;matching=false;const seen=new Set(),set=[];
for(let id of [...shuffle(save.weak),...shuffle(save.delivered),...shuffle(ids.filter(x=>x%10<=4)),...shuffle(ids)]){
const n=fact(id).n;if(seen.has(n))continue;
seen.add(n);set.push(id);if(set.length===4)break
}
deck=shuffle(set.flatMap(id=>[{id,side:0},{id,side:1}]));
show(pageHeader('翻牌配对')+`<main class="paper pairs"><p>翻开两封信，把口诀的前后半句配成一对！</p>
<div class="pairGrid">${deck.map(({id,side},i)=>btn('flip:'+i,`<span class="cover">${art('letter')}${keyBadge(i+1)}</span><span class="inside">${side?fact(id).back:fact(id).front}</span>`,'card '+(side?'tail':'prefix'),`aria-label="第 ${i+1} 封信"`)).join('')}</div><div class="center" id="pairMsg">已配对 0 / 4</div></main>`,'pairPage')
}
function flip(i,el){
if(matching||el.classList.contains('up'))return;
const c=deck[i];el.classList.add('up');el.setAttribute('aria-label',el.querySelector('.inside').textContent);sfx('flip');
if(!flipped){flipped={...c,el};return}
const first=flipped;flipped=null;
if(first.id===c.id){
matched++;say(c.id);sfx('good');
for(let e of [first.el,el]){e.disabled=true;e.classList.add('match')}
$('#pairMsg').textContent=fact(c.id).chant+'　'+matched+' / 4';
if(matched===4){burst();$('#pairMsg').innerHTML=btn('map','航线图','aux')+btn('pairs','再来一局','primary')}
}else{
matching=true;$('#pairMsg').textContent='再找找，你记得它们在哪儿吗？';
pairTimer=setTimeout(()=>{for(let e of [first.el,el]){e.classList.remove('up');e.setAttribute('aria-label','第 '+(+e.dataset.do.split(':')[1]+1)+' 封信')}matching=false;$('#pairMsg').textContent='已配对 '+matched+' / 4'},1350)
}}
function closeDialog(){dlg.close();hush()}
function clearRound(){disconnectRace();stopStars();clearTimeout(flightTimer);clearTimeout(pairTimer);busy=false;hush()}
function goTo(a,n){
clearRound();if(currentExam())r=null;
if(a==='home')return home();
if(a==='map')return mapView();
if(a==='stars')return stars();
if(a==='book')return book();
if(a==='pairs')return pairs();
if(a==='mix')return mix();
if(a==='practice')return practice([n],'单句练习');
if(a==='go')return start(save.run?.level||nextIsland());
if(a==='start'){
if(save.run&&save.run.level!==n)return modal(`<h2>换一条航线？</h2><p class="story">已送达的信和邮票都会保留。换岛后，${island[save.run.level]}需要从头飞。</p><div class="center smallActions">${btn('go','继续原航线','soft')}${btn('switch:'+n,'去'+island[n],'primary')}</div>`);
return start(n)
}
if(a==='switch')return start(n)
}
document.addEventListener('click',e=>{
const el=e.target.closest('button');if(!el||el.disabled)return;
const [a,num]=el.dataset.do.split(':'),n=Number(num);
enableAudio();
if(a.startsWith('race'))return raceAction(a,n,el);
if(['profileEdit','wechatLogin','wechatOpen','profileSave'].includes(a))return raceAction(a,n,el);
if(a==='profileAvatar')return raceAction(el.dataset.do,n,el);
if(['home','map','book','go','start','mix','practice','pairs','switch','stars'].includes(a)){sfx('tap');return goTo(a,n)}
if(a==='shortcuts')keyboardGuide();
examAction(a,n,el);
if(a==='sound'){save.sound=!save.sound;persist();syncSound();if(!save.sound){hush();muteEffects()}else{enableAudio();sfx('mail')}return}
if(a==='starGo')starLaunch();
if(a==='starAim')aimStar(n);
if(a==='starAgain')starReset();
if(a==='colors')hangar();
if(a==='paint')paint(n);
if(a==='hello'){sfx('fly');burst(e.clientX,e.clientY);toast('汪！我是小柯，今天你来当机长！');speak('汪！我是小柯，今天你来当机长！')}
if(a==='island')islandInfo(n);
if(a==='chant')say(n,true);
if(a==='along')along(n,el);
if(a==='line')detail(n);
if(a==='close')closeDialog();
if(a==='flip')flip(n,el);
if(a==='load')loadPack();
if(a==='launch'||a==='next'){sfx(a==='launch'?'fly':'tick');advance()}
if(a==='choose'){if(!busy){typed=String(n);paintInput()}submit(n,el)}
if(a==='listen')listen();
if(a==='help')help();
if(a==='digit')digit(num);
if(a==='erase'){typed=typed.slice(0,-1);paintInput()}
if(a==='enter'){if(!typed)return toast('先点数字，再寄出哦');submit(+typed)}
});
dlg.addEventListener('cancel',hush);
dlg.addEventListener('click',e=>{if(e.target===dlg){let b=dlg.getBoundingClientRect();if(e.clientX<b.left||e.clientY<b.top||e.clientX>b.right||e.clientY>b.bottom)closeDialog()}});
function keyboardGuide(){
 held.clear();if(starGame)starGame.target=null;
 modal(`<h2>飞行员快捷键</h2><div class="shortcutList">${[
 ['0–9','输入答案（也支持小键盘）'],
 ['Enter','寄出答案、继续或起飞'],
 ['⌫','退一位，Delete 清空'],
 ['A S D','选择左、中、右气球'],
 ['← →','选气球，回车确认'],
 ['空格','听题或重听口诀'],
 ['H','看提示'],
 ['P','首页打开双人飞行赛'],['T','首页打开随机测验'],
 ['M / B','首页打开航线图 / 口诀本'],
 ['1–9','地图选岛，翻牌时用 1–8'],
 ['?','查看快捷键'],
 ['Esc','关闭弹窗或返回']
 ].map(([key,label])=>`<div><kbd>${key}</kbd><span>${label}</span></div>`).join('')}</div>${btn('close','知道啦','primary')}`,'keyGuide')
}
function keyBadge(label){return `<kbd aria-hidden="true" class="keyBadge" data-key="${label}"></kbd>`}
function balloonSelection(el){
 document.querySelectorAll('.target.picked').forEach(b=>b.classList.remove('picked'));
 if(el)el.classList.add('picked')
}
function paintInput(){
 const field=$('#answer');
 if(field)field.textContent=typed||'?';
 const starField=$('#starEntry');
 if(starField)starField.textContent=typed||'?';
 if($('.flight'))balloonSelection(typed?$('[data-do="choose:'+typed+'"]:enabled'):null)
}
function confirmTyped(){
 if(!typed)return toast('先输入答案，再按回车哦');
 if($('.flight')){
   const choice=$('[data-do="choose:'+typed+'"]:enabled');
   if(choice)choice.click();
   else if($('[data-do="choose:'+typed+'"]:disabled')){typed='';paintInput();toast('这个气球试过啦，换一个吧')}
   else{enableAudio();submit(+typed)}
 }else if(starGame?.mode==='play'){
   const index=starGame.choices.findIndex(c=>c.value===+typed);
   if(index<0){typed='';paintInput();toast('找找星星上的数字，再试一次！')}
   else $('[data-do="starAim:'+index+'"]').click()
 }else $('[data-do=enter]')?.click()
}
let tabMode=false;
document.addEventListener('pointerdown',()=>{tabMode=false});
document.addEventListener('keydown',e=>{
 if(e.defaultPrevented||e.ctrlKey||e.metaKey||e.altKey||e.isComposing||e.target.closest?.('input,textarea,select,[contenteditable=true]'))return;
 let k=e.key;
 if(k==='Tab'){tabMode=true;return}
 if(e.code==='Space')k=' ';
 if(e.code==='NumpadEnter')k='Enter';
 if(!e.shiftKey&&/^(Numpad|Digit)[0-9]$/.test(e.code))k=e.code.slice(-1);
 if(/^[A-Z]$/.test(k))k=k.toLowerCase();
 if(k==='Spacebar')k=' ';
 const num=/^[0-9]$/.test(k),confirm=k==='Enter',space=k===' ';
 const handled=()=>{e.preventDefault();tabMode=false};
 const press=el=>{if(!el)return;handled();if(!e.repeat&&!el.disabled)el.click()};
 if(e.repeat){if(num||confirm||space||k==='Backspace'||k==='Delete'||k.startsWith('Arrow'))e.preventDefault();return}
 if((confirm||space)&&tabMode&&document.activeElement.tagName==='BUTTON')return;
 if(dlg.open){
   if(k==='Escape'){press(dlg.querySelector('[data-do=close]'));return}
   if(confirm){press(dlg.querySelector('.primary:not([data-do^="switch:"])')||dlg.querySelector('[data-do=close]'));return}
   if(space){press(dlg.querySelector('.readAlong, [data-do^="chant:"]'));return}
   if(num||k==='Backspace')handled();
   return
 }
 if(k==='Escape'){press($('header [data-do=home],header [data-do=book]'));return}
 if(k==='?'){handled();if(!$('.flight .chosen')&&starGame?.mode!=='rest')keyboardGuide();return}
 if(k==='p'&&$('.landing')){press($('[data-do=raceMenu]'));return}
 if(confirm&&$('.duelLobby')){press($('#roomCode').value?$('[data-do=raceJoin]'):$('[data-do=raceCreate]'));return}
 if(confirm&&$('.raceRoom')){press($('[data-do=raceStart]'));return}
 if(k==='t'&&$('.landing')){press($('[data-do=tests]'));return}
 if(confirm&&$('.testMenu')){press($('[data-do=resumeExam]')||$('[data-do=beginExam]'));return}
 if(confirm&&$('.report')&&document.activeElement.tagName!=='SUMMARY'){press($('[data-do=againExam]'));return}
 if($('.landing')&&['m','b'].includes(k)){press($(k==='m'?'[data-do=map]':'[data-do=book]'));return}
 if(num&&$('.mapView')){press($('[data-do="island:'+k+'"]'));return}
 if(num&&$('.pairPage')){press($('[data-do="flip:'+(Number(k)-1)+'"]'));return}
 if(starGame?.mode==='play'&&k.startsWith('Arrow')){
   handled();held.add(k);typed='';paintInput();return
 }
 if($('.flight .chosen')){if(num||confirm||space||k.startsWith('Arrow'))handled();return}
 if(space){
   const listenBtn=$('[data-do=listen], .success [data-do^="chant:"]');
   if(listenBtn){press(listenBtn);return}
   if(starGame?.mode==='play'){handled();enableAudio();const f=fact(starGame.id);speak(cn[f.a]+'乘'+cn[f.b]+'，等于几？',true);return}
 }
 if(k==='h'){press($('[data-do=help]'));return}
 if($('.flight')){
   const balloons=[...document.querySelectorAll('.target')];
   const ix=['a','s','d'].indexOf(k);
   if(ix>=0){press(balloons[ix]);return}
   if(k==='ArrowLeft'||k==='ArrowRight'){
     handled();typed='';$('#answer').textContent='?';
     const available=balloons.filter(b=>!b.disabled),index=available.indexOf($('.target.picked')),dir=k==='ArrowLeft'?-1:1;
     const next=available[index<0?(dir>0?0:available.length-1):(index+dir+available.length)%available.length];
     balloonSelection(next);$('#answer').textContent=next.dataset.do.split(':')[1];return
   }
   if(confirm&&!typed&&$('.target.picked')){press($('.target.picked'));return}
 }
 if($('#answer')||starGame?.mode==='play'){
   if(num){handled();enableAudio();digit(k);return}
   if(k==='Backspace'||k==='Delete'){handled();typed=k==='Delete'?'':typed.slice(0,-1);paintInput();return}
   if(confirm){handled();confirmTyped();return}
 }
 if(confirm||space){
   press($('[data-do=next], [data-do=go], [data-do=launch], [data-do=load], [data-do=starGo], [data-do=starAgain], .endBtns .primary, #pairMsg .primary, .mapView .station.next'))
 }
});
document.addEventListener('visibilitychange',()=>{if(document.hidden){hush();muteEffects()}});

const colors=[
['草莓红','#ff9271','#ff543c','#f53c32','#bc2533'],
['天空蓝','#abf6ff','#46c7ff','#2691eb','#305cbe'],
['薄荷绿','#b2ffdb','#30d9ad','#04b891','#008381'],
['葡萄紫','#e5c4ff','#bc7dff','#8a62e9','#5338a8'],
['蜜桃粉','#ffd3e6','#ff92ad','#f35e9b','#c53678'],
['太阳金','#fffbd0','#ffe66a','#ffb923','#ec7413']];
function repaint(){
const c=colors[save.paint||0]||colors[0];c.slice(1).forEach((x,i)=>document.documentElement.style.setProperty('--paint'+i,x))
}
function paint(n){if(n>save.stamps.length)return;save.paint=n;repaint();persist();sfx('mail');hangar()}
function hangar(){
modal(`<h2>小柯的机库</h2><div class="sample">${plane()}</div><p>喜欢哪种颜色？</p><div class="swatches">${colors.map(([name,,bg],i)=>btn('paint:'+i,`<span style="background:${bg}">${(save.paint||0)===i?icon('check'):''}</span>${i>save.stamps.length?'集 '+i+' 枚邮票':name}`,'swatch',i>save.stamps.length?'disabled':'')).join('')}</div>${btn('close','换好啦','primary')}`,'garage')
}
let starGame,raf,starClock;
const held=new Set();
function stopStars(){cancelAnimationFrame(raf);clearTimeout(starClock);held.clear();starGame=null;document.body.classList.remove('night')}
function stars(){
document.body.classList.add('night');
const pool=[...new Set([...shuffle(save.weak),...shuffle(save.delivered),...shuffle(ids.filter(x=>x%10<=Math.max(3,nextIsland()))),...shuffle(ids)])].slice(0,5);
starGame={pool,i:0,mode:'ready',x:.2,y:.5,target:null,drag:false};
show(pageHeader('星空飞行')+`<main class="starMain">
<div class="starHud"><div id="starTask">收集 5 颗口诀星</div><div class="rating">${repeat(5,()=>art('goldstar'))}</div></div>
<div class="skyfield" aria-label="星空飞行区">
<div class="moon"></div>${repeat(41,i=>art('twinkle','','dust',`left:${(i*137+5)%99}%;top:${(i*49+11)%97}%;width:${i%3*5+6}px;animation-delay:-${i*.3}s`))}
<div class="pilot">${plane()}</div><div class="starChoices"></div>
<div class="starIntro"><h2>飞去碰一碰正确的星星！</h2><p>点星星自动飞，也能用手指拖动<br>方向键驾驶，或输答案按回车</p>${btn('starGo',icon('send')+'出发','primary')}</div></div>
<div id="starText">慢慢想，星星会等你。</div></main>`,'starScreen');
const area=$('.skyfield');
function steer(e){const b=area.getBoundingClientRect();starGame.target={x:(e.clientX-b.left)/b.width,y:(e.clientY-b.top)/b.height}}
area.onpointerdown=e=>{if(starGame.mode!=='play'||e.target.closest('button'))return;e.preventDefault();area.setPointerCapture(e.pointerId);starGame.drag=true;steer(e)};
area.onpointermove=e=>{if(starGame.drag&&starGame.mode==='play')steer(e)};
area.onpointerup=area.onpointercancel=()=>{if(starGame)starGame.drag=false}
}
function starLaunch(){$('.starIntro').remove();sfx('fly');starReset()}
function starReset(){
const g=starGame;
if(!g)return;
if(g.i>=5)return starWin();
typed='';g.mode='play';g.drag=false;g.target=null;g.x=.2;g.y=.5;g.t=performance.now();g.elapsed=0;held.clear();
const id=g.pool[g.i],{a,b,n,front}=fact(id);
g.id=id;g.n=n;
const others=shuffle([...new Set([n-1,n+1,n+b,n-b,n+2,n-2,n+10,n-10].filter(x=>x>0&&x<=81))]).slice(0,2);
g.choices=shuffle([n,...others]).map((value,i)=>({value,x:i===1?.59:.8,y:[.18,.5,.82][i]}));
$('#starTask').innerHTML=a+' × '+b+' = <span id="starEntry">?</span>';
$('#starText').textContent='“'+front+'……”  接着念，找答案！';
$('.starChoices').innerHTML=g.choices.map((c,i)=>btn('starAim:'+i,art('goldstar')+'<b>'+c.value+'</b>','catchStar',`aria-label="飞向 ${c.value}"`)).join('');
g.ship=$('.pilot');g.area=$('.skyfield');g.nodes=[...document.querySelectorAll('.catchStar')];
g.ship.className='pilot';g.ship.style.left='20%';g.ship.style.top='50%';
cancelAnimationFrame(raf);starFrame(g.t)
}
function aimStar(i){if(starGame?.mode==='play'){starGame.target=starGame.choices[i];sfx('fly')}}
function starFrame(t){
const g=starGame;if(!g||g.mode!=='play')return;
const dt=Math.min(.04,Math.max(0,(t-g.t)/1000));g.t=t;g.elapsed+=dt;
const w=g.area.clientWidth,h=g.area.clientHeight,v=Math.min(620,Math.max(340,w*.96)),reduce=matchMedia('(prefers-reduced-motion: reduce)').matches;
g.choices.forEach((c,i)=>{
c.x=(i===1?.59:.79)+(reduce?0:.042*Math.sin(g.elapsed*1.1+i));
c.y=[.18,.5,.82][i]+(reduce?0:.034*Math.sin(g.elapsed*1.5+i*2));
g.nodes[i].style.left=c.x*100+'%';g.nodes[i].style.top=c.y*100+'%'
});
let x=+held.has('ArrowRight')-held.has('ArrowLeft'),y=+held.has('ArrowDown')-held.has('ArrowUp');
if(x||y)g.target=null;
if(g.target){x=(g.target.x-g.x)*w;y=(g.target.y-g.y)*h}
const len=Math.hypot(x,y);
if(len){const step=g.target?Math.min(len,dt*v):dt*v*.72;g.x+=step*x/len/w;g.y+=step*y/len/h}
g.x=Math.max(.09,Math.min(.92,g.x));g.y=Math.max(.1,Math.min(.9,g.y));
g.ship.style.left=g.x*100+'%';g.ship.style.top=g.y*100+'%';
g.ship.style.rotate=(len?y/len*16:0)+'deg';
for(let i=0;i<3;i++){
const c=g.choices[i];
if(g.target?.value&&g.target!==c)continue;
if(Math.hypot((g.x-c.x)*w,(g.y-c.y)*h)<g.nodes[i].offsetWidth*.46+g.ship.offsetWidth*.15){return starHit(i)}
}
raf=requestAnimationFrame(starFrame)
}
function starHit(i){
const g=starGame,ok=g.choices[i].value===g.n;
g.mode='rest';held.clear();g.drag=false;
const f=fact(g.id),e=g.nodes[i],box=e.getBoundingClientRect();
g.nodes.forEach((n,j)=>{n.disabled=true;n.style.opacity=g.choices[j].value===g.n?'1':'.24'});
$('#starTask').textContent=f.chant;
say(g.id);
if(!ok){
sfx('hint');
needPractice(g.id);
persist();
g.ship.style.left='20%';g.ship.style.top='50%';
$('#starText').innerHTML=btn('starAgain',f.a+' × '+f.b+' = '+f.n+'，再飞一次','soft');
return
}
sfx('star');burst(box.left+box.width/2,box.top+box.height/2);e.classList.add('caught');
document.querySelectorAll('.rating svg')[g.i].classList.add('lit');
$('#starText').textContent='接住啦！  '+f.a+' × '+f.b+' = '+f.n;
g.i++;starClock=setTimeout(starReset,1960)
}
function starWin(){
const g=starGame;sfx('win');burst();
show(pageHeader('星空飞行')+`<main class="paper finish"><div class="rating full">${repeat(5,()=>art('goldstar'))}</div><h2>点亮了 5 颗口诀星！</h2><p>再把它们连起来念一遍吧。</p><div class="formulas">${g.pool.map(id=>btn('chant:'+id,fact(id).chant,'learned')).join('')}</div><div class="center endBtns">${btn('map','航线图','aux')}${btn('stars','再飞一次','primary')}</div></main>`,'starScreen')
}

document.addEventListener('keyup',e=>held.delete(e.key));window.addEventListener('blur',()=>held.clear());
repaint();home();enterFromHash();if(!persistent)toast('当前浏览器不能保存进度，请保持页面打开');
