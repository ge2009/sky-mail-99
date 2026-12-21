'use strict';
// Rooms are private to the two browsers. Only the invitation goes into the URL.
const ONLINE='https://99.20200307.top/';
const roomPattern=/^[A-HJ-NP-Z2-9]{6}(?:[A-HJ-NP-Z2-9]{6})?$/;
const avatarChoices=[
 {id:'cinnamoroll',label:'玉桂狗',emoji:'🐶',color:'#bfefff'},
 {id:'peppa',label:'小猪佩奇',emoji:'🐷',color:'#ffb6c9'},
 {id:'kitty',label:'Hello Kitty',emoji:'🎀',color:'#fff0f4'},
 {id:'panda',label:'熊猫团子',emoji:'🐼',color:'#dff6ef'},
 {id:'bunny',label:'软萌兔',emoji:'🐰',color:'#ffe5ed'},
 {id:'unicorn',label:'彩虹独角兽',emoji:'🦄',color:'#e7ddff'},
 {id:'frog',label:'青蛙王子',emoji:'🐸',color:'#d9f6bd'},
 {id:'bear',label:'蜂蜜小熊',emoji:'🐻',color:'#ffe0ad'}
];
const avatarDefault='cinnamoroll';
function avatarInfo(id){return avatarChoices.find(a=>a.id===id)||avatarChoices[0]}
function avatarVisual(id,cls=''){const a=avatarInfo(id);return `<span class="avatarVisual ${cls}" style="--avatar-bg:${a.color}" role="img" aria-label="${a.label}">${a.emoji}</span>`}
function cleanName(value){return String(value||'').replace(/[<>\\]/g,'').replace(/\s+/g,' ').trim().slice(0,12)||'小机长'}
function esc(value){return String(value??'').replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;')}
function profileData(){const p=save.profile||{};return {name:cleanName(p.name),avatar:avatarInfo(p.avatar||avatarDefault).id}}
function profilePayload(){return profileData()}
let wechatAuthState=false,pendingWechatUrl='';
function wechatHomeCard(){
 if(location.protocol==='file:')return '';
 const signed=wechatAuthState;
 const p=profileData();
 return `<section class="wechatHomeCard ${signed?'signed':''}" id="wechatHomeCard">
  <div class="wechatHomeIdentity">${avatarVisual(p.avatar,'wechatHomeAvatar')}<div><small>${signed?'微信已授权':'给小机长绑定一个身份'}</small><strong>${signed?esc(p.name):'扫码登录，昵称头像自动同步'}</strong><span>${signed?'资料已同步，可以继续飞行':'下次换设备也能认出你'}</span></div></div>
  <div class="wechatHomeActions">${signed?btn('profileEdit','修改资料','wechatSecondary'):btn('wechatLogin','微信登录','wechatPrimary')}</div>
 </section>`;
}
function refreshWechatHomeCard(){const card=$('#wechatHomeCard');if(card)card.outerHTML=wechatHomeCard()}
async function wechatLogin(){
 try{
  const response=await fetch('/api/auth/url',{credentials:'same-origin'});const data=await response.json().catch(()=>({}));
  if(!response.ok||!data.url)throw Error(data.error||'微信授权暂时不可用');
  pendingWechatUrl=data.url;
  const qr=qrcode(0,'M');qr.addData(data.url,'Byte');qr.make();
  modal(`<h2>用微信扫一扫</h2><div class="wechatQr">${qr.createSvgTag({cellSize:5,margin:4,scalable:true})}</div><p class="story wechatQrHint">请打开微信扫一扫，授权后会自动回到九九飞行邮局。</p><div class="center smallActions">${btn('wechatOpen','在微信中打开','soft')}${btn('close','稍后再说','primary')}</div>`,'wechatAuthDialog');
 }catch(err){toast(err.message||'微信授权暂时不可用')}
}
function profileEditor(){const p=profileData();modal(`<h2>我的飞行员资料</h2><p class="story">给自己取一个名字，再选一张喜欢的头像吧。微信登录配置后，可用微信头像和昵称自动填入。</p><label class="profileLabel" for="profileName">昵称</label><input id="profileName" class="profileName" maxlength="12" autocomplete="nickname" value="${esc(p.name)}"><div class="avatarChoices">${avatarChoices.map(a=>btn('profileAvatar:'+a.id,`${avatarVisual(a.id)}<small>${a.label}</small>`,'avatarChoice',`aria-pressed="${a.id===p.avatar}"`)).join('')}</div><div class="center smallActions">${btn('wechatLogin','微信登录','soft')}${btn('close','下次再改','soft')}${btn('profileSave','保存资料','primary')}</div>`,'profileEditor');$('#profileName').focus()}
function profileCard(){const p=profileData();return `<div class="profileCard">${avatarVisual(p.avatar)}<div><small>本次飞行员</small><b>${esc(p.name)}</b></div>${btn('profileEdit','修改','soft')}</div>`}
let race=null,channel=0,pollTimer,displayTimer,requestNumber=0,lastState=0,
    modeChoice='relay',sizeChoice=10,playerKey='',pendingAction=false,screenTag='',clockOffset=0;
function getPlayer(){
 if(!playerKey){
  try{playerKey=localStorage.getItem('sky-seat-v1')}catch{}
  if(!/^[a-f0-9]{48}$/.test(playerKey)){
   playerKey=Array.from(crypto.getRandomValues(new Uint8Array(24)),v=>v.toString(16).padStart(2,'0')).join('');
   try{localStorage.setItem('sky-seat-v1',playerKey)}catch{}
  }
 }
 return playerKey
}
function pastRooms(){return (save.rooms||[]).filter(x=>roomPattern.test(x.code)&&x.expires>Date.now())}
function roomLink(code){return location.origin+'/#race='+code}
function formatCode(code){const group=code.length<=6?3:4;return code.match(new RegExp('.{1,'+group+'}','g')).join(' ')}
const ticks=ms=>Math.round(Math.max(ms,0)/10);
function duration(ms){return (ticks(ms)/100).toFixed(2)+' 秒'}
function raceName(mode){return mode==='live'?'同时起飞':'接力挑战'}
function releaseReady(){
 const me=race?.players[race.you];
 if(me?.ready&&!me.start){
  fetch('/api/cancel',{method:'POST',keepalive:true,headers:{'Content-Type':'application/json'},
    body:JSON.stringify({code:race.code,player:getPlayer(),...profilePayload()})}).catch(()=>{})
 }
}
window.addEventListener('pagehide',releaseReady);
window.addEventListener('pageshow',e=>{if(e.persisted&&race&&!race.complete)contact('state')});
function disconnectRace(){
 releaseReady();
 channel++;clearTimeout(pollTimer);clearInterval(displayTimer);
 if(location.hash.startsWith('#race='))history.replaceState(null,'',location.pathname);
 if(r?.duel)r=null;
 race=null;pendingAction=false;screenTag='';lastState=0;busy=false
}
function raceLobby(invite=''){
 clearRound();r=null;
 if(location.protocol==='file:'){
  const bits=ids.map(id=>Number(save.delivered.includes(id))).join('')+repeat(9,i=>Number(save.stamps.includes(i+1)));
  const carry=bits.includes('1');
  return modal(`<h2>双人飞行赛</h2>
  <p class="story">联机需要打开在线版，单人练习仍可离线玩。</p>
  ${carry?`<p>已送达 ${save.delivered.length} 封信，收集 ${save.stamps.length} 枚邮票。</p>
  <p class="roomNote">只带上信件和邮票，不会带上错题和测验记录。</p>
  <a class="primary onlineLink" href="${ONLINE}#carry=${bits}" target="_blank" rel="noopener noreferrer">带上进度去联机</a>`:''}
  <a class="${carry?'testLink':'primary'} onlineLink" href="${ONLINE}#play" target="_blank" rel="noopener noreferrer">${carry?'只打开在线版':'打开在线版'}</a>`)
 }
 const saved=pastRooms();
 show(pageHeader('双人飞行赛')+`<main class="paper lobby">
 <h2>${invite?'小伙伴邀请你一起飞！':'和小伙伴比一比'}</h2>
 ${profileCard()}<div class="roomJoin"><input id="roomCode" aria-label="房间码" placeholder="输入 6 位房间码" autocomplete="off" autocorrect="off" spellcheck="false" maxlength="12" value="${roomPattern.test(invite)?invite:''}">${btn('raceJoin','加入','aux')}</div>
 <div class="raceDivider">或创建新房间</div>
 <div class="raceModes">${['relay','live'].map((m,i)=>btn('raceMode:'+i,`${icon(i?'send':'mail')}<b>${raceName(m)}</b><small>${i?'两人准备好后同时开赛':'可以先后答，各自计时'}</small>`,'',`aria-pressed="${m===modeChoice}"`)).join('')}</div>
 <div class="raceSizes">${[5,10,20,45].map(n=>btn('raceSize:'+n,n+' 题','',`aria-pressed="${n===sizeChoice}"`)).join('')}</div>
 ${btn('raceCreate',icon('send')+'创建房间','primary')}
 <p class="roomNote">同一套题，先比答对数，再比总用时。<br>双方可见本机送信数、邮票数和本局成绩。<br>两人用不同设备或浏览器，房间保留 48 小时。</p>
 ${saved.length?`<section class="roomList"><h3>我的比赛</h3>${saved.map((s,i)=>btn('raceBack:'+i,`<span>${raceName(s.mode)} · ${s.total} 题<small>${formatCode(s.code)}</small></span><b>${s.done?'看成绩':'返回房间'} ›</b>`)).join('')}</section>`:''}
 </main>`,'duelLobby');
 $('#roomCode').addEventListener('keydown',e=>{if(e.key==='Enter'){e.preventDefault();$('[data-do=raceJoin]').click()}});
 if(invite&&!matchMedia('(pointer:coarse)').matches)$('#roomCode').focus()
}
// The URL fragment never reaches the server. Only the two collections can be merged.
let luggage=null;
function importCollection(bits){
 history.replaceState(null,'',location.pathname);
 raceLobby();
 const mail=ids.filter((_,i)=>bits[i]==='1');
 const stamps=Array.from({length:9},(_,i)=>i+1).filter(i=>bits[44+i]==='1'&&ids.every(id=>id%10!==i||mail.includes(id)));
 luggage={mail,stamps};
 modal(`<h2>收到离线版的行李！</h2><p class="story">带来了 ${mail.length} 封信和 ${stamps.length} 枚邮票。要和这台设备的收藏合在一起吗？</p>
 <p class="roomNote">相同的只算一次，原来的进度会保留。</p>
 <div class="center smallActions">${btn('close','先不用','soft')}${btn('raceImport','合并收藏','primary')}</div>`)
}
function enterFromHash(){
 if(/^#carry=[01]{54}$/.test(location.hash)&&location.protocol!=='file:')return importCollection(location.hash.slice(7));
 const code=location.hash.slice(6).toUpperCase();
 if(location.hash==='#play'){history.replaceState(null,'',location.pathname);raceLobby()}
 else if(location.hash.startsWith('#race=')&&roomPattern.test(code)){
  const known=pastRooms().some(s=>s.code===code);
  raceLobby(code);
  if(known)contact('join',{code})
 }
}
window.addEventListener('hashchange',enterFromHash);
function setOption(el){
 for(const b of el.parentElement.children)b.setAttribute('aria-pressed',b===el?'true':'false');
 sfx('tick')
}
function raceAction(a,n,el){
 if(a==='raceMenu')return raceLobby();
 if(a==='profileEdit')return profileEditor();
 if(a==='wechatLogin')return wechatLogin();
 if(a==='wechatOpen'){if(pendingWechatUrl)location.href=pendingWechatUrl;return}
 if(a.startsWith('profileAvatar:')){document.querySelectorAll('.avatarChoice').forEach(b=>b.setAttribute('aria-pressed',b.dataset.do===a));return setOption(el)}
 if(a==='profileSave'){const name=cleanName($('#profileName')?.value);const selected=document.querySelector('.avatarChoice[aria-pressed=true]')?.dataset.do?.split(':')[1]||profileData().avatar;save.profile={name,avatar:avatarInfo(selected).id};persist();closeDialog();if(race)contact('state');else raceLobby();return toast('资料已保存，出发吧！')}
 if(a==='raceImport'&&luggage){
  save.delivered=[...new Set([...save.delivered,...luggage.mail])];
  save.stamps=[...new Set([...save.stamps,...luggage.stamps])];
  luggage=null;closeDialog();persist();sfx('mail');
  toast(persistent?'收藏已合并，出发吧！':'本次已合并，请保持页面打开');return
 }
 if(a==='raceSize'){sizeChoice=n;return setOption(el)}
 if(a==='raceMode'){modeChoice=n?'live':'relay';return setOption(el)}
 if(a==='raceCreate')return contact('create',{size:sizeChoice,mode:modeChoice});
 if(a==='raceBack')return contact('join',{code:pastRooms()[n]?.code});
 if(a==='raceJoin'){
   const code=$('#roomCode').value.split('#race=').pop().toUpperCase().replace(/[\s-]/g,'');
   if(!roomPattern.test(code))return toast('请输入 6 位房间码，或粘贴邀请链接');
   return contact('join',{code})
 }
 if(a==='raceShare')return shareRoom();
 if(a==='raceStart')return contact('start');
 if(a==='raceCancel')return contact('cancel');
 if(a==='raceSkip')return sendAnswer(null);
 if(a==='raceRefresh')return contact('state');
 if(a==='raceRematch'){sizeChoice=race.total;modeChoice=race.mode;raceLobby();return contact('create',{mode:modeChoice,size:sizeChoice})}
 if(a==='raceReview'){
  const set=race.ids.filter((id,i)=>race.players[race.you].answers[i]!==fact(id).n);
  disconnectRace();return practice(set,'比赛错题')
 }
}
async function shareRoom(){
 const link=roomLink(race.code);
 try{await navigator.clipboard.writeText(link);toast('邀请链接已复制，发给小伙伴吧！')}
 catch{modal(`<h2>复制邀请链接</h2><input id="copyRoom" readonly value="${link}"><p class="note">把链接发给一位小伙伴</p>${btn('close','完成','primary')}`);$('#copyRoom').select()}
}
function schedulePoll(ms){
 clearTimeout(pollTimer);if(race&&!race.complete)pollTimer=setTimeout(()=>contact('state'),ms)
}
async function contact(action,data={}){
 const poll=action==='state';
 if(pendingAction)return;
 if(!poll)pendingAction=true;
 const version=channel,seq=++requestNumber,started=performance.now();
 const control=new AbortController(),timeout=setTimeout(()=>control.abort(),8500);
 if(!poll&&$('.duelLobby'))$('.duelLobby').classList.add('connecting');
 try{
  const response=await fetch('/api/'+action,{method:'POST',headers:{'Content-Type':'application/json'},
    body:JSON.stringify({code:race?.code,player:getPlayer(),mail:save.delivered.length,stamps:save.stamps.length,...profilePayload(),...data}),signal:control.signal});
  const result=await response.json().catch(()=>({}));
  if(version!==channel||seq<lastState||poll&&pendingAction)return;
  if(!response.ok||!result.players){
   if([403,404].includes(response.status)){
     save.rooms=pastRooms().filter(s=>s.code!==(data.code||race?.code));persist();raceLobby()
   }
   throw Error(result.error||'暂时连不上邮局，请稍后再试')
  }
  lastState=seq;clockOffset=result.now+(performance.now()-started)/2-performance.now();
  race=result;
  if(action==='create'||action==='join')history.replaceState(null,'','#race='+race.code);
  if(action==='create'||action==='join'||result.complete){
    save.rooms=[{code:race.code,total:race.total,mode:race.mode,expires:race.expires,done:race.complete},...pastRooms().filter(s=>s.code!==race.code)].slice(0,8);persist()
  }
  if(action==='answer')sfx('stamp');
  if($('#netMessage'))$('#netMessage').textContent='';
  renderRace();
  const me=race.players[race.you];
  schedulePoll(me.start&&me.start>race.now?Math.min(350,me.start-race.now+25):race.question?1400:me.ready&&race.mode==='live'&&!me.start?650:me.done===race.total?4000:1800)
 }catch(err){
  if(version!==channel&&action==='state'){if(/[\u4e00-\u9fff]/.test(err.message))toast(err.message);return}
  if(version!==channel&&err.name==='AbortError')return;
  const message=err.message&&/[\u4e00-\u9fff]/.test(err.message)?err.message:'网络有点慢，正在重连…';
  if(race&&version===channel){
   if($('#netMessage'))$('#netMessage').textContent=message;
   if(!poll)toast('正在确认进度，请稍后再试');schedulePoll(1800)
  }else if(version===channel||/[\u4e00-\u9fff]/.test(err.message))toast(message.includes('重连')?'连接暂时中断，请再试一次':message)
 }finally{
  clearTimeout(timeout);
  if(version===channel&&!poll){pendingAction=false;busy=false;$('.connecting')?.classList.remove('connecting')}
 }
}
function sendAnswer(value){
 if(!race?.question||busy||pendingAction)return;
 busy=true;hush();contact('answer',{answer:value,index:race.players[race.you].done})
}
function crewName(i){return i?'蓝翼队':'红翼队'}
function raceBars(compact=false){
 return `<div class="crews ${compact?'compact':''}">${[0,1].map(i=>{
 const p=race.players[i],title=esc(p?.name||crewName(i))+(race.you===i?' · 我':'');
 const status=!p?'等加入':p.done===race.total?'已交卷':p.start?p.done+' / '+race.total:p.ready?'已准备':'待起飞';
 return `<section class="crew team${i}"><div class="crewIdentity">${p?avatarVisual(p.avatar,'crewAvatar'):''}<strong>${title}</strong><b>${status}${p?.online===false?' · 离线':''}</b></div><div class="runway"><i style="width:${100*(p?.done||0)/race.total}%">${p?icon('send'):''}</i></div>${compact?'':`<small>${p?'送信 '+p.mail+'/45 · 邮票 '+p.stamps+'/9':'把邀请链接发给朋友'}</small>`}</section>`
 }).join('')}</div>`
}
function updateClock(){
 if(!race)return;
 const p=race.players[race.you],elapsed=performance.now()+clockOffset-p.start;
 if($('#raceClock'))$('#raceClock').textContent=elapsed<0?Math.ceil(-elapsed/1000):race.question?(elapsed/1000).toFixed(1)+' 秒':'起飞！'
}
function renderRace(){
 const {total,players,you,question,mode,complete,code}=race,me=players[you];
 const tag=complete?'end':question?'q'+me.done:me.done===total?'waiting':me.start?'countdown':me.ready?'ready':'idle';
 if(screenTag===tag){
  const bars=$('.crews');if(bars)bars.outerHTML=raceBars(!!question);
  updateClock();return
 }
 screenTag=tag;clearInterval(displayTimer);hush();typed='';busy=false;
 if(complete)return raceReport();
 displayTimer=setInterval(updateClock,100);
 const common='<small id="netMessage" role="status"></small>';
 if(question){
  r={duel:true,q:[{id:question,kind:'recall'}]};
  const f=fact(question);
  show(pageHeader('第 '+(me.done+1)+' / '+total+' 题')+`<main class="paper recall racing">
  ${raceBars(true)}<div class="raceWatch" id="raceClock"></div>
  <div class="equation">${f.a} × ${f.b} = <em id="answer" aria-live="polite">?</em></div>
  <div class="keys">${repeat(9,i=>btn('digit:'+(i+1),i+1,'num'))}${named('erase','delete','退格','num erase')}${btn('digit:0','0','num')}${btn('enter',(me.done+1===total?'交卷':'提交')+keyBadge('↵'),'num enter')}</div>
  <div class="center helpers">${btn('listen',icon('volume-2')+'听题','soft')}${btn('raceSkip','不会','soft')}</div>${common}
  </main>`,'lesson racePlay');
  updateClock();return
 }
 r=null;
 const finished=me.done===total;
 const note=finished?'已交卷！等小伙伴完成后看对比':me.start?'准备起飞':me.ready?'准备好了，等对方一起出发':mode==='live'?'两人都准备好后，倒数三秒一起飞！':'先后答同一套题，各自计时';
 show(pageHeader(raceName(mode))+`<main class="paper room">
 <div class="crewFaces">${avatarVisual(players[0]?.avatar)}${art('letter')}${avatarVisual(players[1]?.avatar||'kitty')}</div>
 <h2>${note}</h2>
 ${me.start&&!finished?'<div id="raceClock" class="bigCount"></div>':finished?`<p>答对 ${me.right} / ${total} 题 · 用时 ${duration(me.time)}</p>`:`<p class="roomNote">共 ${total} 题 · 开始后即使离开也会计时</p>`}
 ${raceBars()}
 ${me.start?'':me.ready?btn('raceCancel','取消准备','soft'):btn('raceStart',icon('send')+(mode==='live'?'我准备好了':'开始起飞')+keyBadge('↵'),'primary')}
 <div class="ticket"><span>房间码</span><b>${formatCode(code)}</b>${btn('raceShare','复制邀请链接','soft')}</div>
 <p class="roomNote">${me.start&&!finished?'比赛开始后，离开页面也会计时。':me.ready&&!me.start?'离开房间会自动取消准备。':'48 小时内用原浏览器从「我的比赛」返回。'}</p>
 ${common}</main>`,'raceRoom');
 updateClock();if(me.start&&!finished)sfx('test')
}
function raceReport(){
 const {players,ids:list,you,total}=race,me=players[you],other=players[1-you];
 const delta=me.right-other.right||ticks(other.time)-ticks(me.time);
 const winner=delta===0?'平局，默契满分！':crewName(delta>0?you:1-you)+'获胜！';
 const gap=(me.right===other.right?'答对数相同':'答对数相差 '+Math.abs(me.right-other.right)+' 题')+' · '+(ticks(me.time)===ticks(other.time)?'用时相同':'用时相差 '+duration(10*Math.abs(ticks(me.time)-ticks(other.time))));
 const rows=list.map((id,k)=>{
  const f=fact(id);
  return `<tr><th>${f.a} × ${f.b}<small>＝ ${f.n}</small></th>${players.map(p=>`<td class="${p.answers[k]===f.n?'right':'miss'}">${p.answers[k]===f.n?'✓ ':'✗ '}${p.answers[k]??'不会'}<small>${duration(p.splits[k])}</small></td>`).join('')}</tr>`
 }).join('');
 show(pageHeader('比赛成绩')+`<main class="paper podium"><h2>${icon('trophy')}${winner}</h2><p>${gap}</p>
 <div class="podiumTeams">${players.map((p,i)=>`<div class="team${i}">${avatarVisual(p.avatar)}<b>${esc(p.name||crewName(i))}${i===you?' · 我':''}</b><strong>${Math.round(p.right*100/total)} 分</strong><span>答对 ${p.right} / ${total}</span><b>${duration(p.time)}</b><small>送信 ${p.mail}/45 · 邮票 ${p.stamps}/9</small></div>`).join('')}</div>
 <div class="center resultBtns">${me.right<total?btn('raceReview','练我的错题','aux'):''}${btn('raceRematch','再来一场','primary')}</div>
 ${btn('raceMenu','返回比赛大厅','testLink')}
 <p class="roomNote">服务器计时，含网络传输时间，不含等待对手的时间。</p>
 <table><thead><tr><th>同题对比</th><th>红翼队</th><th>蓝翼队</th></tr></thead><tbody>${rows}</tbody></table></main>`,'raceReport');
 sfx(delta>0?'perfect':'score');if(delta>=0){burst();setTimeout(fireworks,80)}
}

function fireworks(){
 if(matchMedia('(prefers-reduced-motion: reduce)').matches)return;
 const colors=['#ff5f7a','#ffd43b','#55d6be','#7aa8ff','#c892ff'];
 for(let n=0;n<3;n++)setTimeout(()=>{
  const x=innerWidth*(.23+n*.27),y=innerHeight*(.22+(n%2)*.08);
  for(let i=0;i<22;i++){const e=document.createElement('i'),a=i*Math.PI*2/22,s=65+Math.random()*90;e.className='firework';e.style.cssText=`left:${x}px;top:${y}px;background:${colors[(i+n)%colors.length]};--dx:${Math.cos(a)*s}px;--dy:${Math.sin(a)*s}px`;document.body.append(e);e.addEventListener('animationend',()=>e.remove(),{once:true})}
 },n*180)
}
async function loadWechatProfile(){
 try{
  const r=await fetch('/api/auth/me',{credentials:'same-origin'});const p=await r.json();
  if(p.authenticated&&p.name){wechatAuthState=true;save.profile={name:cleanName(p.name),avatar:avatarInfo(p.avatar).id};persist();refreshWechatHomeCard()}
 }catch{}
}
setTimeout(loadWechatProfile,50);
