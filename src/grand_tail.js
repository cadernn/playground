// ===== INTERACTION FRAMEWORK =====
const marker=mesh(scene,ringG,cyanG,0,.08,0,.34,.34,.6,false);marker.rotation.x=-Math.PI/2;marker.visible=false;
const particles=[];
const keys=new Set(),done=new Set();
let ride=null,near=-1,dest=null,route=[],pending=-1,elapsed=0,gait=0,theta=0,audio=null,sound=false,msgTimer=0,msg='',last=performance.now();
const prevP=v(),dirV=v(0,0,1);
const action=$('#action'),hint=$('#hint'),airPad=$('#airPad'),clamp=T.MathUtils.clamp,icons=['◈','↘','✦','⚡','➤','⚓','✧','◉','↕','◍','◊','✺','▤','≈','⌘','✈','❖','⇅','◔','☂','⬢','⛵','⌂','✹','⛭','➤','⇧','⊛','✸','◎','✿','✎','☄','⇹','✱','⊘','⧫','◇','✥','⌬','⚙','⌖','☍','❁','✜','⊞','▲','✹','❃','◍','⊚','☼','◈','⊛','⊛','⊛','⊛','⊛','⊛'];
// ---- 视角状态：主视角(fp) / 俯视角(top) ----
let viewMode='fp';   // 'fp' 越肩主视角 | 'fpp' 真正第一人称 | 'top' 俯视角
const fpCam=new T.PerspectiveCamera(72,innerWidth/innerHeight,.06,800);fpCam.rotation.order='YXZ';
let activeCam=camera,fppYaw=Math.PI,fppPitch=-.04,fppTurn=0;
const VIEW_L={fp:'主视角',fpp:'第一人称',top:'俯视角'};
let orbitYaw=0,orbitPitch=.46,orbitDist=1;      // 主视角：用户可控制的水平环绕/俯仰/远近
let topYaw=.27,topPitch=.77;                     // 俯视角：可拖动旋转方位与俯角
let heading=0;                                   // 主角当前朝向（平滑），用于主视角基方向
function setViewBtn(){$('#viewBtn').textContent='视角 '+VIEW_L[viewMode]}
function speak(s,sec=3){msg=s;msgTimer=sec}
function AC(){if(!audio)audio=new (window.AudioContext||window.webkitAudioContext)();if(audio.state==='suspended')audio.resume();return audio}
function ping(f=560){if(!sound)return;try{const c=AC(),o=c.createOscillator(),a=c.createGain(),now=c.currentTime;o.frequency.value=f;a.gain.setValueAtTime(.05,now);a.gain.exponentialRampToValueAtTime(.001,now+.26);o.connect(a);a.connect(c.destination);o.start();o.stop(now+.28)}catch{}}
// ===== 背景音乐：WebAudio 合成的八音盒风小调（120BPM，C-Am-F-G 四小节循环：铃音主旋律 + 分解和弦 + 低音 + 轻打击 + 回声） =====
const mus={on:true,timer:0,step:0,next:0,out:null,delay:null,gain:null,noise:null};
const midi=m=>440*Math.pow(2,(m-69)/12);
const CHORDS=[
  {root:36,arp:[60,64,67,72],lead:[[0,72],[2,76],[4,79],[6,76],[8,74],[10,72],[12,67],[14,69]]},
  {root:33,arp:[57,60,64,69],lead:[[0,69],[2,72],[4,76],[6,72],[8,71],[10,74],[12,72],[14,69]]},
  {root:41,arp:[53,57,60,65],lead:[[0,69],[2,72],[4,77],[6,72],[8,74],[10,72],[12,69],[14,65]]},
  {root:43,arp:[55,59,62,67],lead:[[0,67],[2,71],[4,74],[6,71],[8,72],[10,76],[12,79],[14,76]]}];
const ARP=[0,1,2,3,2,1,0,2];
function buildMusic(){
  if(mus.out)return;const c=AC();
  const comp=c.createDynamicsCompressor();comp.threshold.value=-16;comp.ratio.value=4;comp.connect(c.destination);
  const out=c.createGain();out.gain.value=0;out.connect(comp);
  const dly=c.createDelay(1);dly.delayTime.value=.29;const fb=c.createGain();fb.gain.value=.3;const wet=c.createGain();wet.gain.value=.3;
  dly.connect(fb);fb.connect(dly);dly.connect(wet);wet.connect(out);
  const len=Math.floor(c.sampleRate*1.2),buf=c.createBuffer(1,len,c.sampleRate),d=buf.getChannelData(0);
  for(let i=0;i<len;i++)d[i]=Math.random()*2-1;
  const g0=c.createGain();g0.gain.value=.5;g0.connect(out);
  mus.out=out;mus.delay=dly;mus.noise=buf;mus.gain=g0;
}
function mnote(freq,t,dur,type,vol,send=0){
  const c=audio,o=c.createOscillator(),g=c.createGain();o.type=type;o.frequency.value=freq;
  g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(vol,t+.012);g.gain.exponentialRampToValueAtTime(.0001,t+dur);
  o.connect(g);g.connect(mus.gain);
  if(send>0){const s=c.createGain();s.gain.value=send;g.connect(s);s.connect(mus.delay)}
  o.start(t);o.stop(t+dur+.06);
}
function mnoise(t,dur,type,freq,vol,q=1){
  const c=audio,s=c.createBufferSource();s.buffer=mus.noise;const f=c.createBiquadFilter();f.type=type;f.frequency.value=freq;f.Q.value=q;
  const g=c.createGain();g.gain.setValueAtTime(vol,t);g.gain.exponentialRampToValueAtTime(.0001,t+dur);
  s.connect(f);f.connect(g);g.connect(mus.gain);s.start(t);s.stop(t+dur+.02);
}
function mstep(i,t){
  const bar=Math.floor(i/16)%4,st=i%16,ch=CHORDS[bar];
  if(st===0||st===8||st===10){const c=audio,o=c.createOscillator(),g=c.createGain();o.type='sine';
    o.frequency.setValueAtTime(150,t);o.frequency.exponentialRampToValueAtTime(46,t+.13);
    g.gain.setValueAtTime(.85,t);g.gain.exponentialRampToValueAtTime(.001,t+.24);o.connect(g);g.connect(mus.gain);o.start(t);o.stop(t+.28)}
  if(st===4||st===12){mnoise(t,.14,'bandpass',1900,.3,.9);mnote(190,t,.07,'triangle',.09)}
  if(st%2===1)mnoise(t,.045,'highpass',7600,.085);else if(st%4===2)mnoise(t,.05,'highpass',6800,.05);
  if(st===0||st===8)mnote(midi(ch.root),t,.5,'triangle',.3);
  if(st===4||st===12)mnote(midi(ch.root+7),t,.28,'triangle',.17);
  if(st===10||st===14)mnote(midi(ch.root+12),t,.16,'triangle',.13);
  if(st%2===0){const n=ch.arp[ARP[st/2]];mnote(midi(n),t,.34,'sine',.11,.55);mnote(midi(n+12),t,.2,'triangle',.045,.45)}
  for(const [s0,m] of ch.lead)if(s0===st){mnote(midi(m),t,.55,'sine',.19,.65);mnote(midi(m+12),t,.38,'triangle',.07,.5);mnote(midi(m-12),t,.42,'triangle',.05)}
  if(bar===3&&st===15)mnoise(t,.09,'bandpass',2400,.2,.8);
}
function musicTick(){
  if(!mus.on||!audio||!mus.out)return;const c=audio,spb=.125;
  while(mus.next<c.currentTime+.14){mstep(mus.step,Math.max(mus.next,c.currentTime+.02));mus.step++;mus.next+=spb}
}
function startMusic(){
  try{buildMusic();const c=AC();if(mus.timer)return;
    mus.next=c.currentTime+.08;mus.out.gain.cancelScheduledValues(c.currentTime);mus.out.gain.setValueAtTime(mus.out.gain.value,c.currentTime);mus.out.gain.linearRampToValueAtTime(1,c.currentTime+.6);
    mus.timer=setInterval(musicTick,40)}catch(e){}
}
function stopMusic(){
  if(!mus.timer)return;clearInterval(mus.timer);mus.timer=0;const c=audio;
  if(c&&mus.out){mus.out.gain.cancelScheduledValues(c.currentTime);mus.out.gain.setTargetAtTime(0,c.currentTime,.15)}
}
function toggleMusic(){mus.on=!mus.on;$('#musicBtn').textContent=mus.on?'音乐 开':'音乐 关';$('#musicBtn').setAttribute('aria-pressed',mus.on);if(mus.on)startMusic();else stopMusic();ping(mus.on?720:420)}
$('#musicBtn').onclick=toggleMusic;
const unlockMusic=()=>{if(mus.on&&!mus.timer&&entered)startMusic()};
$('#go').addEventListener('click',()=>setTimeout(unlockMusic,80));
addEventListener('pointerdown',unlockMusic,true);addEventListener('keydown',unlockMusic,true);
$('#sound').onclick=e=>{sound=!sound;e.currentTarget.textContent=sound?'音效 开':'音效 关';e.currentTarget.setAttribute('aria-pressed',sound);ping()};
$('#timeBtn').onclick=()=>{const i=(TIMES.indexOf(ENV.time)+1)%TIMES.length;ENV.time=TIMES[i];applyEnv();$('#timeBtn').textContent='时间 '+TIME_L[ENV.time];speak('时间切换：'+TIME_L[ENV.time],2);ping(620)};
$('#wxBtn').onclick=()=>{const i=(WXS.indexOf(ENV.weather)+1)%WXS.length;ENV.weather=WXS[i];applyEnv();$('#wxBtn').textContent='天气 '+WX_L[ENV.weather];speak('天气切换：'+WX_L[ENV.weather],2);ping(520)};
function toggleView(){viewMode=viewMode==='fp'?'fpp':viewMode==='fpp'?'top':'fp';setViewBtn();
  orbitYaw=0;orbitPitch=.46;orbitDist=1;topYaw=.27;topPitch=.77;fppTurn=0;fppPitch=-.04;
  if(viewMode==='fpp'&&!ride)fppYaw=heading+Math.PI;
  speak(viewMode==='fpp'?'第一人称：拖动屏幕环视，WASD 走路':viewMode==='fp'?'主视角：拖动屏幕或按方向键环视':'俯视角：可拖动旋转园景',2.6);ping(700)}
$('#viewBtn').onclick=toggleView;
setViewBtn();

function valid(x,z){
  if(Math.hypot(x,z)>75.5)return false;
  return !obstacles.some(o=>Math.hypot(x-o.x,z-o.z)<o.r);
}
function pathTo(goal){
  const cell=1.3,W=120,H=120,origin=v(-78,0,-78),pos=(x,z)=>v(origin.x+x*cell,0,origin.z+z*cell),id=(x,z)=>z*W+x;
  const grid=p=>[clamp(Math.round((p.x-origin.x)/cell),0,W-1),clamp(Math.round((p.z-origin.z)/cell),0,H-1)];
  const [sx,sz]=grid(actor.position),[gx,gz]=grid(goal),start=id(sx,sz),end=id(gx,gz),q=[[sx,sz]],back=new Map([[start,-1]]);
  let best=start,bestD=Infinity;
  for(let j=0;j<q.length;j++){
    const [x,z]=q[j],k=id(x,z),dist=(x-gx)**2+(z-gz)**2;
    if(dist<bestD){bestD=dist;best=k}if(k===end)break;
    for(const [dx,dz] of [[1,0],[-1,0],[0,1],[0,-1]]){const a=x+dx,b=z+dz,n=id(a,b),p=pos(a,b);
      if(a>=0&&a<W&&b>=0&&b<H&&!back.has(n)&&valid(p.x,p.z)){back.set(n,k);q.push([a,b])}}
  }
  const res=[];for(let n=best;n!==start;n=back.get(n))res.unshift(pos(n%W,Math.floor(n/W)));
  // 网格精度到不了入口时，补上最后一段走向真实入口
  const lastP=res.length?res[res.length-1]:actor.position;
  if(valid(goal.x,goal.z)&&Math.hypot(goal.x-lastP.x,goal.z-lastP.z)<2.6)res.push(goal.clone());
  return res;
}
function walkTo(p){dest=p.clone();route=pathTo(p);marker.visible=route.length>0;marker.position.set(p.x,.08,p.z)}
// 选择设施：主角自己走过去（不瞬移），到达入口附近再登车
function guide(i){if(ride||i<0||i>=rides.length)return;const r=rides[i];
  if(actor.position.distanceTo(r.gate)<1.5){pending=i;start(i);return}
  pending=i;keys.clear();walkTo(r.gate);speak(`正走向${r.name}`,3)}
function step(dx,dz){const p=actor.position;if(valid(p.x+dx,p.z))p.x+=dx;if(valid(p.x,p.z+dz))p.z+=dz}
function faceAngle(x,z,dt){if(Math.abs(x)+Math.abs(z)<.0001)return;const y=Math.atan2(x,z),d=Math.atan2(Math.sin(y-actor.rotation.y),Math.cos(y-actor.rotation.y));actor.rotation.y+=d*(1-Math.exp(-16*dt))}
function animateActor(speed,dt,pose){gait+=dt*(speed?11:3);const a=Math.sin(gait);
  body.position.y=pose?0:(speed?Math.abs(a)*.085:Math.sin(gait)*.02);
  for(let i=0;i<2;i++){const d=i===0?1:-1;legs[i].rotation.x=pose?-1.18:d*a*speed*.75;arms[i].rotation.x=pose?-.55:-d*a*speed*.65}
  head.rotation.z=pose?.05:a*.025}
function score(){const total=rides.length;
  $('#score').innerHTML=`<b>★</b> ${done.size} / ${total}`;
  for(const [i,r] of rides.entries()){const dn=done.has(i);
    r.btn.classList.toggle('done',dn);
    const ic=r.btn.querySelector('.ico');if(ic)ic.textContent=dn?'★':(icons[i]||r.icon||'✦')}
  updateMeta(true);updRideBtn()}
function reset(){ride=null;dest=null;route=[];pending=-1;near=-1;keys.clear();actor.position.set(0,0,3.2);actor.rotation.set(0,.25,0);marker.visible=false;focus.set(0,.5,0);done.clear();score();speak('新一轮探索开始！',2)}
$('#reset').onclick=reset;

// ===== 界面：设施面板（分类/卡片/距离）与全园地图 =====
const CATS=[['all','全部'],['thrill','刺激'],['family','亲子'],['water','水上'],['spin','旋转'],['sight','观光']];
const CCOL={thrill:'#ff7a7a',family:'#ffd166',water:'#6fc8ff',spin:'#b08cff',sight:'#7fe0a8'};
const CATOF={
  thrill:['过山车','小过山车','太空梭','跳楼机','海盗船','大摆锤','星际风暴','蹦极塔','太空舱','疯狂巴士','摩天秋千','摆摆龙','弹跳飞人','冲浪高手','旋转飞盘'],
  water:['彩虹滑道','漂流','游船','香蕉船','水上滚筒','碰碰船'],
  spin:['摩天轮','迷你摩天轮','旋转木马','咖啡杯','旋转飞椅','章鱼机','飞碟','小蜜蜂','飞天扫帚','太空火箭','转转桶','旋转飞毯','直升机','小丑转椅','旋转小鸭','转转雪圈','摇摆屋','碰碰车','卡丁车'],
  sight:['缆车','小火车','热气球','飘飘球','叮当电车','动感影院','淘气堡','挖掘机']};
{const catMap={};for(const [c,arr] of Object.entries(CATOF))for(const n of arr)catMap[n]=c;
 for(const r of rides)r.cat=catMap[r.short]||'family';}
const rideSheet=$('#rideSheet'),mapSheet=$('#mapSheet'),pickBtn=$('#pickRide'),mapBtn=$('#mapBtn');
$('#rideCount').textContent=rides.length;
let curCat='all';
for(const [key,label] of CATS){const b=document.createElement('button');b.textContent=label;b.dataset.cat=key;if(key==='all')b.classList.add('on');
  b.onclick=()=>{curCat=key;for(const x of $('#cats').children)x.classList.toggle('on',x===b);applyCat();ping(640)};
  $('#cats').appendChild(b)}
function applyCat(){for(const r of rides){if(!r.btn)continue;r.btn.hidden=!(curCat==='all'||r.cat===curCat)}}
let metaT=0;
function updateMeta(force){
  for(const [i,r] of rides.entries()){const m=r.btn&&r.btn.querySelector('.meta');if(!m)continue;
    if(!force&&!r.btn.offsetParent)continue;
    const d=Math.round(Math.hypot(actor.position.x-r.gate.x,actor.position.z-r.gate.z));
    const t=done.has(i)?'★ 已打卡':(d<2?'就在门口':d+' 米');if(m.textContent!==t)m.textContent=t}
  updRideBtn();
}
function updRideBtn(){const b=$('#pickRide');b.classList.toggle('on',rideSheet.classList.contains('open'));mapBtn.classList.toggle('on',mapSheet.classList.contains('open'))}
function setSheet(which){
  rideSheet.classList.toggle('open',which==='ride');mapSheet.classList.toggle('open',which==='map');updRideBtn();
  if(which==='ride'){applyCat();updateMeta(true);ping(680)}
  if(which==='map'){ping(720);if(!mapRaf)mapTick()}
}
pickBtn.onclick=()=>setSheet(rideSheet.classList.contains('open')?null:'ride');
$('#rideClose').onclick=()=>setSheet(null);
mapBtn.onclick=()=>setSheet(mapSheet.classList.contains('open')?null:'map');
$('#mapClose').onclick=()=>setSheet(null);
// ---- 全园地图 ----
const mapCv=$('#mapCanvas'),mg=mapCv.getContext('2d'),MS=450/84;
const m2p=(x,z)=>[450+x*MS,450+z*MS];
let mapRaf=0;
function drawMap(){
  const S=MS;mg.clearRect(0,0,900,900);
  const bg=mg.createRadialGradient(450,420,60,450,450,480);bg.addColorStop(0,'#f2fbff');bg.addColorStop(.5,'#a8e4d0');bg.addColorStop(1,'#63c4a4');mg.fillStyle=bg;mg.fillRect(0,0,900,900);
  // 草地斑点
  mg.fillStyle='rgba(255,255,255,.13)';for(let i=0;i<46;i++){const a=i*2.39,r=(i%9)*42+40;mg.beginPath();mg.arc(450+Math.cos(a)*r,450+Math.sin(a)*r,26+(i%5)*9,0,TAU);mg.fill()}
  // 步道环
  mg.strokeStyle='rgba(255,249,232,.9)';mg.lineCap='round';
  for(const rad of [6,22,36,50,62,73]){mg.lineWidth=rad===6?10:7;mg.beginPath();mg.arc(450,450,rad*S,0,TAU);mg.stroke()}
  // 放射步道
  mg.lineWidth=4;mg.strokeStyle='rgba(255,249,232,.55)';
  for(let k=0;k<8;k++){const a=k*TAU/8+.18;mg.beginPath();mg.moveTo(450+Math.cos(a)*6*S,450+Math.sin(a)*6*S);mg.lineTo(450+Math.cos(a+.1)*73*S,450+Math.sin(a+.1)*73*S);mg.stroke()}
  // 中心广场 + 喷泉
  mg.fillStyle='#fff2d2';mg.beginPath();mg.arc(450,450,6*S,0,TAU);mg.fill();
  mg.fillStyle='#8fd8ff';mg.beginPath();mg.arc(450,450,2.1*S,0,TAU);mg.fill();
  // 运河
  mg.lineWidth=2.9*S;mg.strokeStyle='#59c0ec';mg.beginPath();mg.arc(450,450,77.2*S,0,TAU);mg.stroke();
  mg.lineWidth=1.0*S;mg.strokeStyle='rgba(255,255,255,.5)';mg.beginPath();mg.arc(450,450,77.2*S,0,TAU);mg.stroke();
  // 轨道
  mg.setLineDash([12,9]);mg.lineWidth=4.5;
  mg.strokeStyle='#b07a4e';mg.beginPath();mg.arc(450,450,66.75*S,0,TAU);mg.stroke();
  mg.strokeStyle='#ff7d7d';mg.beginPath();mg.arc(450,450,71.9*S,0,TAU);mg.stroke();mg.setLineDash([]);
  // 桥
  for(const [bx,bz,rot] of [[-54.6,54.6,-Math.PI/4],[54.6,54.6,Math.PI/4]]){const [px,py]=m2p(bx,bz);mg.save();mg.translate(px,py);mg.rotate(rot);mg.fillStyle='#c98f5f';mg.fillRect(-24,-8,48,16);mg.restore()}
  // 设施：圆点 + 标签（自动避让）
  const placed=[];
  const hit=(x0,y0,x1,y1)=>placed.some(r=>x1>r[0]&&x0<r[2]&&y1>r[1]&&y0<r[3]);
  for(const [i,r] of rides.entries()){
    const [px,py]=m2p(r.cx,r.cz),col=CCOL[r.cat]||r.col,dn=done.has(i);
    const rad=Math.max(8,r.rr*S*.42);
    mg.beginPath();mg.arc(px,py,rad+3,0,TAU);mg.fillStyle='rgba(255,255,255,.7)';mg.fill();
    mg.beginPath();mg.arc(px,py,rad,0,TAU);mg.fillStyle=col;mg.fill();
    mg.lineWidth=2;mg.strokeStyle='rgba(255,255,255,.85)';mg.stroke();
    if(dn){mg.fillStyle='#fff8d8';mg.beginPath();mg.arc(px+rad*.7,py-rad*.7,6,0,TAU);mg.fill();mg.fillStyle='#c58a12';mg.font='900 11px system-ui';mg.textAlign='center';mg.textBaseline='middle';mg.fillText('★',px+rad*.7,py-rad*.7+.5)}
  }
  mg.font='800 15px system-ui';mg.textAlign='left';mg.textBaseline='middle';
  for(const [i,r] of rides.entries()){
    const [px,py]=m2p(r.cx,r.cz);const tw=mg.measureText(r.short).width,rad=Math.max(8,r.rr*S*.42);
    const tx=px+rad+6,ty=py,box=[tx-3,ty-10,tx+tw+6,ty+10];
    if(hit(...box)||tx+tw>894)continue;placed.push(box);
    mg.fillStyle='rgba(22,16,40,.62)';mg.beginPath();mg.roundRect(tx-3,ty-10,tw+8,20,7);mg.fill();
    mg.fillStyle='#fff7e8';mg.fillText(r.short,tx+1,ty+1);
  }
  // 主角
  const [hx,hy]=m2p(actor.position.x,actor.position.z),pulse=.5+.5*Math.sin(performance.now()*.006);
  mg.beginPath();mg.arc(hx,hy,17+pulse*9,0,TAU);mg.strokeStyle='rgba(255,255,255,'+(.75-pulse*.45)+')';mg.lineWidth=3;mg.stroke();
  mg.beginPath();mg.arc(hx,hy,8,0,TAU);mg.fillStyle='#ffffff';mg.fill();mg.lineWidth=3;mg.strokeStyle='#ff8ab0';mg.stroke();
}
function mapTick(){if(!mapSheet.classList.contains('open')){mapRaf=0;return}drawMap();mapRaf=requestAnimationFrame(mapTick)}
mapCv.addEventListener('pointerdown',e=>{const rc=mapCv.getBoundingClientRect(),x=(e.clientX-rc.left)/rc.width*900,y=(e.clientY-rc.top)/rc.height*900;
  let best=-1,bd=1e9;for(const [i,r] of rides.entries()){const [px,py]=m2p(r.cx,r.cz),d=Math.hypot(px-x,py-y);if(d<bd){bd=d;best=i}}
  if(best>=0&&bd<38){setSheet(null);guide(best)}});

function start(i){if(ride)return;const r=rides[i];
  ride={i,t:0,from:actor.position.clone(),a:theta,drive:r.drive||null,boardPt:r.boardPt?r.boardPt.clone():null};
  if(r.alignDock)r.alignDock();
  r.active=true;carInput.x=carInput.z=0;balloonInput.x=balloonInput.z=balloonInput.up=0;planeInput.up=0;if(typeof setSheet==='function')setSheet(null);
  pending=-1;route=[];dest=null;marker.visible=false;keys.clear();
  actor.rotation.set(0,actor.rotation.y,0);
  heading=actor.rotation.y;prevP.copy(actor.position);dirV.set(Math.sin(heading),0,Math.cos(heading));
  orbitYaw=0;orbitPitch=.46;orbitDist=1;fppTurn=0;fppPitch=-.04;
  ping();speak(r.hint||'出发啦！',3)}
function stop(cancel=false){
  if(!ride)return;const i=ride.i,r=rides[i];ride=null;r.active=false;carInput.x=carInput.z=0;balloonInput.x=balloonInput.z=balloonInput.up=0;planeInput.up=0;
  actor.position.set(r.exit.x,0,r.exit.z);actor.rotation.set(0,.25,0);
  keys.clear();pending=-1;dest=null;route=[];marker.visible=false;
  orbitYaw=0;orbitPitch=.46;orbitDist=1;
  if(cancel){speak('回到广场',2);return}
  done.add(i);score();ping(760);
  const n=done.size===rides.length?46:16;
  for(let j=0;j<n;j++){const o=mesh(scene,boxG,j%2?bulb:cyanG,r.exit.x,1.2,r.exit.z,.12,.12,.12,false);particles.push({o,v:v((seed()-.5)*3.4,1.2+seed()*3.2,(seed()-.5)*3.4),t:1.4+seed()*.5})}
  speak(done.size===rides.length?'全部通关！你是星光嘉年华小冠军！':`拿到${r.short}星章！`,4);
}
// ---- 镜头交互：拖动旋转视角 / 滚轮远近 / 方向键环视 ----
const dom=renderer.domElement,ray=new T.Raycaster(),plane=new T.Plane(v(0,1,0),0),hit=v();
let drag=null;
dom.addEventListener('contextmenu',e=>e.preventDefault());
dom.addEventListener('pointerdown',e=>{
  if(!entered)return;
  if(e.button===2){toggleView();return}
  drag={id:e.pointerId,x:e.clientX,y:e.clientY,moved:0,t:performance.now()};
  try{dom.setPointerCapture(e.pointerId)}catch{}
});
dom.addEventListener('pointermove',e=>{
  if(!drag||e.pointerId!==drag.id)return;
  const dx=e.clientX-drag.x,dy=e.clientY-drag.y;
  drag.moved+=Math.abs(dx)+Math.abs(dy);drag.x=e.clientX;drag.y=e.clientY;
  if(viewMode==='fpp'){if(ride)fppTurn-=dx*.0045;else fppYaw-=dx*.0045;fppPitch=clamp(fppPitch-dy*.0035,-1.05,1.0)}
  else if(viewMode==='fp'){orbitYaw-=dx*.0075;orbitPitch=clamp(orbitPitch+dy*.005,.06,1.15)}
  else{topYaw-=dx*.0065;topPitch=clamp(topPitch+dy*.004,.42,1.25)}
});
function endDrag(e){
  if(!drag||e.pointerId!==drag.id)return;
  const click=drag.moved<8&&performance.now()-drag.t<450;drag=null;
  if(!click||ride)return;
  const rect=dom.getBoundingClientRect();
  ray.setFromCamera({x:(e.clientX-rect.left)/rect.width*2-1,y:1-(e.clientY-rect.top)/rect.height*2},activeCam);
  if(ray.ray.intersectPlane(plane,hit)&&valid(hit.x,hit.z)){pending=-1;walkTo(hit)}
}
dom.addEventListener('pointerup',endDrag);
dom.addEventListener('pointercancel',()=>{drag=null});
dom.addEventListener('wheel',e=>{e.preventDefault();orbitDist=clamp(orbitDist+e.deltaY*.0011,.55,2.2)}, {passive:false});
const moveKeys=new Set(['KeyW','KeyA','KeyS','KeyD','ArrowUp','ArrowLeft','ArrowDown','ArrowRight']);
addEventListener('keydown',e=>{
  if(!entered)return;
  if(ride){
    if(moveKeys.has(e.code)||e.code==='KeyQ'||e.code==='KeyE'){e.preventDefault();keys.add(e.code)}
    if(e.code==='Escape')stop(true);
    return;
  }
  if(moveKeys.has(e.code)){e.preventDefault();keys.add(e.code)}
  if(viewMode==='fpp'&&(e.code==='KeyQ'||e.code==='KeyE')){e.preventDefault();keys.add(e.code)}
  if(e.code==='KeyE'&&!e.repeat&&!ride&&near>=0)start(near);
  if(e.code==='Escape'&&ride)stop(true);
});
addEventListener('keyup',e=>keys.delete(e.code));addEventListener('blur',()=>keys.clear());
for(const b of document.querySelectorAll('[data-key]')){const k=b.dataset.key;b.onpointerdown=e=>{e.preventDefault();b.setPointerCapture(e.pointerId);keys.add(k)};b.onlostpointercapture=b.onpointerup=b.onpointercancel=()=>keys.delete(k)}
action.onclick=()=>{if(ride)stop(false);else if(near>=0)start(near)};
function resize(){const a=innerWidth/innerHeight,half=17.5;fpCam.aspect=a;fpCam.updateProjectionMatrix();camera.left=-half*a;camera.right=half*a;camera.top=half;camera.bottom=-half;camera.updateProjectionMatrix();renderer.setSize(innerWidth,innerHeight,false)}
addEventListener('resize',resize);resize();
const wp=v(),uv=v(),wanted=v(),speed=10.5,camOff=v(),camPos=v(),topW=v(),boardTo=v(),lastPos=v();
const seatQ=new T.Quaternion();
function ease(t){return t*t*(3-2*t)}
const tmpV=v();
function lerpAngle(a,b,t){const d=Math.atan2(Math.sin(b-a),Math.cos(b-a));return a+d*t}
function frame(now){
  requestAnimationFrame(frame);
  const dt=Math.min(.045,Math.max(0,(now-last)/1000));last=now;
  if(document.hidden||(ready&&!entered))return;
  elapsed+=dt;elapsedFromEnv+=dt;msgTimer-=dt;let pose=false,moving=0;updateEnv(dt);
  metaT-=dt;if(metaT<=0){metaT=.45;updateMeta(false)}
  mote.position.y=Math.sin(elapsed*.8)*.25;
  for(const r of rides)r.tick(elapsed,dt);
  if(ride){
    const p=ride,r=rides[p.i];p.t+=dt;const t=p.t,bd=r.board||1;
    if(r.path){
      // 滑道：绕塔楼梯走上去 -> 沿彩虹滑道滑下 -> 循环（直到主动下车）
      const CYC=8.6,CL=2.4,off=r.slideGroup.position;
      topW.copy(r.top).add(off);
      const c=t%CYC;
      if(c<CL){
        const f=clamp(c/CL,0,1),a=f*TAU*2.5,rad=1.15*(1-f)+.12;
        actor.position.set(topW.x+Math.cos(a)*rad,topW.y*f,topW.z+Math.sin(a)*rad);
        faceAngle(-Math.sin(a),Math.cos(a),dt);moving=1;
      }else{
        const f=(c-CL)/(CYC-CL);r.curve.getPointAt(f,tmpV);actor.position.copy(tmpV).add(off);
        r.curve.getTangentAt(f,tmpV);faceAngle(tmpV.x,tmpV.z,dt);pose=true;
      }
    }else{
      r.seat.getWorldPosition(tmpV);
      if(t<bd){
        // 登车：先在地面走到设施边上的登车点，再抬腿上座（不再整段腾空瞬移）
        if(p.boardPt)boardTo.copy(p.boardPt);else{topW.set(tmpV.x,0,tmpV.z);boardTo.lerpVectors(p.from,topW,.62);boardTo.y=0}
        const k0=clamp(t/(bd*.72),0,1);
        actor.position.copy(p.from).lerp(boardTo,ease(k0));
        if(k0<1){moving=1;faceAngle(boardTo.x-p.from.x,boardTo.z-p.from.z,dt)}
        else{const k1=ease(clamp((t-bd*.72)/(bd*.28),0,1));actor.position.lerpVectors(boardTo,tmpV,k1)}
      }else{
        actor.position.copy(tmpV);
        pose=r.sit!==false;
        if(pose){ // 坐姿随座位一起转/倾斜（木马、咖啡杯、海盗船、过山车…）
          r.seat.getWorldQuaternion(seatQ);actor.quaternion.slerp(seatQ,1-Math.exp(-dt*14));
        }
      }
    }
    // 乘坐时：可驾驶设施用方向键/WASD 操控，其余用方向键环视镜头
    if(p.drive){
      const kx=+(keys.has('KeyD')||keys.has('ArrowRight'))-+(keys.has('KeyA')||keys.has('ArrowLeft'));
      const kz=+(keys.has('KeyW')||keys.has('ArrowUp'))-+(keys.has('KeyS')||keys.has('ArrowDown'));
      if(viewMode==='fpp'){const cy=heading+Math.PI+fppTurn;wp.set(-Math.sin(cy)*kz+Math.cos(cy)*kx,0,-Math.cos(cy)*kz-Math.sin(cy)*kx)}
      else wp.copy(viewX).multiplyScalar(kx).addScaledVector(viewUp,kz);
      if(wp.lengthSq()>0)wp.normalize();
      if(p.drive==='bumper'){carInput.x=wp.x;carInput.z=wp.z}
      else if(p.drive==='balloon'){balloonInput.x=wp.x;balloonInput.z=wp.z;balloonInput.up=(keys.has('KeyQ')?1:0)-(keys.has('KeyE')?1:0)}
      else{planeInput.up=kz}
    }else if(viewMode==='fpp'){
      const turn=(keys.has('KeyQ')?1:0)-(keys.has('KeyE')?1:0);if(turn)fppTurn+=turn*dt*1.6;
    }else if(viewMode==='fp'){
      const ry=+(keys.has('ArrowRight')||keys.has('KeyD'))-+(keys.has('ArrowLeft')||keys.has('KeyA'));
      const rp=+(keys.has('ArrowDown')||keys.has('KeyS'))-+(keys.has('ArrowUp')||keys.has('KeyW'));
      if(ry)orbitYaw-=ry*dt*1.5;
      if(rp)orbitPitch=clamp(orbitPitch+rp*dt*.9,.06,1.15);
    }else{
      const ry=+(keys.has('ArrowRight')||keys.has('KeyD'))-+(keys.has('ArrowLeft')||keys.has('KeyA'));
      if(ry)topYaw-=ry*dt*1.0;
    }
  }else{
    const x=+(keys.has('KeyD')||keys.has('ArrowRight'))-+(keys.has('KeyA')||keys.has('ArrowLeft'));
    const z=+(keys.has('KeyW')||keys.has('ArrowUp'))-+(keys.has('KeyS')||keys.has('ArrowDown'));
    if(x||z){pending=-1;route=[];dest=null;marker.visible=false;
      if(viewMode==='fpp')wp.set(-Math.sin(fppYaw)*z+Math.cos(fppYaw)*x,0,-Math.cos(fppYaw)*z-Math.sin(fppYaw)*x);
      else wp.copy(viewX).multiplyScalar(x).addScaledVector(viewUp,z);
      wp.normalize();step(wp.x*speed*dt,wp.z*speed*dt);faceAngle(wp.x,wp.z,dt);moving=1;stuckT=0;lastPos.copy(actor.position)}
    else if(dest){while(route.length&&actor.position.distanceTo(route[0])<.18)route.shift();
      if(route.length){wp.copy(route[0]).sub(actor.position);const k=Math.min(speed*dt,wp.length());wp.normalize();step(wp.x*k,wp.z*k);faceAngle(wp.x,wp.z,dt);moving=1}
      else{
        if(pending>=0){const r=rides[pending];
          if(actor.position.distanceTo(r.gate)<4.6)start(pending);
          else{pending=-1;dest=null;marker.visible=false;speak('这条路走不过去，换个位置再点吧',2.5)}
        }else{dest=null;marker.visible=false}
      }
      // 卡住保护：1 秒没挪动就重新寻路/直接登车
      if(dest){if(actor.position.distanceToSquared(lastPos)<1e-4){stuckT+=dt}else{stuckT=0;lastPos.copy(actor.position)}
        if(stuckT>1){stuckT=0;
          if(pending>=0){const r=rides[pending];if(actor.position.distanceTo(r.gate)<4.6)start(pending);else{pending=-1;dest=null;route=[];marker.visible=false;speak('这条路走不过去，换个位置再点吧',2.5)}}
          else{dest=null;route=[];marker.visible=false}}}
    }else{stuckT=0}
    if(viewMode==='fpp'&&!ride){const turn=(keys.has('KeyQ')?1:0)-(keys.has('KeyE')?1:0);if(turn)fppYaw+=turn*dt*1.8}
    near=rides.findIndex(r=>actor.position.distanceTo(r.gate)<1.35);
  }
  if(!ride){if(moving)heading=lerpAngle(heading,Math.atan2(Math.sin(actor.rotation.y),Math.cos(actor.rotation.y)),1-Math.exp(-dt*6))}
  else{
    // 朝向跟踪移动方向（环视基准，静止时保持上一朝向，避免随设施乱转）
    dirV.set(actor.position.x-prevP.x,0,actor.position.z-prevP.z);
    if(dirV.lengthSq()>.00002)heading=lerpAngle(heading,Math.atan2(dirV.x,dirV.z),1-Math.exp(-dt*3.5));
  }
  actor.scale.setScalar(ride?.92:1.18);
  if(pose&&ride)actor.position.y-=.28;
  animateActor(moving,dt,pose);
  for(let j=particles.length-1;j>=0;j--){const p=particles[j];p.t-=dt;p.v.y-=dt*3.8;p.o.position.addScaledVector(p.v,dt);p.o.rotation.x+=dt*4;if(p.t<0){scene.remove(p.o);particles.splice(j,1)}}
  const wide=innerWidth/innerHeight>1.25;
  if(viewMode==='fpp'){
    // 真正第一人称：镜头就在主角眼睛位置，朝主角面向看出去
    const eye=ride?(actor.position.y+1.28):(actor.position.y+1.7),yaw=ride?(heading+Math.PI+fppTurn):fppYaw;
    actor.visible=false;activeCam=fpCam;
    fpCam.position.set(actor.position.x,eye,actor.position.z);
    fpCam.rotation.x=fppPitch;fpCam.rotation.y=yaw;fpCam.rotation.z=0;
    prevP.copy(actor.position);
    renderHud();return;
  }
  actor.visible=true;activeCam=camera;
  if(viewMode==='fp'){
    // 主视角：贴主角身后的可控环绕镜头（可拖动/方向键环视，滚轮拉近拉远）
    const yaw=heading+Math.PI+orbitYaw,pitch=orbitPitch,dist=7.0*orbitDist;
    camPos.set(actor.position.x+Math.sin(yaw)*Math.cos(pitch)*dist,actor.position.y+Math.sin(pitch)*dist+.55,actor.position.z+Math.cos(yaw)*Math.cos(pitch)*dist);
    wanted.set(actor.position.x,actor.position.y+1.0,actor.position.z);
    wanted.x+=Math.sin(heading)*.35;wanted.z+=Math.cos(heading)*.35;
    camera.zoom+=((3.15/orbitDist)-camera.zoom)*(1-Math.exp(-dt*3.2));camera.updateProjectionMatrix();
    focus.lerp(wanted,1-Math.exp(-dt*6));
    camera.position.lerp(camPos,1-Math.exp(-dt*6));camera.lookAt(focus);camera.updateMatrixWorld();
  }else{
    // 俯视角：45° 环绕俯视（可拖动旋转方位），乘玩时自动拉近
    wanted.set(clamp(actor.position.x*(wide ? .42 : .64),-30,30),0,clamp(actor.position.z*(wide ? .4 : .58),-20,20));
    if(ride){wanted.copy(actor.position);wanted.y=clamp(actor.position.y*.55,0,3.2)}
    camera.zoom+=((ride?2.2:(wide?.56:.76))-camera.zoom)*(1-Math.exp(-dt*3.2));camera.updateProjectionMatrix();
    focus.lerp(wanted,1-Math.exp(-dt*4));
    const R=41.7;camOff.set(Math.sin(topYaw)*Math.cos(topPitch)*R,Math.sin(topPitch)*R,Math.cos(topYaw)*Math.cos(topPitch)*R);
    camera.position.lerp(tmpV.copy(focus).add(camOff),1-Math.exp(-dt*4));camera.lookAt(focus);camera.updateMatrixWorld();
  }
  prevP.copy(actor.position);
  renderHud();
}
function renderHud(){
  for(const r of rides){uv.copy(r.gate).add(v(0,.7,0)).project(activeCam);
    const x=(uv.x+1)*innerWidth*.5,y=(1-uv.y)*innerHeight*.5;
    r.pin.hidden=uv.z>1||x<52||x>innerWidth-52||y<92||y>innerHeight-150||!!ride||Math.hypot(actor.position.x-r.cx,actor.position.z-r.cz)>r.rr+17;
    r.pin.style.left=x+'px';r.pin.style.top=y+'px';r.btn.disabled=!!ride}
  action.hidden=!ride&&near<0;
  airPad.hidden=!(ride&&ride.drive==='balloon');
  const act=ride?'提前下车':near>=0?'上车 · E':'';
  if(action.textContent!==act)action.textContent=act;
  const txt=ride?(rides[ride.i].hint||'尽情玩耍！')+(ride.drive?' · 拖动屏幕转视角':viewMode==='fpp'?' · 拖动环视':viewMode==='fp'?' · 拖动/方向键环视':' · 可拖动旋转园景')
    :msgTimer>0?msg:near>=0?`${rides[near].name} · 按 E 或点按钮上车`:(viewMode==='fpp'?'拖动屏幕环视 · WASD 走动':'选一个游乐项目，或点地面走走');
  if(hint.textContent!==txt)hint.textContent=txt;
  renderer.render(scene,activeCam);ready=true;
}
let stuckT=0;
requestAnimationFrame(frame);
score();
window.__park={get ride(){return ride},THREE:T,music:mus,startMusic,stopMusic,toggleMusic,get pending(){return pending},get viewMode(){return viewMode},get orbit(){return{yaw:orbitYaw,pitch:orbitPitch,dist:orbitDist}},get top(){return{yaw:topYaw,pitch:topPitch}},actor,rides,get camera(){return activeCam},get fpp(){return{yaw:fppYaw,pitch:fppPitch,turn:fppTurn}},start,stop,guide};
}
</script>
</body>
</html>
