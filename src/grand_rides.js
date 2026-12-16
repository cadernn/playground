// ===== UNIFIED RIDE SYSTEM: 24 animated, ridable attractions =====
const rides=[],obstacles=[],carInput={x:0,z:0},balloonInput={x:0,z:0,up:0},planeInput={up:0};
const wrap=t=>((t%1)+1)%1;
function inward(cx,cz,d){const L=Math.hypot(cx,cz)||1;return v(cx-cx/L*d,0,cz-cz/L*d)}
// ---- 精致化建模工具（带几何缓存 / 程序纹理材质）----
const MAT_GOLD=mat('#ffd66b',.24,.82),MAT_BRASS=mat('#c9973f',.26,.86),MAT_IRON=mat('#4a4458',.42,.55),
  MAT_WOOD=new T.MeshStandardMaterial({map:texWood('#a9714c','#7a4c30'),roughness:.72}),
  MAT_WOOD2=new T.MeshStandardMaterial({map:texWood('#8a5a3c','#5e3b26'),roughness:.68}),
  MAT_STONE=new T.MeshStandardMaterial({map:texStone(),roughness:.85}),
  MAT_WHITE=mat('#fff6e0',.3),MAT_GLASS=mat('#dff4ff',.06,.25);
const GEO_CACHE=new Map();
function cgeo(key,mk){let g=GEO_CACHE.get(key);if(!g){g=mk();GEO_CACHE.set(key,g)}return g}
function torusRing(p,c,x,y,z,R,r,axis='y',sh=true){const o=mesh(p,cgeo('tr'+R+','+r,()=>new T.TorusGeometry(R,r,9,44)),c,x,y,z,1,1,1,sh);if(axis==='y')o.rotation.x=Math.PI/2;else if(axis==='x')o.rotation.y=Math.PI/2;return o}
function rbox(p,c,x,y,z,w,h,d,r=.12,sh=true){
  r=Math.min(r,w/2,d/2);
  const g=cgeo('rb'+w.toFixed(2)+','+h.toFixed(2)+','+d.toFixed(2)+','+r.toFixed(2),()=>{
    const s=new T.Shape(),hw=w/2,hd=d/2;
    s.moveTo(-hw+r,-hd);s.lineTo(hw-r,-hd);s.quadraticCurveTo(hw,-hd,hw,-hd+r);s.lineTo(hw,hd-r);s.quadraticCurveTo(hw,hd,hw-r,hd);
    s.lineTo(-hw+r,hd);s.quadraticCurveTo(-hw,hd,-hw,hd-r);s.lineTo(-hw,-hd+r);s.quadraticCurveTo(-hw,-hd,-hw+r,-hd);
    const gg=new T.ExtrudeGeometry(s,{depth:h,bevelEnabled:true,bevelSize:Math.min(r*.32,.045),bevelThickness:Math.min(r*.32,.045),bevelSegments:2,curveSegments:5});
    gg.translate(0,0,-h/2);gg.rotateX(-Math.PI/2);gg.computeVertexNormals();return gg});
  return mesh(p,g,c,x,y,z,1,1,1,sh);
}
function tube(p,c,pts,rad=.08,segs=48,closed=false,sh=true){const cv=new T.CatmullRomCurve3(pts,closed);return mesh(p,new T.TubeGeometry(cv,segs,rad,10,closed),c,0,0,0,1,1,1,sh)}
function capsule(p,c,x,y,z,r,len,sh=true){return mesh(p,cgeo('cap'+r+','+len,()=>new T.CapsuleGeometry(r,len,5,14)),c,x,y,z,1,1,1,sh)}
function stripeTex(cols,n=12){const c=document.createElement('canvas');c.width=512;c.height=128;const g=c.getContext('2d');for(let i=0;i<n;i++){g.fillStyle=cols[i%cols.length];g.fillRect(i*512/n,0,512/n+1,128)}
  const sh=g.createLinearGradient(0,0,0,128);sh.addColorStop(0,'rgba(255,255,255,.3)');sh.addColorStop(.55,'rgba(255,255,255,0)');sh.addColorStop(1,'rgba(0,0,0,.22)');g.fillStyle=sh;g.fillRect(0,0,512,128);
  const t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;return t}
const stripeMatCache=new Map();
function stripeMat(cols,n=12){const k=cols.join('|')+'|'+n;let m=stripeMatCache.get(k);if(!m){m=new T.MeshStandardMaterial({map:stripeTex(cols,n),roughness:.5,side:T.DoubleSide});stripeMatCache.set(k,m)}return m}
// ---- 设施名牌贴图 + 5 种主题门头 ----
const SIGN_CACHE=new Map();
function signTex(icon,short,col){
  const k=icon+'|'+short+'|'+col;let t=SIGN_CACHE.get(k);if(t)return t;
  t=canvasTex(320,100,(g,w,h)=>{
    g.clearRect(0,0,w,h);
    const rr=(x,y,ww,hh,r)=>{g.beginPath();g.moveTo(x+r,y);g.arcTo(x+ww,y,x+ww,y+hh,r);g.arcTo(x+ww,y+hh,x,y+hh,r);g.arcTo(x,y+hh,x,y,r);g.arcTo(x,y,x+ww,y,r);g.closePath()};
    rr(4,4,w-8,h-8,26);g.fillStyle='rgba(255,248,232,.97)';g.fill();g.lineWidth=7;g.strokeStyle=col;g.stroke();
    g.beginPath();g.arc(52,h/2,33,0,6.3);g.fillStyle=col;g.fill();
    g.fillStyle='#fffaf0';g.font='900 36px "PingFang SC",system-ui,sans-serif';g.textAlign='center';g.textBaseline='middle';g.fillText(icon,52,h/2+2);
    g.fillStyle='#3a2a52';g.font='900 40px "PingFang SC",system-ui,sans-serif';g.textAlign='left';g.fillText(short,96,h/2+2);
  },1);
  t.wrapS=t.wrapT=T.ClampToEdgeWrapping;SIGN_CACHE.set(k,t);return t;
}
function gateTheme(cfg,idx){
  const nm=cfg.short+cfg.name;
  if(/太空|星际|飞碟|火箭|太空梭|太空舱|卫星|滑索|缆车|过山车/.test(nm))return 'space';
  if(/海|水|船|漂流|激流|滚筒|冲浪|天鹅|鸭/.test(nm))return 'ocean';
  if(/森林|木|树|蛙|龙|蜜蜂|蝴蝶|鸟|蘑菇|小丑/.test(nm))return idx%2?'forest':'circus';
  return idx%3===0?'candy':idx%3===1?'circus':'candy';
}
function buildGate(gv,cfg,theme,col,sx,sz){
  const base=group(gv);
  rbox(base,'#efe4cf',0,.05,0,2.05,.1,.66,.06,false);
  rbox(base,'#d8c7ac',0,.13,0,1.86,.06,.5,.05,false);
  for(const s of [-1,1]){
    if(theme==='space'){cyl(base,'#3b3a6e',s*.84,.98,0,.082,1.72);torusRing(base,MAT_BRASS,s*.84,.5,0,.1,.03,'y',false);torusRing(base,cyanG,s*.84,1.5,0,.095,.028,'y',false);sph(base,cyanG,s*.84,1.88,0,.085,false);halo(base,s*.84,1.88,0,1.1)}
    else if(theme==='ocean'){cyl(base,'#fff6e0',s*.84,.98,0,.082,1.72);torusRing(base,'#4db8ee',s*.84,.5,0,.105,.04,'y',false);torusRing(base,'#4db8ee',s*.84,1.5,0,.1,.035,'y',false);sph(base,'#bfe9ff',s*.84,1.88,0,.08,false);halo(base,s*.84,1.88,0,1.0)}
    else if(theme==='forest'){cyl(base,MAT_WOOD,s*.84,.98,0,.09,1.72);torusRing(base,MAT_GOLD,s*.84,.45,0,.11,.035,'y',false);torusRing(base,MAT_GOLD,s*.84,1.56,0,.1,.03,'y',false);sph(base,'#6cc05e',s*.84,1.9,0,.14,.12,.14,false);
      const mm=group(base,s*.84,.2,.3);cyl(mm,'#fff2dc',0,.06,0,.05,.12,false);mesh(mm,new T.SphereGeometry(.1,14,10,0,TAU,0,Math.PI/2),'#ff7a7a',0,.12,0,1,.8,1)}
    else if(theme==='circus'){cyl(base,stripeMat(['#ff7a7a','#fff6e0'],3),s*.84,.98,0,.085,1.72);torusRing(base,MAT_GOLD,s*.84,.5,0,.1,.03,'y',false);sph(base,bulb,s*.84,1.88,0,.085,false);halo(base,s*.84,1.88,0,1.0)}
    else{cyl(base,stripeMat(['#ffb3d1','#fff6e0'],3),s*.84,.98,0,.085,1.72);torusRing(base,MAT_GOLD,s*.84,.5,0,.1,.03,'y',false);sph(base,'#fff0f6',s*.84,1.9,0,.1,.09,.1,false);sph(base,bulb,s*.84,2.0,0,.055,false);halo(base,s*.84,2.0,0,.9)}
  }
  if(theme==='space'){rbox(base,'#2d2b54',0,1.14,0,1.84,.15,.17,.06);box(base,gold,0,1.14,.1,1.1,.04,.02,false)}
  else if(theme==='ocean'){rbox(base,'#4db8ee',0,1.14,0,1.84,.15,.17,.07);for(let i=0;i<4;i++)torusRing(base,'#fff6e0',-.54+i*.36,1.26,0,.1,.024,'z',false)}
  else if(theme==='forest'){rbox(base,MAT_WOOD,0,1.14,0,1.86,.17,.19,.07);for(const [x,sc] of [[-.56,.8],[0,1.05],[.56,.85]]){sph(base,'#63b95a',x,1.31,.02,.24*sc,.14*sc,.2*sc);sph(base,'#7fd06c',x+.12,1.35,.06,.14*sc,.1*sc,.12*sc,false)}}
  else if(theme==='circus'){rbox(base,stripeMat(['#ff7a7a','#ffd166'],10),0,1.14,0,1.86,.16,.18,.06);rbox(base,'#fff6e0',0,1.235,0,.9,.05,.04,.02,false)}
  else{rbox(base,stripeMat(['#ffd6e8','#fff6e0'],10),0,1.14,0,1.86,.16,.18,.07);mesh(base,new T.ConeGeometry(.17,.28,14),'#ffb3d1',0,1.37,0);sph(base,bulb,0,1.55,0,.06,false)}
  for(let i=0;i<7;i++)sph(base,i%2?bulb:glow(col,1.7),-.72+i*.24,1.04,.1,.048,false);
  rbox(base,'#8a6a4b',0,1.56,-.01,1.58,.5,.06,.05,false);
  const sg=new T.Mesh(new T.PlaneGeometry(1.52,.46),new T.MeshBasicMaterial({map:signTex(cfg.icon,cfg.short,col),transparent:true,side:T.DoubleSide}));
  sg.position.set(0,1.56,.045);base.add(sg);
  const pole=group(base,0,1.8,0);cyl(pole,MAT_BRASS,0,.24,0,.022,.5,false);const fg=group(pole,0,.42,0);
  const fl=mesh(fg,new T.ConeGeometry(.11,.34,3),col,.17,0,0,1,1,.22,false);fl.rotation.z=-Math.PI/2;
  sway(fg,'z',.2,2.6,Math.random()*6.28);
  aoBlob(gv.position.x,gv.position.z,1.45,'strong',1.3,.7);
}
// ---- 精修载具母版：摩天轮吊舱 / 碰碰车 / 卡丁车 / 碰碰船 / 小火车车厢 ----
function buildGondola(cab,col,i){
  cab.userData.ph=i*1.37;
  rbox(cab,'#5b4a64',0,-.62,0,1.1,.08,.98,.3);
  rbox(cab,col,0,-.52,0,1.04,.18,.94,.12);
  rbox(cab,'#fff6e0',0,-.42,0,1.0,.05,.9,.06,false);
  for(const x of [-.44,.44])for(const z of [-.38,.38])cyl(cab,MAT_BRASS,x,-.06,z,.035,.82,false);
  for(const x of [-.44,.44])cyl(cab,'#fff6e0',x,-.28,0,.026,.6,false);
  for(const z of [-.38,.38])rbox(cab,MAT_GLASS,0,-.03,z,.76,.6,.035,.02,false);
  for(const x of [-.41,.41])rbox(cab,MAT_GLASS,x,-.03,0,.035,.6,.68,.02,false);
  for(const z of [-.38,.38])rbox(cab,MAT_BRASS,0,.29,z,.9,.06,.06,.03,false);
  rbox(cab,col,0,.41,0,1.16,.12,1.04,.3);
  rbox(cab,'#fff6e0',0,.49,0,1.0,.06,.88,.2,false);
  sph(cab,col,0,.55,0,.17,.14,.17);sph(cab,bulb,0,.66,0,.07,false);
  for(const k of [-.36,.36])beam(cab,MAT_BRASS,v(k,-.02,0),v(k*.5,.45,0),.03);
  for(const s of [-1,1]){cyl(cab,MAT_BRASS,s*.5,.1,0,.028,.9,false);sph(cab,bulb,s*.5,.56,0,.05,false);halo(cab,s*.5,.56,0,.8)}
  rbox(cab,'#ff8a5c',0,-.545,0,.84,.06,.72,.05,false);
  rbox(cab,'#ff8a5c',0,-.3,-.4,.84,.34,.08,.05,false);
}
function buildBumperCar(c,col,i){
  torusRing(c,'#242833',0,.33,0,.84,.155,'y');
  torusRing(c,'#f4f4f4',0,.33,0,.99,.03,'y',false);
  rbox(c,col,0,.43,0,1.0,.34,1.1,.24);
  rbox(c,'#fff6e0',0,.6,-.05,.62,.08,.66,.2,false);
  rbox(c,col,0,.58,.28,.66,.16,.5,.14);
  rbox(c,'#2c3140',0,.34,0,.96,.16,.12,.08);
  rbox(c,col,0,.74,-.42,.72,.26,.18,.08);
  rbox(c,'#2b3142',0,.66,-.12,.56,.1,.52,.08,false);
  rbox(c,'#2b3142',0,.8,-.3,.56,.28,.09,.06,false);
  beam(c,MAT_IRON,v(0,.66,.26),v(0,.94,.14),.035);
  torusRing(c,MAT_IRON,0,.965,.13,.155,.035,'z',false);sph(c,MAT_GOLD,0,.965,.13,.045,false);
  cyl(c,MAT_IRON,0,.42,.54,.028,.5,false).rotation.x=.9;
  for(const s of [-1,1]){sph(c,glow('#bfe9ff',1.8),s*.3,.6,.56,.06,false);sph(c,glow('#ff6a6a',1.5),s*.34,.66,-.5,.05,false);rbox(c,MAT_GOLD,s*.5,.5,-.05,.03,.2,.7,.015,false)}
  mesh(c,new T.CircleGeometry(.13,20),'#fff6e0',0,.47,.565,1,1,1,false);
  mesh(c,new T.RingGeometry(.11,.145,20),glow(col,1.2),0,.47,.57,1,1,1,false);
  sph(c,i%2?cyanG:bulb,0,.72,.62,.05,false);
}
function buildKart(c,col,i){
  rbox(c,'#2f3542',0,.16,0,.68,.08,1.1,.06,false);
  rbox(c,col,0,.27,0,.6,.2,1.0,.14);
  mesh(c,new T.ConeGeometry(.2,.36,16),col,0,.26,.6,1,1,1).rotation.x=Math.PI/2;
  rbox(c,col,0,.34,.3,.5,.12,.36,.1);
  rbox(c,'#fff6e0',0,.405,.3,.16,.02,.2,.012,false);
  rbox(c,'#2f3542',0,.42,-.26,.42,.3,.09,.06);
  rbox(c,'#ff7a7a',0,.5,-.3,.38,.2,.06,.03,false);
  rbox(c,col,0,.57,-.46,.54,.06,.15,.04,false);
  for(const s of [-1,1])rbox(c,MAT_IRON,s*.25,.57,-.46,.04,.14,.12,.02,false);
  const wh=cgeo('kwh',()=>new T.CylinderGeometry(.16,.16,.11,18)),hb=cgeo('khb',()=>new T.CylinderGeometry(.075,.075,.12,12));
  for(const x of [-.31,.31])for(const z of [-.36,.34]){mesh(c,wh,'#22252e',x,.15,z).rotation.z=Math.PI/2;mesh(c,hb,MAT_GOLD,x,.15,z).rotation.z=Math.PI/2}
  cyl(c,MAT_IRON,0,.44,.18,.032,.36,false).rotation.x=.88;
  torusRing(c,MAT_IRON,0,.61,.14,.12,.03,'z',false);sph(c,MAT_GOLD,0,.61,.14,.035,false);
  for(const s of [-1,1]){sph(c,bulb,s*.18,.31,.52,.05,false);cyl(c,MAT_IRON,s*.18,.32,-.54,.03,.26,false).rotation.x=-.5;sph(c,MAT_IRON,s*.18,.4,-.64,.04,false)}
}
function buildBumperBoat(b,col,i){
  torusRing(b,'#f4f4f4',0,.17,0,.64,.135,'y');
  torusRing(b,col,0,.19,0,.78,.03,'y',false);
  rbox(b,col,0,.26,0,.78,.3,.9,.22);
  rbox(b,'#fff6e0',0,.415,0,.52,.06,.62,.12,false);
  rbox(b,'#2b3142',0,.36,-.16,.46,.1,.42,.06,false);
  rbox(b,'#2b3142',0,.5,-.34,.46,.26,.08,.04,false);
  rbox(b,col,0,.58,-.36,.56,.24,.1,.05);
  beam(b,MAT_IRON,v(0,.42,.24),v(0,.68,.2),.03);
  torusRing(b,MAT_IRON,0,.7,.19,.13,.03,'z',false);
  rbox(b,MAT_GLASS,0,.6,.42,.5,.26,.03,.02,false).rotation.x=-.25;
  for(const s of [-1,1]){rbox(b,MAT_BRASS,s*.27,.6,.4,.03,.28,.03,.01,false).rotation.x=-.25;sph(b,bulb,s*.36,.46,.46,.055,false)}
  cyl(b,MAT_IRON,0,.35,-.55,.03,.26,false).rotation.x=-.55;
  sph(b,glow(col,1.4),0,.78,-.46,.05,false);
  const fl=group(b,0,.72,-.42);cyl(fl,MAT_BRASS,0,.12,0,.018,.28,false);const fg=mesh(fl,new T.ConeGeometry(.09,.24,3),col,.1,.22,0,1,1,.25,false);fg.rotation.z=-Math.PI/2;sway(fl,'z',.16,3.1,i*1.4);
}
function buildTrainCoach(c){
  rbox(c,'#ffd166',0,.24,0,.86,.24,1.5,.16);
  rbox(c,'#e0a93f',0,.1,0,.9,.12,.62,.08,false);
  rbox(c,'#b5455a',0,.1,0,.94,.08,.7,.06,false);
  for(const s of [-1,1]){rbox(c,'#fff6e0',s*.41,.44,0,.07,.36,1.32,.04);for(const z of [-.36,0,.36])rbox(c,MAT_GLASS,s*.455,.46,z,.03,.2,.24,.02,false)}
  for(const z of [-.68,.68]){rbox(c,'#fff6e0',0,.44,z,.82,.36,.07,.04);rbox(c,MAT_GLASS,0,.46,z*1.0,.56,.2,.025,.02,false)}
  rbox(c,'#b5455a',0,.68,0,.98,.1,1.66,.12);
  rbox(c,'#8f3247',0,.735,0,.7,.04,1.3,.1,false);
  for(const z of [-.32,.32])rbox(c,'#35c9b5',0,.36,z,.64,.13,.26,.06,false);
  for(const z of [-.56,.56])rbox(c,'#35c9b5',0,.44,z,.64,.2,.06,.04,false);
  for(const z of [-.72,.72])sph(c,bulb,0,.5,z,.065,false);
  for(const s of [-1,1])sph(c,glow('#ffd166',1.5),s*.28,.77,0,.055,false);
  rbox(c,MAT_BRASS,0,.34,0,.9,.035,1.54,.02,false);
}
function bulbs(p,list,y,col,size=.07){for(const [x,z] of list)sph(p,col,x,y,z,size,false)}
function regRide(cfg){
  const p=cfg.gate,col=cfg.col;
  const gv=group(scene,p.x,0,p.z);cfg.gateGrp=gv;
  { // 主题门头 + 名牌（糖果/太空/森林/海洋/马戏）
    const L=Math.hypot(p.x,p.z)||1,tx=-p.z/L,tz=p.x/L;
    gv.rotation.y=Math.atan2(-tz,tx);
    buildGate(gv,cfg,gateTheme(cfg,rides.length),col);
  }
  if(cfg.rr){cfg.ob={x:cfg.cx,z:cfg.cz,r:cfg.rr};obstacles.push(cfg.ob)}
  for(const where of ['pins','rides']){const b=document.createElement('button');b.style.setProperty('--accent',col);
    if(where==='pins'){b.className='pin';b.innerHTML=`<span>${cfg.icon}</span> ${cfg.name}`;cfg.pin=b}
    else{cfg.btn=b;b.title=cfg.name;b.innerHTML=`<span class="ico">${cfg.icon}</span><span class="nm">${cfg.short}</span><span class="meta"></span>`}
    b.onclick=()=>guide(rides.indexOf(cfg));$('#'+where).append(b)}
  if(cfg.cx!==undefined&&cfg.rr)aoBlob(cfg.cx,cfg.cz,Math.max(2.2,cfg.rr*1.16),'strong');
  POOLS.push({x:p.x,z:p.z,r:2.4,col,i:1.0});if(cfg.cx!==undefined&&cfg.rr)POOLS.push({x:cfg.cx,z:cfg.cz,r:Math.max(2.6,cfg.rr*.8),col,i:.5});
  rides.push(cfg);return cfg;
}
function seatAt(parent,x,y,z){return group(parent,x,y,z)}

// 1) FERRIS WHEEL — 精细摩天轮：石基座、A 字支架、双轮圈、敞篷吊舱
{
  const cx=9.0,cz=1.0,w=group(scene,cx,0,cz),R=5.2,hub=7.0,rotor=group(w,0,hub,0),cabins=[];
  rbox(w,'#d9c9ad',0,.28,0,8.6,.56,4.4,.28);
  rbox(w,'#c2ad8e',0,.68,0,6.4,.26,3.4,.2);
  for(const s of [-1,1]){rbox(w,'#e8dcc4',s*2.9,.36,0,1.2,.14,.9,.1,false)}
  for(const z of [-.95,.95]){for(const x of [-2.9,2.9])beam(w,'#c14f4b',v(x,.6,z),v(0,hub,z),.15);
    beam(w,'#9b3f3d',v(-1.45,3.85,z),v(1.45,3.85,z),.07);beam(w,'#9b3f3d',v(-2.15,2.2,z),v(2.15,2.2,z),.07);
    beam(w,'#9b3f3d',v(-2.6,1.35,z),v(-1.4,1.35,z),.05);beam(w,'#9b3f3d',v(1.4,1.35,z),v(2.6,1.35,z),.05)}
  cyl(w,MAT_BRASS,0,hub,0,.55,2.5,false).rotation.x=Math.PI/2;
  for(const z of [-1.26,1.26])torusRing(w,'#ffd66b',0,hub,z,.6,.1,'z',false);
  halo(w,0,hub,1.2,2.6);
  for(const z of [-.62,.62]){mesh(rotor,ringG,MAT_GOLD,0,0,z,R,R,R);mesh(rotor,ringG,'#ff7a6b',0,0,z,R-.3,R-.3,1,false);mesh(rotor,ringG,'#fff6e0',0,0,z,R-.62,R-.62,1,false)}
  for(let i=0;i<10;i++){const a=i*TAU/10,x=R*Math.sin(a),y=-R*Math.cos(a);
    beam(rotor,'#d8c08a',v(R*.24*Math.sin(a),-R*.24*Math.cos(a),0),v(x,y,0),.05);
    sph(rotor,i%2?cyanG:pinkG,x,y,.78,.1,false);sph(rotor,i%2?cyanG:pinkG,x,y,-.78,.1,false);
    const cab=group(rotor,x,y,0);
    buildGondola(cab,['#ff8a8a','#49c9b8','#ffd166','#b492f5'][i%4],i);
    cabins.push([cab,seatAt(cab,0,-.5,.02)])}
  for(let i=0;i<48;i++){const a=i*TAU/48;sph(rotor,i%3===0?cyanG:i%3===1?bulb:pinkG,Math.sin(a)*R,Math.cos(a)*R,.82,.068,false)}
  regRide({root:w,name:'星环摩天轮',short:'摩天轮',icon:'◈',col:'#ffd185',cx,cz,rr:6.0,gate:inward(cx,cz,7.6),exit:inward(cx,cz,7.0),duration:10,board:1.1,seat:cabins[0][1],sit:true,yoff:-.05,hint:'摩天轮升到星空下！',
    tick(e,dt){rotor.rotation.z+=dt*.16;for(const [c] of cabins)c.rotation.z=-rotor.rotation.z+Math.sin(e*1.1+c.userData.ph)*.055}});
}

// 2) RAINBOW SPIRAL SLIDE — 巨型彩虹螺旋滑道：9.5m 城堡滑梯塔 + 3 圈大螺旋彩虹道(约 106m) + 彩虹拱门/隧道 + 海洋球池
{
  const cx=35.0,cz=-6.0,s=group(scene,cx,0,cz),RR=9.1;
  const lanes=['#ff5e78','#ff9d4c','#ffe666','#63e6a8','#66c8ff','#b48cff'];
  // ---- 滑道曲线：塔顶出发 -> 3.15 圈外扩大螺旋（下半段波浪起伏）-> 末端缓冲弯 ----
  const TOPY=9.55,TURNS=3.15,R0=3.0,R1=7.35,CLIMB_A0=-Math.PI*.5;
  const yOf=u=>{
    const keys=[[0,TOPY],[.13,8.6],[.32,6.35],[.5,4.85],[.68,3.6],[.84,2.3],[.94,1.58],[1,1.42]];
    let y=1.42;for(let i=0;i<keys.length-1;i++){const u0=keys[i][0],y0=keys[i][1],u1=keys[i+1][0],y1=keys[i+1][1];if(u<=u1){const k=Math.max(0,Math.min(1,(u-u0)/(u1-u0)));y=y0+(y1-y0)*(k*k*(3-2*k));break}}
    const w=Math.max(0,Math.min(1,(u-.48)/.1))*Math.max(0,Math.min(1,(.93-u)/.07));
    return y+Math.sin((u-.48)*TAU*3.6)*.2*w;
  };
  const pts=[];
  for(let i=0;i<=150;i++){const u=i/150,ang=Math.PI*.5+u*TAU*TURNS,rad=R0+(R1-R0)*Math.pow(u,.95);pts.push(v(Math.cos(ang)*rad,yOf(u),Math.sin(ang)*rad))}
  for(let i=1;i<=10;i++){const k=i/10,ang=Math.PI*.5+TAU*TURNS+k*.42,rad=R1+.12*Math.sin(k*Math.PI);pts.push(v(Math.cos(ang)*rad,1.42-(1.42-.4)*k*k,Math.sin(ang)*rad))}
  const curve=new T.CatmullRomCurve3(pts),top=curve.getPointAt(0);
  const HW=.69,LANES=6;
  function rail(u,d,h=0){const p=curve.getPointAt(u),k=curve.getTangentAt(u),l=Math.hypot(k.x,k.z)||1;return p.add(v(k.z/l,0,-k.x/l).multiplyScalar(d)).add(v(0,h,0))}
  function basisAt(u){const p=curve.getPointAt(u),k=curve.getTangentAt(u),l=Math.hypot(k.x,k.z)||1;return {p,t:v(k.x/l,0,k.z/l),n:v(k.z/l,0,-k.x/l)}}
  // ---- 6 道彩虹滑面 ----
  for(let j=0;j<LANES;j++){
    const ps=[],ids=[],NS=180,d0=-HW+j*(2*HW/LANES),d1=-HW+(j+1)*(2*HW/LANES);
    for(let i=0;i<=NS;i++){const u=i/NS;ps.push(...rail(u,d0).toArray(),...rail(u,d1).toArray());if(i<NS){const b=i*2;ids.push(b,b+1,b+2,b+1,b+3,b+2)}}
    const geo=new T.BufferGeometry();geo.setAttribute('position',new T.Float32BufferAttribute(ps,3));geo.setIndex(ids);geo.computeVertexNormals();
    const lm=new T.MeshStandardMaterial({color:lanes[j],emissive:lanes[j],emissiveIntensity:.42,roughness:.2,side:T.DoubleSide});lm.userData.envI=.8;
    mesh(s,geo,lm,0,0,0);
  }
  // 两侧发光护栏
  for(const d of [-HW-.06,HW+.06]){const pp=Array.from({length:90},(_,i)=>rail(i/89,d,.15));mesh(s,new T.TubeGeometry(new T.CatmullRomCurve3(pp),260,.09,8,false),glow(d<0?'#ffe6f2':'#e6fbff',.8))}
  // ---- 支撑柱 + 柱脚 + 金环 + 斜撑 ----
  for(let i=1;i<=13;i++){const u=i/14.5,pt=curve.getPointAt(u);if(pt.y<.75)continue;const h=pt.y-.22,col=i%2?MAT_WOOD:'#fff6e0';
    rbox(s,'#e8dcc4',pt.x,.08,pt.z,.42,.14,.42,.06,false);
    cyl(s,col,pt.x,.14+h/2,pt.z,.085,h);
    torusRing(s,MAT_GOLD,pt.x,.14+h*.62,pt.z,.105,.028,'y',false);
    torusRing(s,'#ffd66b',pt.x,.24+h,pt.z,.1,.03,'y',false);
    if(h>3){const ang=Math.atan2(pt.z,pt.x);beam(s,'#6d4b36',v(pt.x+Math.cos(ang)*.55,.14,pt.z+Math.sin(ang)*.55),v(pt.x,Math.min(h,1.9),pt.z),.045)}
  }
  // ---- 彩虹拱门 + 彩虹隧道 ----
  const UP=v(0,1,0),bm=new T.Matrix4();
  for(const [u,c] of [[.06,'#ff8fb3'],[.2,'#ffc46b'],[.34,'#ffe666'],[.5,'#7fe8b0'],[.64,'#7fd0ff'],[.8,'#c39bff'],[.93,'#ff9ad5']]){
    const {p,t,n}=basisAt(u);bm.makeBasis(n,UP,t);const g=group(s,p.x,p.y,p.z);g.quaternion.setFromRotationMatrix(bm);
    const m=new T.Mesh(new T.TorusGeometry(1.05,.085,10,26,Math.PI),mat(c,.35,.35));m.castShadow=true;g.add(m);
    sph(g,glow(c,1.6),0,1.14,0,.09,false);halo(g,0,1.14,0,1.1);
    for(const sd of [-1,1])rbox(g,MAT_GOLD,sd*1.02,.04,0,.08,.26,.08,.03,false);
  }
  for(const u of [.27,.58,.86]){
    const {p,t,n}=basisAt(u);bm.makeBasis(n,UP,t);const g=group(s,p.x,p.y+.02,p.z);g.quaternion.setFromRotationMatrix(bm);
    const barrel=new T.Mesh(new T.CylinderGeometry(1.02,1.02,1.5,20,1,true),stripeMat(lanes,12));barrel.material.side=T.DoubleSide;barrel.rotation.x=Math.PI/2;barrel.castShadow=true;g.add(barrel);
    for(const zz of [-.75,.75])torusRing(g,MAT_GOLD,0,0,zz,1.03,.07,'z',false);
  }
  // ---- 终点海洋球池 ----
  {const ep=curve.getPointAt(1),ex=ep.x,ez=ep.z;
   cyl(s,MAT_STONE,ex,.1,ez,2.35,.2,false);cyl(s,'#dff4ff',ex,.235,ez,2.1,.07,false);
   torusRing(s,'#fff6e0',ex,.26,ez,2.1,.16,'y',false);
   for(let i=0;i<26;i++){const a=i*2.399,rr=Math.sqrt(i/26)*1.75;sph(s,lanes[i%LANES],ex+Math.cos(a)*rr,.38+(i%3)*.05,ez+Math.sin(a)*rr,.17,false)}
   for(const [dx,dz] of [[-1.6,-1.1],[1.7,.6]]){cyl(s,MAT_BRASS,ex+dx,.6,ez+dz,.04,1.2,false);sph(s,glow('#ffd166',1.7),ex+dx,1.24,ez+dz,.09,false);halo(s,ex+dx,1.24,ez+dz,1.1)}
  }
  // ---- 滑梯塔：石台广场 + 木构塔身 + 发光窗 + 顶层平台 + 彩虹尖顶 + 旋转金星 + 螺旋楼梯 ----
  cyl(s,MAT_STONE,0,.09,0,4.7,.18,36,false);cyl(s,'#eadbc0',0,.22,0,3.5,.12,32,false);
  for(let i=0;i<12;i++){const a=i*TAU/12+.26;sph(s,['#ff7a7a','#ffd166','#ff9ad5','#fff6e0'][i%4],Math.cos(a)*4.25,.28,Math.sin(a)*4.25,.2,.14,.2,false);sph(s,'#5fae62',Math.cos(a)*4.25,.24,Math.sin(a)*4.25,.28,.1,.24,false)}
  const W=1.25,H=9.25;
  for(const sx of [-1,1])for(const sz of [-1,1])rbox(s,MAT_WOOD2,sx*W,H/2+.25,sz*W,.22,H,.22,.04);
  for(const y of [1.7,3.5,5.3,7.1,8.8]){
    for(const [a,b,c,d] of [[-W,-W,W,-W],[-W,W,W,W],[-W,-W,-W,W],[W,-W,W,W]]){
      beam(s,'#6d4b36',v(a,y,b),v(c,y,d),.055);
      beam(s,'#5c3f2d',v(a,y-1.8,b),v(c,y,d),.035);beam(s,'#5c3f2d',v(c,y-1.8,d),v(a,y,b),.035);
    }
  }
  for(const y of [2.6,4.4,6.2,7.9])for(let k=0;k<4;k++){
    const a=k*Math.PI/2,wg=group(s,Math.sin(a)*(W+.03),y,Math.cos(a)*(W+.03));wg.rotation.y=a;
    torusRing(wg,MAT_GOLD,0,0,0,.3,.055,'z',false);
    mesh(wg,new T.CircleGeometry(.27,20),glow('#ffe1a0',.9),0,0,.005,1,1,1,false);
  }
  const DY=9.42;
  rbox(s,MAT_WOOD2,0,DY,0,3.5,.16,3.5,.08);
  rbox(s,'#fff6e0',0,DY+.02,2.45,1.9,.1,1.5,.06,false);
  for(const [a,b,c,d] of [[-1.7,-1.7,1.7,-1.7],[-1.7,1.7,-.85,1.7],[.85,1.7,1.7,1.7],[-1.7,-1.7,-1.7,1.7],[1.7,-1.7,1.7,1.7]]){
    beam(s,MAT_BRASS,v(a,DY+.5,b),v(c,DY+.5,d),.035);
    const n=Math.max(2,Math.round(Math.hypot(c-a,d-b)/.5));for(let i=0;i<=n;i++){const k=i/n;cyl(s,MAT_BRASS,a+(c-a)*k,DY+.27,b+(d-b)*k,.03,.5,false)}
  }
  for(const sd of [-1,1]){beam(s,MAT_BRASS,v(sd*1.05,DY+.5,1.85),v(sd*1.05,DY+.5,3.15),.035);for(const zz of [1.9,2.5,3.1])cyl(s,MAT_BRASS,sd*1.05,DY+.27,zz,.03,.5,false)}
  for(let i=0;i<12;i++){const a=i*TAU/12;sph(s,i%2?bulb:glow(lanes[i%LANES],1.5),Math.cos(a)*1.72,DY+.58,Math.sin(a)*1.72,.06,false)}
  mesh(s,new T.ConeGeometry(2.3,2.0,30),stripeMat([...lanes,'#fff6e0'],24),0,DY+1.1,0);
  torusRing(s,MAT_GOLD,0,DY+.12,0,2.3,.085,'y',false);
  cyl(s,MAT_BRASS,0,DY+2.2,0,.05,.55,false);sph(s,glow('#ffd166',1.7),0,DY+2.42,0,.14,false);halo(s,0,DY+2.42,0,1.8);
  {const shp=new T.Shape();for(let i=0;i<10;i++){const a=i*Math.PI/5-Math.PI/2,r=i%2?.36:.85,x=Math.cos(a)*r,y=Math.sin(a)*r;i?shp.lineTo(x,y):shp.moveTo(x,y)}shp.closePath();
   const sg=new T.ExtrudeGeometry(shp,{depth:.16,bevelEnabled:true,bevelSize:.04,bevelThickness:.04,bevelSegments:1});sg.translate(0,0,-.08);
   const star=mesh(s,sg,MAT_GOLD,0,DY+2.95,0,.48,.48,.48);TICKERS.push(t=>{star.rotation.y=t*.7});
  }
  // 螺旋楼梯（与主角攀爬轨迹一致：从入口侧塔底盘旋到塔顶出发平台）
  const STEPS=46,STURNS=2.5,SR=1.98,SY0=.24,SY1=9.36;
  for(let i=0;i<STEPS;i++){const f=i/STEPS,a=CLIMB_A0+f*TAU*STURNS,rad=SR*(1-.13*f),x=Math.cos(a)*rad,z=Math.sin(a)*rad,y=SY0+(SY1-SY0)*f;
    const st=rbox(s,MAT_WOOD2,x,y,z,.7,.075,.36,.025,false);st.rotation.y=-a;
    if(i%4===0){const bx=Math.cos(a)*(rad+.32),bz=Math.sin(a)*(rad+.32);cyl(s,'#6d4b36',bx,y/2,bz,.035,y,false)}
    if(i%3===0){const a2=a,rr2=rad+.42;cyl(s,'#6d4b36',Math.cos(a2)*rr2,y+.43,Math.sin(a2)*rr2,.022,.9,false);
      if(i%9===0)sph(s,glow('#ffd166',1.6),Math.cos(a2)*rr2,y+.96,Math.sin(a2)*rr2,.06,false)}
  }
  for(const [off,hh,tr] of [[.42,.86,.034],[.42,.1,.028]]){const pp=[];for(let i=0;i<=60;i++){const f=i/60,a=CLIMB_A0+f*TAU*STURNS,rad=SR*(1-.13*f)+off,y=SY0+(SY1-SY0)*f+hh;pp.push(v(Math.cos(a)*rad,y,Math.sin(a)*rad))}
    mesh(s,new T.TubeGeometry(new T.CatmullRomCurve3(pp),130,tr,8,false),MAT_WOOD2)}
  regRide({root:s,name:'彩虹螺旋滑道',short:'彩虹滑道',icon:'↘',col:'#ff94bb',cx,cz,rr:RR,gate:v(cx,0,cz-RR-1.15),exit:v(cx+1.9,0,cz-RR-.55),duration:7.5,curve,top,slideGroup:s,path:true,
    cycle:18,climb:3.0,climbR:SR,climbTurns:STURNS,climbA0:CLIMB_A0,climbBaseY:.22,walkIn:1.1,hint:'爬上高塔，沿百米彩虹大滑道冲下来！',tick(){}});
}

// 3) CAROUSEL — 金色旋转木马：拼色底盘、雕花立柱、条纹伞、八匹小马
{
  const cx=23.4,cz=18.0,m=group(scene,cx,0,cz),disk=group(m,0,.22,0),ponies=[];
  cyl(m,'#8a6a56',0,.1,0,3.72,.2);cyl(m,'#c9b49c',0,.24,0,3.5,.1);
  torusRing(m,'#ffd66b',0,.3,0,3.56,.06,'y',false);
  for(let i=0;i<16;i++){const a=i*TAU/16;sph(m,i%2?bulb:pinkG,Math.cos(a)*3.5,.34,Math.sin(a)*3.5,.06,false)}
  cyl(disk,'#d1934f',0,.1,0,3.3,.22);cyl(disk,'#ffd66b',0,.23,0,3.34,.05);
  torusRing(disk,'#ff7a7a',0,.27,0,3.1,.045,'y',false);torusRing(disk,'#fff6e0',0,.27,0,2.3,.04,'y',false);
  cyl(disk,'#ffd66b',0,2.25,0,.3,3.7);for(const y of [1.2,1.9,2.7])torusRing(disk,'#c9973f',0,y,0,.34,.06,'y',false);
  for(let i=0;i<8;i++){const a=i*TAU/8;cyl(disk,i%2?'#ff7a7a':'#fff6e0',Math.cos(a)*.29,2.25,Math.sin(a)*.29,.045,3.4,false)}
  const can=new T.ConeGeometry(3.62,1.45,28,1,false),cms=[mat(gold,.35,.4),mat(cream,.5)];can.clearGroups();for(let i=0;i<28;i++)can.addGroup(i*3,3,Math.floor(i/2)%2);can.addGroup(84,84,0);mesh(disk,can,cms,0,4.5,0);
  torusRing(disk,'#ffd66b',0,3.84,0,3.5,.08,'y',false);
  for(let i=0;i<28;i++){const a=i*TAU/28;sph(disk,i%2?'#ff7a7a':'#fff6e0',Math.cos(a)*3.56,3.72,Math.sin(a)*3.56,.13,.1,.13,false);sph(disk,i%2?bulb:pinkG,Math.cos(a)*3.56,3.6,Math.sin(a)*3.56,.055,false)}
  sph(disk,'#ffd66b',0,5.28,0,.2,false);mesh(disk,new T.ConeGeometry(.14,.34,8),glow('#ffe08a',1.4),0,5.56,0);halo(disk,0,5.3,0,1.7);
  for(let i=0;i<8;i++){const a=i*TAU/8,p=group(disk,2.15*Math.sin(a),0,2.15*Math.cos(a));p.rotation.y=a;
    cyl(p,MAT_BRASS,0,2.05,0,.045,3.5);torusRing(p,'#ffd66b',0,1.0,0,.085,.028,'y',false);torusRing(p,'#ffd66b',0,2.75,0,.085,.028,'y',false);
    const h=group(p,0,1.02,0),c=i%2?cream:'#f4cfa0';
    capsule(h,c,0,0,0,.24,.44).rotation.x=Math.PI/2;
    capsule(h,c,0,.2,.34,.14,.2).rotation.x=.55;
    sph(h,c,0,.43,.5,.16,.15,.19);sph(h,c,0,.35,.62,.13,.11,.12);
    for(const x of [-.07,.07])mesh(h,new T.ConeGeometry(.05,.13,8),c,x,.57,.45);
    for(let k=0;k<4;k++)sph(h,'#b5651d',0,.34+k*.075,.26-k*.075,.085,.075,.11);
    mesh(h,new T.ConeGeometry(.08,.44,8),'#b5651d',0,-.02,-.46).rotation.x=Math.PI*.64;
    rbox(h,'#e85c58',0,.13,-.02,.44,.1,.5,.07);
    rbox(h,'#ffd66b',0,.19,-.02,.46,.04,.1,.03,false);
    for(const x of [-.11,.11])for(const z of [-.24,.22])beam(h,c,v(x,-.1,z),v(x,-.46,z+.06),.055);
    for(const x of [-.11,.11])for(const z of [-.18,.28])cyl(h,'#6b4632',x,-.5,z,.058,.08);
    sph(h,'#1b1412',-.07,.45,.62,.022,false);sph(h,'#1b1412',.07,.45,.62,.022,false);
    ponies.push([h,seatAt(h,0,.3,-.05),i])}
  regRide({root:m,name:'金色旋转木马',short:'旋转木马',icon:'✦',col:'#ffe082',cx,cz,rr:3.8,gate:inward(cx,cz,5.4),exit:inward(cx,cz,4.8),duration:9,board:1,seat:ponies[0][1],sit:true,yoff:-.1,hint:'骑上金色木马转圈！',
    tick(e,dt){disk.rotation.y+=dt*.42;for(const [h,,i] of ponies)h.position.y=1.02+.2*Math.sin(e*3.2+i*TAU/8)}});
}

// 4) BUMPER CARS — 霓虹碰碰车：圆角场地、围栏灯带、六辆精致碰碰车
{
  const cx=8.0,cz=-28.5,a=group(scene,cx,0,cz);
  rbox(a,'#e8dcc4',0,.08,0,13.2,.16,9.6,.6,false);
  rbox(a,'#3f5b8f',0,.17,0,12.4,.06,8.8,.5,false);
  torusRing(a,'#8fd8ff',0,.21,0,2.4,.045,'y',false);torusRing(a,'#ff9ad5',0,.21,0,1.2,.04,'y',false);torusRing(a,'#ffd166',0,.21,0,.5,.035,'y',false);
  for(const [x,z] of [[-6.2,-4.4],[6.2,-4.4],[-6.2,4.4],[6.2,4.4]]){cyl(a,'#e9edf7',x,1.4,z,.14,2.8);torusRing(a,'#ffd66b',x,.5,z,.17,.05,'y',false);
    sph(a,cyanG,x,2.86,z,.19,false);halo(a,x,2.86,z,1.7)}
  for(const [x0,z0,x1,z1,n] of [[-4.6,-4.4,4.6,-4.4,7],[-4.6,4.4,4.6,4.4,7],[-6.2,-3, -6.2,3,5],[6.2,-3,6.2,3,5]])for(let i=0;i<n;i++){const t=i/(n-1),x=x0+(x1-x0)*t,z=z0+(z1-z0)*t;
    cyl(a,'#cfd7ea',x,.5,z,.05,.84);sph(a,i%2?bulb:pinkG,x,.9,z,.06,false)}
  for(const [x0,z0,x1,z1] of [[-6.2,-4.4,6.2,-4.4],[-6.2,4.4,6.2,4.4],[-6.2,-4.4,-6.2,4.4],[6.2,-4.4,6.2,4.4]])beam(a,glow('#8fd8ff',1.0),v(x0,.92,z0),v(x1,.92,z1),.035);
  const cars=[],cc=['#ff7a7a','#35c9b5','#ffd66b','#b08cff','#ff9ad5','#7fc8f0'];
  for(let i=0;i<6;i++){const c=group(a,(i-2.5)*2.2,0,(i%2?-1.5:1.5));
    buildBumperCar(c,cc[i],i);
    cars.push({g:c,seat:seatAt(c,0,.7,0),vx:(i%2?1:-1)*2.1,vz:(i<3?1:-1)*1.7})}
  cars[0].g.position.set(0,0,0);cars[0].vx=0;cars[0].vz=0;
  regRide({root:a,name:'霓虹碰碰车',short:'碰碰车',icon:'⚡',col:'#7af5eb',cx,cz,rr:8.0,gate:inward(cx,cz,9.6),exit:inward(cx,cz,9.0),duration:8,board:.8,seat:cars[0].seat,sit:true,yoff:0,drive:'bumper',hint:'WASD / 方向键驾驶碰碰车，去撞它们！',
    tick(e,dt){
      const pl=cars[0];
      if(this.active){ // 玩家驾驶：带加速与惯性，撞墙反弹
        pl.vx+=(carInput.x*5.4-pl.vx)*Math.min(1,dt*3.6);pl.vz+=(carInput.z*5.4-pl.vz)*Math.min(1,dt*3.6);
        let nx=pl.g.position.x+pl.vx*dt,nz=pl.g.position.z+pl.vz*dt;
        if(Math.abs(nx)>4.8){nx=Math.sign(nx)*4.8;pl.vx*=-.42}if(Math.abs(nz)>3.3){nz=Math.sign(nz)*3.3;pl.vz*=-.42}
        pl.g.position.x=nx;pl.g.position.z=nz;
      }else{
        pl.g.position.x+=pl.vx*dt;pl.g.position.z+=pl.vz*dt;
        if(Math.abs(pl.g.position.x)>4.8){pl.vx*=-1;pl.vx*=.9}if(Math.abs(pl.g.position.z)>3.3){pl.vz*=-1;pl.vz*=.9}
      }
      for(let i=1;i<cars.length;i++){const b=cars[i];b.g.position.x+=b.vx*dt;b.g.position.z+=b.vz*dt;
        if(Math.abs(b.g.position.x)>4.8)b.vx*=-1;if(Math.abs(b.g.position.z)>3.3)b.vz*=-1;b.g.rotation.y=Math.atan2(b.vx,b.vz)}
      for(let i=0;i<cars.length;i++)for(let j=i+1;j<cars.length;j++){const a=cars[i],b=cars[j];
        const dx=a.g.position.x-b.g.position.x,dz=a.g.position.z-b.g.position.z,d=Math.hypot(dx,dz)||.001;
        if(d<1.5){const ux=dx/d,uz=dz/d,ov=(1.5-d)*.5;
          a.g.position.x+=ux*ov;a.g.position.z+=uz*ov;b.g.position.x-=ux*ov;b.g.position.z-=uz*ov;
          const rel=(a.vx-b.vx)*ux+(a.vz-b.vz)*uz;
          if(rel>0){a.vx-=rel*ux*.85;a.vz-=rel*uz*.85;b.vx+=rel*ux*.85;b.vz+=rel*uz*.85}}}
      if(Math.hypot(pl.vx,pl.vz)>.35)pl.g.rotation.y=Math.atan2(pl.vx,pl.vz);
    }});
}

// 5) ROLLER COASTER — 星际过山车：双轨枕木、支架、站台、五节车厢
{
  const cx=0,cz=0,curve=new T.CatmullRomCurve3([
    v(71.1,0.95,12.9),v(56.1,0.95,47.6),v(24.0,0.95,67.0),v(-12.9,6.4,71.1),v(-47.6,0.95,56.1),v(-67.0,6.4,24.0),v(-71.3,0.95,-12.9),v(-56.1,0.95,-47.6),v(-24.0,0.95,-67.0),v(12.9,7.4,-71.3),v(47.6,0.95,-56.1),v(67.0,0.95,-24.0)
  ],true,'centripetal');
  for(const d of [-.32,.32]){const pts=[];for(let i=0;i<220;i++){const t=i/220,p=curve.getPointAt(t),tg=curve.getTangentAt(t),L=Math.hypot(tg.x,tg.z)||1;pts.push(v(p.x+tg.z/L*d,p.y+.07,p.z-tg.x/L*d))}
    mesh(scene,new T.TubeGeometry(new T.CatmullRomCurve3(pts,true),280,.08,8,true),glow(d>0?'#ffe08a':'#ff8a8a',.9),0,0,0,1,1,1,false)}
  for(let i=0;i<96;i++){const t=i/96,p=curve.getPointAt(t),tg=curve.getTangentAt(t),o=mesh(scene,boxG,'#d9c9ad',p.x,p.y,p.z,.86,.06,.12,false);o.rotation.y=Math.atan2(tg.x,tg.z)+Math.PI/2}
  for(let i=0;i<44;i++){const p=curve.getPointAt(i/44);if(p.y<1.3)continue;const tg=curve.getTangentAt(i/44),L=Math.hypot(tg.x,tg.z)||1,nx=tg.z/L,nz=-tg.x/L;
    for(const s of [-1,1])beam(scene,'#8a7aa8',v(p.x+nx*.5*s,0,p.z+nz*.5*s),v(p.x,p.y+.06,p.z),.06);
    if(p.y>3){beam(scene,'#7a6a98',v(p.x+nx*1.05,0,p.z+nz*1.05),v(p.x,p.y*.55,p.z),.05);beam(scene,'#7a6a98',v(p.x-nx*1.05,0,p.z-nz*1.05),v(p.x,p.y*.55,p.z),.05)}
    sph(scene,i%3?bulb:cyanG,p.x,p.y+.16,p.z,.085,false)}
  // 站台
  {const st=group(scene,-3.65,0,-65.66);
    rbox(st,'#e8dcc4',0,.16,0,5.6,.32,2.0,.2);rbox(st,'#d6c7ab',0,.34,0,5.2,.08,1.6,.12,false);
    for(const x of [-2.3,2.3])for(const z of [-.7,.7])cyl(st,MAT_BRASS,x,1.5,z,.055,2.4);
    rbox(st,'#8a7a9a',0,2.68,0,5.3,.12,1.9,.08);
    mesh(st,new T.ConeGeometry(1.2,.5,4),stripeMat(['#ff7a7a','#fff6e0'],8),-2.3,3.0,0).rotation.y=Math.PI/4;
    mesh(st,new T.ConeGeometry(1.2,.5,4),stripeMat(['#ff7a7a','#fff6e0'],8),2.3,3.0,0).rotation.y=Math.PI/4;
    for(const x of [-1.2,0,1.2]){rbox(st,'#8a5a3c',x,.58,.2,.9,.1,.5,.06);sph(st,bulb,x,1.5,-.6,.07,false)}
    for(let i=0;i<10;i++)sph(st,i%2?bulb:cyanG,-2.4+i*.53,2.6,0,.05,false);
  }
  const train=group(scene),cars=[];const cc=['#ff7a7a','#ffd166','#ff7a7a','#ffd166','#ff7a7a'];
  for(let i=0;i<5;i++){const c=group(train),col=cc[i];
    rbox(c,col,0,.1,0,.95,.14,.66,.12);
    rbox(c,col,0,.26,-.3,.9,.3,.08,.05);rbox(c,col,0,.26,.3,.9,.3,.08,.05);
    if(i===0){mesh(c,new T.ConeGeometry(.26,.5,14),'#ffd166',.56,.22,0).rotation.z=-Math.PI/2;sph(c,'#fff3b8',.82,.22,0,.1,false);sph(c,cyanG,.78,.3,0,.06,false)}
    for(const z of [-.2,.2])rbox(c,'#fff6e0',-.12,.3,z,.3,.24,.28,.06,false);
    rbox(c,MAT_IRON,-.42,.34,0,.07,.4,.6,.04,false);
    for(const x of [-.3,.3])for(const z of [-.36,.36])mesh(c,new T.CylinderGeometry(.11,.11,.07,14),MAT_IRON,x,.1,z).rotation.x=Math.PI/2;
    sph(c,i%2?cyanG:bulb,-.36,.46,0,.07,false);
    cars.push({g:c,seat:seatAt(c,0,.24,0)})}
  const gate=v(-6.1,0,-69.2);
  const tmpP=v(),tmpT=v(),tmpA=v(),tmpB=v(),tmpQ=new T.Quaternion(),UPX=v(1,0,0);
  regRide({root:null,name:'星际过山车',short:'过山车',icon:'➤',col:'#ff7d7d',cx:gate.x,cz:gate.z,rr:0,gate,exit:v(0,0,-66.1),duration:999,board:.7,seat:cars[0].seat,sit:true,yoff:0,hint:'过山车绕乐园狂奔，抓紧啦！',loopCurve:curve,loopSpeed:.05,alignDock(){const cur=wrap((this.phase||0)+elapsed*.05),d=wrap(.7083-cur);if(d>.05&&d<.94)this.phase=(this.phase||0)+d-.04},
    tick(e,dt){const base=(this.phase||0)+e*.05;
      for(let i=0;i<cars.length;i++){const c=cars[i],t=wrap(base-i*.012);curve.getPointAt(t,tmpP);c.g.position.copy(tmpP);curve.getTangentAt(t,tmpT).normalize();
        curve.getTangentAt(wrap(t-.008),tmpA);curve.getTangentAt(wrap(t+.008),tmpB);
        const bank=Math.max(-.32,Math.min(.32,-(tmpT.z*(tmpB.x-tmpA.x)-tmpT.x*(tmpB.z-tmpA.z))*4.6));
        c.g.quaternion.setFromUnitVectors(UPX,tmpT);if(Math.abs(bank)>.002)c.g.quaternion.premultiply(tmpQ.setFromAxisAngle(tmpT,bank));}
    }});
}

// 6) PIRATE SHIP — 海盗船：双 A 字支架、逐节收窄的木船、桅杆帆旗
{
  const cx=1.6,cz=12.4,p=group(scene,cx,0,cz),pivot=group(p,0,5.4,0);
  rbox(p,MAT_STONE,0,.14,0,7.8,.28,3.6,.4,false);rbox(p,'#5a4a66',0,.32,0,7.0,.12,2.8,.25,false);
  for(const x of [-3.2,3.2])for(const z of [-.55,.55])beam(p,'#5d4a72',v(x,.3,z),v(0,5.4,z),.17);
  for(const z of [-.55,.55]){beam(p,'#4c3c60',v(-1.6,2.85,z),v(1.6,2.85,z),.07);beam(p,'#4c3c60',v(-2.5,1.7,z),v(0,5.3,z),.05);beam(p,'#4c3c60',v(2.5,1.7,z),v(0,5.3,z),.05)}
  cyl(p,MAT_GOLD,0,5.4,0,.34,2.2,false).rotation.x=Math.PI/2;
  for(const z of [-1.12,1.12])torusRing(p,'#ffd66b',0,5.4,z,.42,.09,'z',false);
  halo(p,0,5.4,0,2.4);sph(p,cyanG,0,5.4,1.16,.12,false);sph(p,pinkG,0,5.4,-1.16,.12,false);
  const ship=group(pivot);
  for(let i=-4;i<=4;i++){const z0=2.5-.2*Math.abs(i);
    rbox(ship,'#7a4f36',i*.82,-.44,0,.78,.36,z0,.12);
    rbox(ship,'#9a6a48',i*.82,-.2,0,.78,.14,z0-.14,.06);
    rbox(ship,'#5f3b27',i*.82,-.64,0,.8,.14,z0*.6,.1,false);
    for(const s of [-1,1])sph(ship,i%2?bulb:'#ffe9b0',i*.82,-.16,s*(z0*.5-.05),.06,false)}
  for(const s of [-1,1]){const b=rbox(ship,'#7a4f36',s*3.72,-.28,0,1.1,.34,1.0,.2);b.rotation.z=s*.5}
  rbox(ship,'#b98455',0,-.1,0,7.0,.08,2.2,.06,false);
  for(const s of [-1,1]){beam(ship,'#ffd66b',v(-3.4,.02,s*1.02),v(3.4,.02,s*1.02),.045);for(let i=-3;i<=3;i++)cyl(ship,MAT_BRASS,i,0,s*1.02,.035,.34,false)}
  const mast=group(ship,0,.05,0);
  beam(mast,MAT_WOOD,v(0,0,0),v(0,3.1,0),.085);
  mesh(mast,new T.CylinderGeometry(.34,.26,.38,16),'#8a5a3c',0,2.3,0);
  cyl(mast,MAT_WOOD,0,2.95,0,.1,.12);
  rbox(mast,stripeMat(['#fff6e0','#ff7a7a'],8),0,1.55,0,1.9,1.5,.03,.02,false).rotation.y=Math.PI/2;
  mesh(mast,new T.ConeGeometry(.18,.4,4),'#ffd166',0,3.3,0).rotation.y=Math.PI/4;
  for(const s of [-1,1]){cyl(ship,MAT_BRASS,s*3.2,.1,0,.04,.8);sph(ship,bulb,s*3.2,.54,0,.09,false);halo(ship,s*3.2,.54,0,1.0)}
  const wheel=group(ship,1.6,.2,0);torusRing(wheel,MAT_WOOD,0,0,0,.26,.04,'z',false);
  for(let i=0;i<6;i++){const a=i*TAU/6;beam(wheel,MAT_WOOD,v(0,0,0),v(Math.cos(a)*.28,Math.sin(a)*.28,0),.02)}
  const seat=seatAt(ship,0,-.3,.55);
  regRide({root:p,name:'海盗船',short:'海盗船',icon:'⚓',col:'#ffcf7a',cx,cz,rr:4.6,gate:inward(cx,cz,6.2),exit:inward(cx,cz,5.6),duration:9,board:.9,seat,sit:true,yoff:0,hint:'海盗船荡起来啦！',
    tick(e,dt){pivot.rotation.z=Math.sin(e*1.15)*.72}});
}

// 7) SWING RIDE — 旋转飞椅：伞盖旋转，吊椅被离心力向外甩开（收拢/甩开循环）
{
  const cx=3.5,cz=23.4,p=group(scene,cx,0,cz);
  cyl(p,MAT_STONE,0,.16,0,2.4,.32);torusRing(p,'#ffd66b',0,.34,0,2.2,.06,'y',false);
  cyl(p,'#8f7ab5',0,4.2,0,.25,8.2);
  for(const y of [1.2,2.3,3.4,4.5])torusRing(p,'#ffd66b',0,y,0,.3,.055,'y',false);
  for(let i=0;i<10;i++){const a=i*TAU/10;beam(p,'#ffd9a0',v(Math.cos(a)*.27,5.6,Math.sin(a)*.27),v(Math.cos(a)*.27,7.1,Math.sin(a)*.27),.022)}
  const top=group(p,0,7.4,0);
  cyl(top,'#c9b49c',0,.05,0,2.7,.2);torusRing(top,'#ffd66b',0,.16,0,2.72,.07,'y',false);
  mesh(top,new T.ConeGeometry(2.92,1.0,28),stripeMat(['#ff7a7a','#fff6e0'],14),0,.66,0);
  for(let i=0;i<20;i++){const a=i*TAU/20;sph(top,i%2?'#ff7a7a':'#fff6e0',Math.cos(a)*2.86,.12,Math.sin(a)*2.86,.11,.09,.11,false);sph(top,i%2?bulb:pinkG,Math.cos(a)*2.74,.04,Math.sin(a)*2.74,.05,false)}
  sph(top,MAT_GOLD,0,1.24,0,.18,false);sph(top,glow('#ffe08a',1.6),0,1.46,0,.11,false);halo(top,0,1.3,0,1.8);
  const chairs=[],cols=[coral,teal,gold,violet,'#7fc8f0','#ff9ad5','#ffb37a','#9be8b0'];
  for(let i=0;i<8;i++){const a=i*TAU/8;
    const arm=group(top);arm.rotation.y=-a;
    const swing=group(arm);
    beam(swing,MAT_BRASS,v(0,.02,0),v(2.55,0,0),.045);torusRing(swing,MAT_GOLD,2.55,0,0,.09,.035,'y',false);
    const chain=cyl(swing,MAT_BRASS,0,0,0,.022,1,false);
    const ch=group(swing);
    rbox(ch,cols[i],0,-.2,0,.58,.13,.56,.07);
    rbox(ch,'#4a3f6b',-.26,0,0,.1,.42,.54,.05);
    for(const z of [-.26,.26]){beam(ch,MAT_BRASS,v(-.2,-.14,z),v(-.2,.12,z),.03);beam(ch,MAT_BRASS,v(.26,-.14,z),v(.26,.12,z),.03)}
    beam(ch,MAT_BRASS,v(.26,-.1,-.26),v(.26,-.1,.26),.028);beam(ch,MAT_BRASS,v(-.26,-.1,-.26),v(-.26,-.1,.26),.028);
    const seat=seatAt(ch,0,-.1,0);
    chairs.push({swing,chain,ch,a,seat})}
  const dir=v(0,1,0);
  regRide({root:p,name:'旋转飞椅',short:'飞椅',icon:'✧',col:'#ff9ad5',cx,cz,rr:3.9,gate:inward(cx,cz,5.5),exit:inward(cx,cz,4.9),duration:9,board:.9,seat:chairs[0].seat,sit:true,yoff:0,hint:'飞椅越转越开，小心鞋子飞出去！',
    tick(e,dt){top.rotation.y+=dt*.62;
      // flare: 0 收拢靠塔柱 -> 1 被离心力完全甩开（往复）
      const flare=.5+.5*Math.sin(e*.55-1.2),r=2.25+flare*.9,tilt=flare*.55;
      for(const c of chairs){const x=Math.cos(c.a)*r,z=Math.sin(c.a)*r;
        c.ch.position.set(x,-2.45,z);c.ch.rotation.y=-c.a;c.ch.rotation.z=tilt;
        const ax=Math.cos(c.a)*2.55,az=Math.sin(c.a)*2.55;
        c.chain.position.set((x+ax)/2,-1.24,(z+az)/2);
        dir.set(ax-x,2.42,az-z);c.chain.scale.y=dir.length();c.chain.quaternion.setFromUnitVectors(v(0,1,0),dir.normalize())}}});
}

// 8) TEACUPS — 旋转咖啡杯：拼花转盘、中心茶壶、五只带把手咖啡杯
{
  const cx=-5.2,cz=27.7,p=group(scene,cx,0,cz),plat=group(p,0,.2,0);
  cyl(p,MAT_STONE,0,.12,0,3.12,.24);torusRing(p,'#ffd66b',0,.26,0,3.0,.07,'y',false);
  cyl(plat,'#d9a066',0,.02,0,2.85,.13);cyl(plat,'#ffd66b',0,.1,0,2.9,.05);
  torusRing(plat,'#ff7a7a',0,.14,0,2.62,.05,'y',false);torusRing(plat,'#fff6e0',0,.14,0,2.0,.04,'y',false);
  for(let i=0;i<20;i++){const a=i*TAU/20;sph(plat,i%2?bulb:pinkG,Math.cos(a)*2.86,.14,Math.sin(a)*2.86,.065,false)}
  const pot=group(plat,0,.14,0);
  cyl(pot,'#fff6e0',0,.3,0,.46,.6);torusRing(pot,'#ffd66b',0,.58,0,.47,.05,'y',false);
  sph(pot,'#fffaf0',0,.72,0,.4,.3,.4);sph(pot,'#ffd66b',0,.96,0,.12,.12,.12);sph(pot,bulb,0,1.1,0,.07,false);
  tube(pot,'#ffd66b',[v(.42,.44,0),v(.66,.62,0),v(.74,.9,0),v(.82,.98,0)],.085,20,false);
  mesh(pot,new T.TorusGeometry(.24,.055,8,20,Math.PI*1.25),'#fff6e0',-.46,.5,0).rotation.y=Math.PI/2;
  halo(pot,0,1.12,0,1.4);
  const cups=[];const cols=[coral,teal,gold,violet,'#7fc8f0'];
  for(let i=0;i<5;i++){const a=i*TAU/5,cg=group(plat,Math.cos(a)*1.7,0,Math.sin(a)*1.7),cup=group(cg);
    cyl(cup,'#ffffff',0,.05,0,.72,.07);torusRing(cup,'#ffd66b',0,.1,0,.7,.03,'y',false);
    mesh(cup,new T.CylinderGeometry(.62,.44,.62,24),cols[i],0,.42,0);
    torusRing(cup,glow('#fff6e0',.5),0,.74,0,.62,.045,'y',false);
    cyl(cup,'#6b4632',0,.72,0,.52,.02,false).position.y=.73;
    mesh(cup,new T.TorusGeometry(.2,.05,8,20,Math.PI*1.3),cols[i],.58,.42,0).rotation.y=Math.PI/2;
    for(const s of [-.15,.15])sph(cup,'#ffffff',s,.09,.5,.07,.05,.07,false);
    const seat=seatAt(cup,Math.cos(a)*-.25,.5,Math.sin(a)*-.25);cups.push({cup,seat,a})}
  regRide({root:p,name:'旋转咖啡杯',short:'咖啡杯',icon:'◉',col:'#ffd08a',cx,cz,rr:3.1,gate:inward(cx,cz,4.7),exit:inward(cx,cz,4.1),duration:8,board:.8,seat:cups[0].seat,sit:true,yoff:0,hint:'咖啡杯转得头晕啦！',
    tick(e,dt){plat.rotation.y+=dt*.38;for(const c of cups)c.cup.rotation.y-=dt*.9}});
}

// 9) DROP TOWER — 极速跳楼机：格构塔架、红晶顶冠、环形六座轿厢
{
  const cx=-14.5,cz=31.8,p=group(scene,cx,0,cz);
  rbox(p,MAT_STONE,0,.15,0,3.6,.3,3.6,.4,false);rbox(p,'#b7a6d6',0,.34,0,2.9,.1,2.9,.3,false);
  const bx=.62,by=10;
  for(const x of [-bx,bx])for(const z of [-bx,bx])beam(p,'#c3b2e0',v(x,.3,z),v(x,by,z),.11);
  for(let y=.9;y<by;y+=1.25){
    for(const [a,b,c,d] of [[-bx,-bx,bx,-bx],[-bx,bx,bx,bx],[-bx,-bx,-bx,bx],[bx,-bx,bx,bx]])beam(p,'#a390c4',v(a,y,b),v(c,y,d),.045);
    beam(p,'#8f7ba8',v(-bx,y,-bx),v(bx,y+1.25,-bx),.035);beam(p,'#8f7ba8',v(bx,y,-bx),v(-bx,y+1.25,-bx),.035);
    beam(p,'#8f7ba8',v(-bx,y,bx),v(bx,y+1.25,bx),.035);beam(p,'#8f7ba8',v(bx,y,bx),v(-bx,y+1.25,bx),.035)}
  for(let i=0;i<4;i++){const a=i*TAU/4+.78;sph(p,i%2?bulb:cyanG,Math.cos(a)*.78,by+.06,Math.sin(a)*.78,.075,false)}
  mesh(p,new T.ConeGeometry(1.18,1.35,4),stripeMat(['#ff7a7a','#fff6e0'],8),0,10.7,0).rotation.y=Math.PI/4;
  torusRing(p,'#ffd66b',0,10.05,0,.9,.05,'y',false);
  cyl(p,MAT_GOLD,0,11.5,0,.1,.4);sph(p,glow('#ff5c5c',2.2),0,11.85,0,.16,false);halo(p,0,11.85,0,2.4);
  const car=group(p,0,1,0);
  cyl(car,'#6a5a96',0,0,0,.95,.4);torusRing(car,'#ffd66b',0,.22,0,.96,.075,'y',false);
  cyl(car,'#584a86',0,.32,0,.86,.1);torusRing(car,glow('#c9a3ff',1.2),0,.38,0,.86,.04,'y',false);
  for(let i=0;i<6;i++){const a=i*TAU/6,x=Math.cos(a)*.74,z=Math.sin(a)*.74;
    const sg=group(car,x,.3,z);sg.rotation.y=-a;
    rbox(sg,i%2?'#ffd66b':'#7fc8f0',0,.14,0,.42,.14,.36,.06);
    rbox(sg,'#4a3f6b',-.16,.34,0,.1,.36,.38,.05);
    beam(sg,MAT_BRASS,v(.16,.16,-.18),v(.16,.42,-.18),.025);beam(sg,MAT_BRASS,v(.16,.16,.18),v(.16,.42,.18),.025);beam(sg,MAT_BRASS,v(.16,.42,-.18),v(.16,.42,.18),.025)}
  rbox(car,'#ffd66b',0,.42,0,.6,.12,.6,.08);
  const seat=seatAt(car,0,.42,0);
  regRide({root:p,name:'极速跳楼机',short:'跳楼机',icon:'↕',col:'#c9a3ff',cx,cz,rr:2.0,gate:inward(cx,cz,3.6),exit:inward(cx,cz,3.0),duration:9,board:.7,seat,sit:true,yoff:0,hint:'冲上云端再俯冲！',
    tick(e,dt){const c=e%9;let y;if(c<1)y=1;else if(c<4)y=1+((c-1)/3)*8.3;else if(c<4.4)y=9.3;else if(c<5.4)y=9.3-((c-4.4)/1)*8.3;else y=1+Math.sin((c-5.4)*3)*.15;car.position.y=y}});
}

// 10) HOT AIR BALLOON — 星空热气球：条纹球囊、装饰环、喷火口、藤篮
{
  const cx=-7.7,cz=9.8,p=group(scene,cx,0,cz),ball=group(p,0,6,0);
  const btex=stripeTex(['#ff7a7a','#ffd66b','#35c9b5','#b08cff','#7fc8f0','#ff9ad5'],12);
  mesh(ball,new T.SphereGeometry(1.5,40,26),new T.MeshStandardMaterial({map:btex,roughness:.5}),0,0,0);
  torusRing(ball,'#ffd66b',0,0,0,1.51,.055,'y',false);
  torusRing(ball,'#ffd66b',0,.66,0,1.19,.035,'y',false);
  torusRing(ball,'#ff7a7a',0,-.66,0,1.19,.035,'y',false);
  sph(ball,'#f2d9a0',0,-1.42,0,1.0,.95,1.0);
  cyl(ball,'#ffd66b',0,-1.9,0,.48,.04,false);
  for(let i=0;i<8;i++){const a=i*TAU/8;beam(ball,'#f7e6b8',v(Math.cos(a)*1.32,-.85,Math.sin(a)*1.32),v(Math.cos(a)*.46,-1.88,Math.sin(a)*.46),.02)}
  const gear=group(p,0,0,0);cyl(gear,'#c9a86a',0,5.0,0,.15,.5);sph(gear,glow('#ffb14d',2.2),0,5.32,0,.19,.34,.19,false);halo(gear,0,5.32,0,2.0);
  const basket=group(p,0,.9,0);
  rbox(basket,'#a9714c',0,0,0,.98,.62,.98,.16);
  rbox(basket,'#8a5a3c',0,.32,0,1.05,.09,1.05,.06);
  rbox(basket,MAT_IRON,0,.02,0,1.06,.06,1.06,.04,false);
  for(let i=0;i<12;i++){const t=i/12;sph(basket,'#c48a5a',Math.cos(t*TAU)*.5,.1,Math.sin(t*TAU)*.5,.06,.05,.06,false)}
  for(const x of [-.46,.46])for(const z of [-.46,.46]){cyl(basket,MAT_BRASS,x,.24,z,.03,1.56,false);beam(basket,'#f7e6b8',v(x,.34,z),v(x*.5,2.9,z*.5),.018)}
  const seat=seatAt(basket,0,.45,0);
  const bo={x:0,z:0,up:0,vx:0,vz:0};
  regRide({root:p,name:'星空热气球',short:'热气球',icon:'◍',col:'#ffb0c8',cx,cz,rr:2.0,gate:inward(cx,cz,3.6),exit:inward(cx,cz,3.0),duration:10,board:.7,seat,sit:true,yoff:0,drive:'balloon',hint:'WASD / 方向键控制方向，Q 上升 · E 下降',
    alignDock(){bo.x=0;bo.z=0;bo.up=0;bo.vx=0;bo.vz=0},
    tick(e,dt){
      if(this.active){
        const acc=balloonInput.x||balloonInput.z?1.7:2.6;
        bo.vx+=(balloonInput.x*3.6-bo.vx)*Math.min(1,dt*acc);bo.vz+=(balloonInput.z*3.6-bo.vz)*Math.min(1,dt*acc);
        bo.x+=bo.vx*dt;bo.z+=bo.vz*dt;
        bo.up+=balloonInput.up*2.1*dt;if(bo.up<-1.3)bo.up=-1.3;if(bo.up>10)bo.up=10;
        const L=Math.hypot(bo.x,bo.z);if(L>14){bo.x*=14/L;bo.z*=14/L;bo.vx*=.2;bo.vz*=.2}
      }else{
        const k=Math.min(1,dt*.8);bo.x-=bo.x*k;bo.z-=bo.z*k;bo.up-=bo.up*k;bo.vx=0;bo.vz=0;
      }
      p.position.set(cx+bo.x,0,cz+bo.z);
      const bob=Math.sin(e*.7)*.4;
      ball.position.y=6+bob+bo.up;basket.position.y=.9+bob+bo.up;gear.position.y=bo.up;ball.rotation.y+=dt*.1;
    }});
}

// 11) FLYING SAUCER — 飞碟观光舱：金属碟体、发光环、护栏与舷灯
{
  const cx=-16.5,cz=14.9,p=group(scene,cx,0,cz);
  cyl(p,MAT_STONE,0,.15,0,2.1,.3);torusRing(p,glow('#7cf5ff',1.1),0,.32,0,1.55,.055,'y',false);
  cyl(p,'#b7a6d6',0,1.85,0,.25,3.5);
  for(const y of [.9,1.85,2.8])torusRing(p,'#ffd66b',0,y,0,.29,.055,'y',false);
  const saucer=group(p,0,3.7,0);
  mesh(saucer,new T.SphereGeometry(2.1,32,16,0,TAU,0,Math.PI/2),'#eef4ff',0,0,0,1,.5,1);
  mesh(saucer,new T.SphereGeometry(2.1,32,16,0,TAU,Math.PI/2,Math.PI/2),'#a9b8e6',0,0,0,1,.4,1);
  torusRing(saucer,glow('#7cf5ff',1.4),0,.02,0,2.06,.11,'y',false);
  torusRing(saucer,MAT_BRASS,0,.2,0,1.78,.05,'y',false);
  for(let i=0;i<12;i++){const a=i*TAU/12;sph(saucer,i%2?cyanG:bulb,Math.cos(a)*1.86,-.14,Math.sin(a)*1.86,.085,false);
    cyl(saucer,MAT_BRASS,Math.cos(a)*1.78,.14,Math.sin(a)*1.78,.022,.36,false)}
  for(let i=0;i<6;i++){const a=i*TAU/6;beam(saucer,MAT_BRASS,v(Math.cos(a)*1.78,.3,Math.sin(a)*1.78),v(Math.cos(a+1)*1.78,.3,Math.sin(a+1)*1.78),.028)}
  sph(saucer,glow('#8ff0ff',1.6),0,.5,0,.6,.44,.6,false);halo(saucer,0,.56,0,2.2);
  mesh(saucer,new T.ConeGeometry(.62,.42,18),'#8ff0ff',0,-.58,0);sph(saucer,glow('#bff6ff',1.8),0,-.86,0,.16,false);halo(saucer,0,-.9,0,1.8);
  const seat=seatAt(saucer,1.2,.2,0);
  regRide({root:p,name:'飞碟观光舱',short:'飞碟',icon:'◊',col:'#8ff0ff',cx,cz,rr:2.8,gate:inward(cx,cz,4.4),exit:inward(cx,cz,3.8),duration:9,board:.8,seat,sit:true,yoff:0,hint:'坐上飞碟俯瞰乐园！',
    tick(e,dt){saucer.rotation.y+=dt*.7;saucer.position.y=3.7+Math.sin(e*.9)*.6;saucer.rotation.z=Math.sin(e*.6)*.12}});
}

// 12) OCTOPUS ARMS — 章鱼旋转机：摆动触手臂 + 六只小飞船吊舱
{
  const cx=-26.5,cz=10.7,p=group(scene,cx,0,cz);
  cyl(p,MAT_STONE,0,.15,0,2.3,.3);torusRing(p,'#ffd66b',0,.32,0,2.1,.06,'y',false);
  cyl(p,'#8f7ab5',0,2.5,0,.32,5.0);
  for(const y of [1.2,2.6,4.0])torusRing(p,'#ffd66b',0,y,0,.36,.06,'y',false);
  const hub=group(p,0,4.8,0);
  mesh(hub,new T.ConeGeometry(1.15,.9,22),stripeMat(['#ff7a7a','#fff6e0'],10),0,.46,0);sph(hub,MAT_GOLD,0,1.0,0,.15,false);halo(hub,0,1.0,0,1.9);
  const arms=[],cols=[teal,gold,violet,coral,'#7fc8f0','#ff9ad5'];
  for(let i=0;i<6;i++){const a=i*TAU/6,arm=group(hub);arm.rotation.y=-a;
    const sw=group(arm),cc=cols[i];
    beam(sw,'#f0eaff',v(0,0,0),v(2.6,0,0),.075);
    torusRing(sw,cc,.95,0,0,.13,.04,'x',false);torusRing(sw,cc,1.7,0,0,.11,.035,'x',false);
    for(const x of [.5,1.3,2.1])sph(sw,x%1?bulb:cc,x,.09,0,.055,false);
    const end=group(sw,2.6,0,0);
    beam(end,MAT_IRON,v(0,0,0),v(0,-1.0,0),.05);
    cyl(end,cc,0,-1.16,0,.42,.3);torusRing(end,MAT_GOLD,0,-1.02,0,.42,.04,'y',false);
    cyl(end,'#fff6e0',0,-.94,0,.3,.08,false);
    rbox(end,MAT_IRON,0,-.86,-.3,.34,.3,.07,.04,false);
    for(const s of [-1,1])sph(end,s%2?cyanG:pinkG,s*.42,-1.1,0,.06,false);
    arms.push({arm,sw,end,a,seat:seatAt(end,0,-.9,0)})}
  regRide({root:p,name:'章鱼旋转机',short:'章鱼机',icon:'✺',col:'#c8a6ff',cx,cz,rr:3.2,gate:inward(cx,cz,4.8),exit:inward(cx,cz,4.2),duration:9,board:.8,seat:arms[0].seat,sit:true,yoff:0,hint:'章鱼臂忽上忽下！',
    tick(e,dt){hub.rotation.y+=dt*.55;for(const a of arms)a.sw.rotation.z=Math.sin(e*2+a.a)*.3}});
}

// 13) MINI TRAIN — 环园小火车：双轨枕木、机车+车厢、车站月台
{
  const curve=new T.CatmullRomCurve3([
    v(66.8,0,0.0),v(58.7,0,33.8),v(33.3,0,57.6),v(0.0,0,65.8),v(-33.6,0,58.2),v(-58.5,0,33.8),v(-66.2,0,0.0),v(-57.3,0,-33.2),v(-33.8,0,-58.5),v(0.0,0,-67.1),v(33.0,0,-57.0),v(57.8,0,-33.3)
  ],true);
  for(const d of [-.36,.36]){const pts=[];for(let i=0;i<200;i++){const t=i/200,pp=curve.getPointAt(t),tg=curve.getTangentAt(t),L=Math.hypot(tg.x,tg.z)||1;pts.push(v(pp.x+tg.z/L*d,.06,pp.z-tg.x/L*d))}
    mesh(scene,new T.TubeGeometry(new T.CatmullRomCurve3(pts,true),220,.055,7,true),d>0?MAT_BRASS:MAT_IRON,0,0,0,1,1,1,false)}
  for(let i=0;i<120;i++){const t=i/120,pp=curve.getPointAt(t),tg=curve.getTangentAt(t);const o=mesh(scene,boxG,'#c9a879',pp.x,.03,pp.z,.94,.08,.16,false);o.rotation.y=Math.atan2(tg.x,tg.z)}
  // 月台
  {const st=group(scene,62.25,0,0);
    rbox(st,'#e8dcc4',0,.18,0,1.8,.36,6.2,.2);rbox(st,'#d6c7ab',0,.38,0,1.5,.08,5.8,.12,false);
    for(const z of [-2.5,0,2.5])for(const x of [-.6,.6])cyl(st,MAT_WOOD,x,1.5,z,.07,2.3);
    rbox(st,'#b5455a',0,2.65,0,1.9,.14,6.0,.08);
    for(let i=0;i<13;i++)sph(st,i%2?bulb:cyanG,-.9,.02*0+2.58,-2.8+i*.466,.05,false);
    for(const z of [-1.9,.1]){rbox(st,MAT_WOOD,0,.62,z,.7,.1,.46,.06);}
    for(const z of [-2.7,2.7]){cyl(st,MAT_BRASS,.7,1.0,z,.05,1.6);sph(st,bulb,.7,1.86,z,.1,false);halo(st,.7,1.86,z,1.2)}
    rbox(st,'#fff6e0',-.75,1.7,1.4,.06,.5,1.2,.03,false);
  }
  const train=group(scene),cars=[];
  for(let i=0;i<5;i++){const c=group(train);
    if(i===0){ // 机车
      rbox(c,'#b5455a',0,.2,0,.86,.34,1.5,.16);
      rbox(c,'#8f3247',0,.06,0,.9,.1,.6,.08,false);
      mesh(c,new T.CylinderGeometry(.3,.3,.8,18),'#35c9b5',0,.5,.1).rotation.x=Math.PI/2;
      torusRing(c,MAT_GOLD,0,.5,.48,.31,.05,'z',false);torusRing(c,MAT_GOLD,0,.5,-.3,.31,.05,'z',false);
      cyl(c,'#c9973f',0,.84,.34,.12,.44);torusRing(c,'#ffd66b',0,1.06,.34,.14,.04,'y',false);
      sph(c,'#4a4458',0,1.16,.34,.12,.1,.12,false);
      mesh(c,new T.ConeGeometry(.36,.34,14),'#ffd166',0,.42,.86).rotation.x=Math.PI/2;
      rbox(c,'#fff6e0',0,.72,-.36,.66,.44,.6,.1);rbox(c,'#b5455a',0,1.0,-.36,.74,.1,.7,.06);
      for(const z of [-.5,.5])sph(c,'#fff3b8',0,.5,z,.08,false);
    }else{ // 车厢
      buildTrainCoach(c);
    }
    for(const x of [-.42,.42])for(const z of [-.46,.46])mesh(c,new T.CylinderGeometry(.15,.15,.08,16),MAT_IRON,x,.15,z).rotation.z=Math.PI/2;
    cars.push({g:c,seat:seatAt(c,0,.45,0)})}
  const gate=v(64.5,0,0);
  regRide({root:null,name:'环园小火车',short:'小火车',icon:'▤',col:'#ffc46b',cx:gate.x,cz:gate.z,rr:0,gate,exit:v(60,0,0),duration:999,board:.7,seat:cars[0].seat,sit:true,yoff:0,hint:'小火车绕乐园跑一整圈！',loopCurve:curve,loopSpeed:.035,alignDock(){const cur=wrap((this.phase||0)+elapsed*.035),d=wrap(-cur);if(d>.05&&d<.94)this.phase=(this.phase||0)+d-.04},
    tick(e,dt){const base=(this.phase||0)+e*.035;cars.forEach((c,i)=>{const t=wrap(base-i*.012);c.g.position.copy(curve.getPointAt(t));const tg=curve.getTangentAt(t);c.g.rotation.y=Math.atan2(tg.x,tg.z)})}});
}

// 14) RIVER RAFT — 激流漂流：沿环园运河漂一整圈（码头在西岸）
{
  const R=CANAL.R,cx=-R,cz=0,p=group(scene,cx,0,cz);
  // 登船木码头（由内岸伸向水面）
  rbox(p,'#a9714c',-1.4,.3,0,6.0,.16,2.1,.1);rbox(p,'#c48a5a',-1.4,.39,0,5.7,.04,1.8,.06,false);
  for(const x of [-3.9,-2.3,-.6,1.0])for(const z of [-.92,.92])cyl(p,MAT_WOOD2,x,.2,z,.07,1.02);
  for(const z of [-1.0,1.0]){cyl(p,MAT_BRASS,1.05,.9,z,.05,1.55);sph(p,glow('#ffbb5c',1.8),1.05,1.76,z,.13,false);halo(p,1.05,1.76,z,1.5)}
  for(let i=0;i<6;i++){const x=-3.9+i*.9;beam(p,MAT_WOOD,v(x,.32,-.96),v(x,1.15,-.96),.045);sph(p,i%2?bulb:cyanG,x,1.2,-.96,.06,false)}
  beam(p,MAT_BRASS,v(-3.95,1.16,-.96),v(.95,1.16,-.96),.04);
  rbox(p,'#8a5a3c',-1.6,.45,0,.7,.1,2.3,.05,false);
  // 售票小亭
  {const k=group(p,-1.2,0,3.8);cyl(k,'#fff6e0',0,.8,0,.85,1.6);cyl(k,'#ffd66b',0,1.62,0,.9,.1);
   mesh(k,new T.ConeGeometry(1.3,.8,16),stripeMat(['#ff7a7a','#fff6e0'],10),0,2.06,0);
   torusRing(k,'#ffd66b',0,1.7,0,1.26,.05,'y',false);cyl(k,MAT_GOLD,0,2.52,0,.06,.3);sph(k,glow('#ffe08a',1.6),0,2.7,0,.12,false);
   rbox(k,'#6b4632',-.2,.9,.8,.9,.6,.06,.03,false);rbox(k,'#ffd66b',-.2,1.24,.84,1.0,.14,.05,.02,false);
   for(const s of [-1,1]){beam(k,MAT_WOOD,v(s*.9,.3,.2),v(s*.9,1.3,.2),.04);sph(k,bulb,s*.9,1.36,.2,.07,false)}}
  // 漂流木筏（世界坐标沿运河运行，本地 y=0 为水线）
  const boat=group(scene),seat=seatAt(boat,0,.72,0);
  rbox(boat,'#b5455a',0,.24,0,1.5,.42,.94,.3);
  rbox(boat,'#8f3247',0,.44,0,1.2,.2,.86,.2);
  rbox(boat,'#c46a74',0,.54,0,1.56,.07,1.0,.06);
  rbox(boat,'#fff6e0',0,.58,0,.9,.05,.6,.04,false);
  for(const s of [-1,1]){beam(boat,MAT_WOOD,v(s*.62,.52,-.1),v(s*1.0,.2,.4),.035);mesh(boat,new T.ConeGeometry(.16,.4,10),MAT_WOOD,s*1.08,.12,.5).rotation.x=2.2}
  cyl(boat,MAT_BRASS,0,.6,.5,.04,.5);sph(boat,glow('#ffbb5c',1.8),0,.92,.5,.13,false);halo(boat,0,.92,.5,1.3);
  for(const s of [-1,1])sph(boat,cyanG,s*.72,.56,.2,.055,false);
  boat.position.set(cx,.06,cz);
  const LAP=42;let ph=0;
  regRide({root:p,name:'激流漂流',short:'漂流',icon:'≈',col:'#7fd0ff',cx,cz,rr:2.6,gate:inward(cx,cz,3.4),exit:inward(cx,cz,3.0),duration:9,board:.8,seat,sit:true,yoff:0,boardPt:v(cx+1.05,0,cz),hint:'顺着环园运河漂一整圈！',
    alignDock(){const t=wrap(ph+elapsed/LAP);if(t>.04&&t<.955)ph=wrap(-elapsed/LAP+.972)},
    tick(e,dt){const a=Math.PI+wrap(ph+e/LAP)*TAU;boat.position.set(Math.cos(a)*R,.06+Math.sin(e*1.6)*.035,Math.sin(a)*R);
      boat.rotation.set(Math.sin(e*1.3)*.035,Math.atan2(-Math.sin(a),Math.cos(a)),Math.sin(e*1.6)*.05)}});
}

// 15) PENDULUM — 旋风大摆锤：双塔支架、双梁摆臂、灯环圆盘与六座
{
  const cx=-16.9,cz=2.7,p=group(scene,cx,0,cz),pivot=group(p,0,6.2,0),arm=group(pivot);
  rbox(p,MAT_STONE,0,.14,0,7.2,.28,3.8,.45,false);rbox(p,'#c3b2d6',0,.32,0,6.6,.1,3.2,.3,false);
  for(const x of [-2.9,2.9])for(const z of [-.9,.9]){beam(p,'#6a7aae',v(x,.3,z),v(x,6.2,z),.2);beam(p,'#6a7aae',v(x,.5,z*.15),v(x,3.3,z),.1)}
  for(const z of [-.9,.9]){beam(p,'#51609a',v(-2.9,3.35,z),v(2.9,3.35,z),.075);beam(p,'#51609a',v(-2.9,1.7,z),v(0,5.9,z),.05);beam(p,'#51609a',v(2.9,1.7,z),v(0,5.9,z),.05)}
  cyl(p,MAT_GOLD,0,6.2,0,.32,6.4,false).rotation.z=Math.PI/2;
  for(const x of [-3.26,3.26])torusRing(p,'#ffd66b',x,6.2,0,.42,.085,'x',false);
  halo(p,0,6.2,0,2.4);
  for(const z of [-.5,.5])beam(arm,'#8f9bd0',v(0,0,z),v(0,-4.4,z),.11);
  for(const y of [-1.2,-2.2,-3.2]){beam(arm,'#a8b2e0',v(0,y,-.5),v(0,y,.5),.06);torusRing(arm,'#ffd66b',0,y,0,.1,.03,'y',false)}
  const disc=group(arm,0,-5.2,0);
  cyl(disc,'#ff8a5c',0,0,0,2.1,.3);torusRing(disc,'#ffd66b',0,.16,0,2.12,.09,'y',false);torusRing(disc,'#ffd66b',0,-.14,0,2.05,.07,'y',false);
  cyl(disc,'#e8674a',0,.24,0,1.45,.08);
  for(let i=0;i<16;i++){const a=i*TAU/16;sph(disc,i%2?bulb:cyanG,Math.cos(a)*2.0,.26,Math.sin(a)*2.0,.075,false)}
  const cols=[coral,teal,gold,violet,'#7fc8f0','#ff9ad5'],seats=[];
  for(let i=0;i<6;i++){const a=i*TAU/6,s=seatAt(disc,Math.cos(a)*1.45,.42,Math.sin(a)*1.45);s.rotation.y=-a;
    rbox(s,cols[i],0,0,0,.64,.14,.6,.08);rbox(s,cols[i],-.28,.3,0,.12,.44,.62,.06);
    rbox(s,'#fff6e0',-.2,.4,0,.06,.1,.5,.03,false);
    for(const z of [-.26,.26])beam(s,MAT_BRASS,v(.2,.06,z),v(.2,.34,z),.025);
    beam(s,MAT_BRASS,v(.2,.36,-.26),v(.2,.36,.26),.025);
    seats.push(s)}
  regRide({root:p,name:'旋风大摆锤',short:'大摆锤',icon:'⌘',col:'#ff9a6b',cx,cz,rr:6.4,gate:inward(cx,cz,8.0),exit:inward(cx,cz,7.4),duration:9,board:.8,seat:seats[0],sit:true,yoff:0,hint:'大摆锤甩上天啦！',
    tick(e,dt){pivot.rotation.x=Math.sin(e*1.15)*.95;arm.rotation.y=e*2.4}});
}

// 16) SELF-CONTROL PLANES — 自控小飞机：螺旋桨旋转，乘客可拉杆控制自己那架飞机的升降
{
  const cx=-18.0,cz=-11.1,p=group(scene,cx,0,cz);
  cyl(p,MAT_STONE,0,.16,0,2.3,.32);torusRing(p,'#ffd66b',0,.34,0,2.1,.06,'y',false);
  cyl(p,'#a9b6ea',0,2.2,0,.28,4.4);
  for(const y of [1.2,2.4,3.6])torusRing(p,'#ffd66b',0,y,0,.32,.055,'y',false);
  const hub=group(p,0,4.4,0);
  mesh(hub,new T.ConeGeometry(1.15,.85,24),stripeMat(['#ff7a7a','#fff6e0'],12),0,.42,0);sph(hub,MAT_GOLD,0,.92,0,.14,false);halo(hub,0,.92,0,1.8);
  const arms=[],cols=[coral,teal,gold,violet,'#7fc8f0','#ff9ad5'];
  for(let i=0;i<6;i++){const a=i*TAU/6,arm=group(hub);arm.rotation.y=-a;
    const sw=group(arm),col=cols[i];
    beam(sw,'#e9e2ff',v(0,-.08,0),v(2.5,-.08,0),.06);torusRing(sw,'#ffd66b',1.2,-.08,0,.1,.03,'x',false);
    const pl=group(sw,2.5,-.4,0);
    capsule(pl,col,0,0,0,.26,.62).rotation.x=Math.PI/2;
    sph(pl,col,0,.04,.44,.24,.22,.26);
    rbox(pl,cream,0,.06,0,1.02,.06,.28,.03,false);
    rbox(pl,col,0,.06,.1,1.02,.09,.12,.03,false);
    rbox(pl,cream,0,.3,-.5,.06,.3,.26,.02,false);
    rbox(pl,cream,0,.06,-.52,.5,.05,.18,.02,false);
    cyl(pl,MAT_IRON,0,.04,.66,.055,.14).rotation.x=Math.PI/2;
    const prop=group(pl,0,.04,.76);
    for(const s of [0,1]){const bl=mesh(prop,boxG,'#4a4458',0,0,0,.08,.9,.035,false);bl.rotation.z=s*Math.PI/2+.5}
    sph(prop,MAT_GOLD,0,0,.05,.07,false);
    for(const s of [-1,1])sph(pl,cyanG,s*.38,.1,.12,.055,false);
    rbox(pl,'#fff6e0',0,.2,-.06,.36,.12,.4,.06,false);
    arms.push({arm,sw,pl,prop,pa:0,i,col,seat:seatAt(pl,0,.2,0)})}
  regRide({root:p,name:'自控小飞机',short:'自控飞机',icon:'✈',col:'#ffcf7a',cx,cz,rr:3.9,gate:inward(cx,cz,5.5),exit:inward(cx,cz,4.9),duration:9,board:.8,seat:arms[0].seat,sit:true,yoff:0,drive:'plane',hint:'W/↑ 拉升 · S/↓ 俯冲，飞机自己会绕圈！',
    alignDock(){for(const a of arms)a.pa=0},
    tick(e,dt){hub.rotation.y=e*.7;
      for(const a of arms){
        if(a.i===0&&this.active){ // 玩家座机：拉杆升降（带一点惯性），机头随之俯仰
          a.pa=Math.max(-.62,Math.min(.62,a.pa+(planeInput.up*1.5-a.pa*1.1)*dt));
          a.sw.rotation.z=a.pa;a.pl.rotation.x=-a.pa*.55;
        }else{a.sw.rotation.z=Math.sin(e*1.6+a.i*1.1)*.28;a.pl.rotation.x=0}
        a.prop.rotation.z+=dt*26}}});
}

// 17) CHAIRLIFT — 空中缆车：双塔环形钢索，五张吊椅沿索道缓缓升降运行
{
  const cx=-17.7,cz=-20.7,p=group(scene,cx,0,cz);
  rbox(p,MAT_STONE,0,.13,0,4.4,.26,6.8,.5,false);
  // 两座钢架塔（远端高、站台端低）
  for(const [z,top] of [[-2.6,4.75],[1.2,4.2]]){for(const x of [-1.5,1.5])beam(p,'#8fa0d6',v(x,0,z),v(x*.55,top,z),.13);
    for(const xf of [-1,1])beam(p,'#7a8cc4',v(xf*1.05,1.9,z),v(xf*.5,top-.5,z),.05);
    cyl(p,MAT_GOLD,0,top+.1,z,.22,2.9,false).rotation.z=Math.PI/2;
    for(const x of [-1.62,1.62])torusRing(p,'#ffd66b',x,top+.1,z,.28,.06,'x',false);
    sph(p,bulb,0,top+.42,z,.1,false);halo(p,0,top+.42,z,1.2)}
  // 环形钢索（站台处降低便于上下）
  const curve=new T.CatmullRomCurve3([
    v(-1.6,4.4,-2.6),v(-.7,4.8,-3.45),v(.9,4.8,-3.45),v(1.7,4.2,-2.3),
    v(2.3,3.2,1.4),v(2.3,2.7,2.85),v(.5,2.7,3.45),v(-1.2,3.1,2.85),v(-1.7,3.6,1.0)
  ],true);
  mesh(p,new T.TubeGeometry(curve,200,.055,6,true),'#3f3a4c',0,0,0,1,1,1,false);
  // 站台：小平台 + 门楣 + 指示灯
  rbox(p,'#e8dcc4',0,1.15,2.85,2.6,.3,1.7,.16);rbox(p,'#d2c2a6',0,1.32,2.85,2.3,.06,1.4,.1,false);
  for(const x of [-1.1,1.1])for(const z of [2.15,3.55])cyl(p,MAT_BRASS,x,.6,z,.06,1.15);
  for(const x of [-1.1,1.1]){cyl(p,MAT_BRASS,x,2.4,3.45,.055,2.1);sph(p,glow('#ffd166',1.8),x,3.5,3.45,.12,false);halo(p,x,3.5,3.45,1.3)}
  rbox(p,'#ff9ab5',0,3.5,3.45,2.6,.28,.16,.07);rbox(p,'#fff6e0',0,3.5,3.53,1.8,.12,.02,.02,false);
  for(let i=0;i<6;i++)sph(p,i%2?bulb:cyanG,-1.0+i*.4,3.3,3.53,.05,false);
  // 吊椅 x5
  const chairs=[],cols=[coral,teal,gold,violet,'#7fc8f0'];
  for(let i=0;i<5;i++){const c=group(p);
    torusRing(c,MAT_IRON,0,0,0,.17,.055,'z',false);cyl(c,MAT_BRASS,0,.16,0,.03,.3,false);
    cyl(c,MAT_BRASS,0,-.5,0,.035,1.0,false);
    for(const z of [-.26,.26])beam(c,MAT_BRASS,v(0,-.95,z),v(0,-.2,z),.03);
    rbox(c,cols[i],0,-1.0,0,1.05,.13,.56,.08);
    rbox(c,cols[i],0,-.74,.26,1.05,.42,.09,.05);
    for(const x of [-.5,.5]){beam(c,MAT_BRASS,v(x,-.9,0),v(x,-.55,0),.03);beam(c,MAT_BRASS,v(x,-.9,.26),v(x,-.55,.26),.03);beam(c,MAT_BRASS,v(x,-.58,0),v(x,-.58,.26),.03)}
    for(const x of [-.52,.52])sph(c,cyanG,x,-.92,.1,.045,false);
    chairs.push({g:c,seat:seatAt(c,0,-.93,.02)})}
  regRide({root:p,name:'空中缆车',short:'缆车',icon:'❖',col:'#a8e0ff',cx,cz,rr:4.1,gate:inward(cx,cz,5.7),exit:inward(cx,cz,5.1),duration:9,board:.9,seat:chairs[0].seat,sit:true,yoff:0,boardPt:v(cx+2.2,0,cz+2.6),hint:'缆车缓缓升空，从空中俯瞰乐园！',
    alignDock(){const cur=wrap((this.phase||0)+elapsed/18),d=wrap(.56-cur);if(d>.05&&d<.94)this.phase=(this.phase||0)+d-.04},
    tick(e,dt){const base=(this.phase||0)+e/18;
      for(let i=0;i<chairs.length;i++){const t=wrap(base-i*.2),pt=curve.getPointAt(t);
        chairs[i].g.position.copy(pt);const tg=curve.getTangentAt(t);chairs[i].g.rotation.y=Math.atan2(tg.x,tg.z)}}});
}

// 18) TRAMPOLINE — 快乐弹跳床：网格弹面、弹簧、护栏灯柱
{
  const cx=-14.5,cz=-31.8,p=group(scene,cx,0,cz);
  cyl(p,MAT_STONE,0,.14,0,2.55,.28);torusRing(p,'#ffd66b',0,.3,0,2.38,.06,'y',false);
  for(let i=0;i<8;i++){const a=i*TAU/8;beam(p,'#e9edf7',v(Math.cos(a)*2.1,.2,Math.sin(a)*2.1),v(Math.cos(a)*2.34,.46,Math.sin(a)*2.34),.05);sph(p,MAT_GOLD,Math.cos(a)*2.1,.2,Math.sin(a)*2.1,.06,false)}
  const netTex=(()=>{const c=document.createElement('canvas');c.width=c.height=128;const g=c.getContext('2d');g.fillStyle='#3f4f7a';g.fillRect(0,0,128,128);
    g.strokeStyle='rgba(180,220,255,.42)';g.lineWidth=2;for(let i=0;i<=8;i++){g.beginPath();g.moveTo(i*16,0);g.lineTo(i*16,128);g.stroke();g.beginPath();g.moveTo(0,i*16);g.lineTo(128,i*16);g.stroke()}
    const t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;return t})();
  const matp=mesh(p,new T.CircleGeometry(1.94,40),new T.MeshStandardMaterial({map:netTex,roughness:.55,side:T.DoubleSide}),0,.46,0,1,1,1,false);matp.rotation.x=-Math.PI/2;
  torusRing(p,'#ff7a7a',0,.46,0,1.97,.1,'y',false);torusRing(p,glow('#8ff0ff',1.15),0,.46,0,2.07,.05,'y',false);for(let i=0;i<8;i++){const a=i*TAU/8+.2;beam(p,'#e9edf7',v(Math.cos(a)*1.98,.46,Math.sin(a)*1.98),v(Math.cos(a)*2.32,.46,Math.sin(a)*2.32),.035)}
  for(let i=0;i<18;i++){const a=i*TAU/18;beam(p,'#c9c9d9',v(Math.cos(a)*1.97,.46,Math.sin(a)*1.97),v(Math.cos(a)*2.2,.46,Math.sin(a)*2.2),.018)}
  for(let i=0;i<8;i++){const a=i*TAU/8+.2;cyl(p,'#ffd166',Math.cos(a)*2.32,1.68,Math.sin(a)*2.32,.05,2.5);sph(p,i%2?bulb:pinkG,Math.cos(a)*2.32,2.96,Math.sin(a)*2.32,.085,false);halo(p,Math.cos(a)*2.32,2.96,Math.sin(a)*2.32,1.0)}
  for(let i=0;i<8;i++){const a=i*TAU/8+.2,a2=(i+1)*TAU/8+.2;beam(p,'#ffd97a',v(Math.cos(a)*2.32,2.76,Math.sin(a)*2.32),v(Math.cos(a2)*2.32,2.76,Math.sin(a2)*2.32),.022)}
  const seat=group(p,0,.46,0);
  regRide({root:p,name:'快乐弹跳床',short:'弹跳床',icon:'⇅',col:'#8ff0ff',cx,cz,rr:2.9,gate:inward(cx,cz,4.5),exit:inward(cx,cz,3.9),duration:9,board:.8,seat,sit:false,yoff:0,hint:'蹦蹦跳跳，越跳越高！',
    tick(e,dt){seat.position.y=.46+Math.abs(Math.sin(e*3))*2.3}});
}

// 19) DISK-O — 旋转飞盘：半管弧形轨道、支撑架、灯饰圆盘
{
  const cx=-6.8,cz=-8.2,p=group(scene,cx,0,cz);
  rbox(p,MAT_STONE,0,.11,0,8.3,.22,3.9,.5,false);
  const yAt=x=>.62+Math.pow(x/3.6,2)*2.4;
  for(const z of [-1.28,1.28]){const pts=[];for(let i=0;i<=18;i++){const x=-3.6+i*.4;pts.push(v(x,yAt(x),z))}tube(p,glow('#ffd66b',.8),pts,.085,70,false,false)}
  for(let i=0;i<=24;i++){const x=-3.6+i*.3;const o=rbox(p,'#ff8aa8',x,yAt(x)+.02,0,.13,.1,2.64,.04,false);o.rotation.z=-Math.atan(2*(x/3.6)*2.4/3.6)}
  for(const x of [-3.3,-2.2,2.2,3.3])for(const z of [-1.1,1.1]){beam(p,'#b7a6d6',v(x,.22,z),v(x,yAt(x)-.04,z),.055);torusRing(p,'#ffd66b',x,.4,z,.11,.03,'y',false)}
  for(const x of [-3.3,3.3]){cyl(p,MAT_BRASS,x,.34,0,.07,.5);sph(p,glow('#ffd166',1.8),x,.62,0,.12,false);halo(p,x,.62,0,1.2)}
  const disc=group(p,0,1,0);
  cyl(disc,'#ff7a8a',0,0,0,1.6,.3);torusRing(disc,'#ffd66b',0,.16,0,1.62,.085,'y',false);torusRing(disc,'#fff6e0',0,-.14,0,1.5,.06,'y',false);
  cyl(disc,'#ffb1bd',0,.22,0,1.05,.08);
  for(let i=0;i<10;i++){const a=i*TAU/10;sph(disc,i%2?bulb:cyanG,Math.cos(a)*1.5,.1,Math.sin(a)*1.5,.08,false)}
  const cols=[coral,teal,gold,violet,'#7fc8f0','#ff9ad5'],seats=[];
  for(let i=0;i<6;i++){const a=i*TAU/6,s=seatAt(disc,Math.cos(a)*1.12,.35,Math.sin(a)*1.12);s.rotation.y=-a;
    rbox(s,cols[i],0,0,0,.5,.13,.46,.06);rbox(s,cols[i],-.22,.24,0,.1,.34,.46,.05);
    for(const z of [-.2,.2])beam(s,MAT_BRASS,v(.18,.05,z),v(.18,.28,z),.022);
    beam(s,MAT_BRASS,v(.18,.3,-.2),v(.18,.3,.2),.022);
    seats.push(s)}
  regRide({root:p,name:'旋转飞盘',short:'旋转飞盘',icon:'◔',col:'#ff8aa8',cx,cz,rr:5.4,gate:inward(cx,cz,7.0),exit:inward(cx,cz,6.4),duration:9,board:.8,seat:seats[0],sit:true,yoff:0,hint:'飞盘滑上滑下，转到停不下来！',
    tick(e,dt){const t=Math.sin(e*1.2);disc.position.set(t*3.3,.9+t*t*2.4,0);disc.rotation.y=e*2.4;disc.rotation.z=-t*.5}});
}

// 20) PARACHUTE TOWER — 跳伞塔：格构柱、条纹伞顶、吊椅
{
  const cx=1.3,cz=-16.2,p=group(scene,cx,0,cz);
  rbox(p,MAT_STONE,0,.15,0,4.2,.3,4.2,.5,false);rbox(p,'#c9d4f7',0,.34,0,3.0,.1,3.0,.3,false);
  cyl(p,'#9fb0e6',0,4.7,0,.3,9.0);
  for(let y=1.4;y<9;y+=1.5)torusRing(p,'#ffd66b',0,y,0,.34,.055,'y',false);
  for(let i=0;i<4;i++){const a=i*TAU/4+.42;beam(p,'#c9d4f7',v(Math.cos(a)*.3,8.9,Math.sin(a)*.3),v(Math.cos(a)*.62,10.0,Math.sin(a)*.62),.045);beam(p,'#c9d4f7',v(Math.cos(a)*.62,10.0,Math.sin(a)*.62),v(0,10.9,0),.035)}
  mesh(p,new T.ConeGeometry(1.3,1.4,24),stripeMat(['#ff7a7a','#fff6e0'],12),0,10.35,0);
  torusRing(p,'#ffd66b',0,9.7,0,1.28,.05,'y',false);
  cyl(p,MAT_GOLD,0,11.12,0,.07,.36);sph(p,glow('#ffe08a',1.6),0,11.38,0,.15,false);halo(p,0,11.38,0,2.0);
  const lift=group(p,0,3,0);
  mesh(lift,new T.ConeGeometry(2.12,1.0,28),stripeMat(['#ff7a7a','#fff6e0'],14),0,2.42,0);
  for(let i=0;i<18;i++){const a=i*TAU/18;sph(lift,i%2?'#ff7a7a':'#fff6e0',Math.cos(a)*2.08,2.0,Math.sin(a)*2.08,.1,.08,.1,false)}
  torusRing(lift,'#ffd66b',0,1.92,0,2.08,.07,'y',false);
  cyl(lift,'#e9edf7',0,1.4,0,.6,.9);torusRing(lift,'#ffd66b',0,.95,0,.64,.05,'y',false);
  const cols=[coral,teal,gold,violet,'#7fc8f0','#ff9ad5'],seats=[];
  for(let i=0;i<6;i++){const a=i*TAU/6,x=Math.cos(a)*1.6,z=Math.sin(a)*1.6;
    const s=seatAt(lift,x,.1,z);s.rotation.y=-a;
    rbox(s,cols[i],0,0,0,.58,.14,.54,.07);rbox(s,cols[i],-.26,.26,0,.1,.36,.54,.05);
    beam(s,MAT_BRASS,v(0,.1,0),v(-Math.cos(a)*.46-0,1.8,-Math.sin(a)*.46),.02);
    for(const zz of [-.22,.22])beam(s,MAT_BRASS,v(.24,.06,zz),v(.24,1.5,zz),.018);
    seats.push(s)}
  regRide({root:p,name:'跳伞塔',short:'跳伞塔',icon:'☂',col:'#ffcf7a',cx,cz,rr:3.0,gate:inward(cx,cz,4.6),exit:inward(cx,cz,4.0),duration:9,board:.8,seat:seats[0],sit:true,yoff:0,hint:'缓缓升空，再飘下来！',
    tick(e,dt){lift.position.y=2.4+Math.sin(e*.6)*2.2;lift.rotation.y=e*.35}});
}

// 21) GO-KART — 迷你卡丁车：柏油赛道、路肩、起跑拱门、四辆卡丁车
{
  const cx=20.1,cz=-16.5,p=group(scene,cx,0,cz);
  const curve=new T.CatmullRomCurve3([v(-4.4,0,-1.2),v(-2.6,0,-3.4),v(1,0,-3.8),v(3.8,0,-2.2),v(4.6,0,.6),v(2.4,0,3.2),v(-1.2,0,3.6),v(-4.2,0,2)],true);
  rbox(p,'#5a6080',0,.05,0,10.8,.14,8.8,.8,false);
  for(const d of [-1.25,1.25]){const pts=Array.from({length:90},(_,i)=>{const q=curve.getPointAt(i/90),t=curve.getTangentAt(i/90);return v(q.x-t.z*d,0,q.z+t.x*d)});mesh(p,new T.TubeGeometry(new T.CatmullRomCurve3(pts,true),120,.09,8,true),'#3f4562',0,.13,0,1,1,1,false)}
  {const pts=Array.from({length:80},(_,i)=>{const q=curve.getPointAt(i/80),t=curve.getTangentAt(i/80);return v(q.x-t.z*1.42,0,q.z+t.x*1.42)});
    for(let i=0;i<80;i++){const col=i%2?'#ff7a7a':'#fff6e0',q=pts[i],q2=pts[(i+1)%80],mm=q?curve.getPointAt(i/80):null;
      const m=mesh(p,boxG,col,(q.x+q2.x)/2,.16,(q.z+q2.z)/2,.42,.08,.3,false);m.rotation.y=Math.atan2(q2.x-q.x,q2.z-q.z)}}
  for(const t0 of [.12,.38,.62,.86]){const q=curve.getPointAt(t0),tg=curve.getTangentAt(t0),L=Math.hypot(tg.x,tg.z)||1,nx=tg.z/L,nz=-tg.x/L,s=1;
    for(const k of [1,-1]){const tx=q.x+nx*1.8*k,tz=q.z+nz*1.8*k;for(let j=0;j<3;j++)torusRing(p,j%2?'#2f3542':'#ff7a7a',tx,.18+j*.16,tz,.36,.15,'y',false)}}
  {const q=curve.getPointAt(0),tg=curve.getTangentAt(0);
    const arch=group(p,q.x,q?0:0,q.z);arch.rotation.y=Math.atan2(tg.x,tg.z);
    for(const s of [-1,1]){cyl(arch,'#e9edf7',s*1.7,1.0,0,.09,2.0);sph(arch,cyanG,s*1.7,2.05,0,.13,false)}
    rbox(arch,stripeMat(['#ff7a7a','#fff6e0'],8),0,2.1,0,3.7,.4,.14,.05);
    for(let i=0;i<9;i++)sph(arch,i%2?bulb:cyanG,-1.6+i*.4,1.86,.08,.06,false);}
  const cols=[coral,teal,gold,violet],cars=[];
  for(let i=0;i<4;i++){const c=group(p),col=cols[i];
    buildKart(c,col,i);
    cars.push({g:c,seat:seatAt(c,0,.42,0)})}
  regRide({root:p,name:'迷你卡丁车',short:'卡丁车',icon:'⬢',col:'#ff9a6b',cx,cz,rr:6.0,gate:inward(cx,cz,7.6),exit:inward(cx,cz,7.0),duration:9,board:.8,seat:cars[0].seat,sit:true,yoff:0,hint:'卡丁车冲呀，握紧方向盘！',
    tick(e,dt){const base=e*.13;cars.forEach((c,i)=>{const t=wrap(base-i*.04);c.g.position.copy(curve.getPointAt(t)).setY(.08);const tg=curve.getTangentAt(t);c.g.rotation.y=Math.atan2(tg.x,tg.z)})}});
}

// 22) SWAN BOATS — 天鹅游船：石池、涟漪、荷叶、三只天鹅船
{
  const cx=24.3,cz=-28.6,p=group(scene,cx,0,cz);
  cyl(p,MAT_STONE,0,.12,0,3.95,.24);torusRing(p,'#e9dcc0',0,.26,0,3.72,.16,'y',false);
  const water=mesh(p,new T.CylinderGeometry(3.56,3.56,.08,56),makeWaterMat('#e0f6ff',3.0,.021),0,.2,0,1,1,1,false);
  torusRing(p,'#e9dcc0',0,.25,0,3.5,.12,'y',false);torusRing(p,'#fff6e0',0,.29,0,3.3,.05,'y',false);
  torusRing(p,'#bfe9ff',0,.245,0,2.4,.03,'y',false);torusRing(p,'#bfe9ff',0,.245,0,1.4,.03,'y',false);
  for(let i=0;i<8;i++){const a=i*TAU/8+.4,r=2.7+(i%2)*.5;cyl(p,i%3?'#4fae62':'#3f9a55',Math.cos(a)*r,.25,Math.sin(a)*r,.25,.03,false);
    if(i%2===0)sph(p,i%3?'#ff9ad5':'#fff6e0',Math.cos(a)*r+.09,.31,Math.sin(a)*r,.075,.05,.075,false)}
  for(let i=0;i<5;i++){const a=i*TAU/5+1.1;mesh(p,new T.ConeGeometry(.07,.4,6),'#5fae6e',Math.cos(a)*3.2,.42,Math.sin(a)*3.2)}
  const curve=new T.CatmullRomCurve3([v(-2,0,0),v(0,0,-2),v(2,0,0),v(0,0,2)],true);
  const boats=[];
  for(let i=0;i<3;i++){const b=group(p);
    sph(b,cream,0,.5,0,.5,.32,.72);sph(b,'#f2e9d2',0,.34,-.1,.44,.22,.62);
    sph(b,cream,0,.8,.28,.25,.32,.22);
    tube(b,cream,[v(0,.62,.4),v(0,.94,.5),v(0,1.16,.42),v(0,1.24,.3)],.1,22,false);
    sph(b,cream,0,1.28,.27,.15,.14,.17);
    mesh(b,new T.ConeGeometry(.07,.22,10),'#ff9a3d',0,1.24,.44).rotation.x=Math.PI/2;
    sph(b,'#1b1412',-.06,1.32,.36,.022,false);sph(b,'#1b1412',.06,1.32,.36,.022,false);
    for(const s of [-1,1]){const w=mesh(b,new T.SphereGeometry(.22,.3,.42,16,12),'#f8f0da',s*.34,.64,-.06);w.rotation.z=s*.35}
    mesh(b,new T.ConeGeometry(.16,.34,10),cream,0,.66,-.62).rotation.x=-1.0;
    rbox(b,'#ffd66b',0,.74,-.26,.4,.08,.5,.06,false);
    const s=seatAt(b,0,.7,-.1);boats.push({g:b,seat:s})}
  regRide({root:p,name:'天鹅游船',short:'游船',icon:'⛵',col:'#7fd0ff',cx,cz,rr:3.8,gate:inward(cx,cz,5.4),exit:inward(cx,cz,4.8),duration:9,board:.8,seat:boats[0].seat,sit:true,yoff:0,hint:'划着小船在湖面兜风！',
    tick(e,dt){boats.forEach((b,i)=>{const t=wrap(e*.07+i/3);b.g.position.copy(curve.getPointAt(t)).setY(.24);const tg=curve.getTangentAt(t);b.g.rotation.y=Math.atan2(tg.x,tg.z);b.g.rotation.z=Math.sin(e*1.6+i)*.04})}});
}

// 23) BOUNCY CASTLE — 充气城堡：圆角气垫墙、四角塔楼、拱门
{
  const cx=9.0,cz=-11.2,p=group(scene,cx,0,cz);
  rbox(p,'#ffd9e4',0,.16,0,5.2,.3,5.2,.4,false);
  rbox(p,'#ffeef4',0,.32,0,4.5,.06,4.5,.3,false);
  const tc=['#ff7a9c','#ffd166','#35c9b5','#b08cff'];
  let ti=0;
  for(const sx of [-1,1])for(const sz of [-1,1]){const x=sx*2.05,z=sz*2.05,c=tc[ti++%4];
    capsule(p,c,x,1.28,z,.4,2.1);
    torusRing(p,'#fff6e0',x,2.18,z,.36,.07,'y',false);
    mesh(p,new T.ConeGeometry(.62,.86,14),c,x,2.95,z);torusRing(p,'#ffd66b',x,2.55,z,.46,.05,'y',false);
    cyl(p,'#fff6e0',x,3.42,z,.025,.5);mesh(p,new T.ConeGeometry(.14,.3,8),'#ff7a9c',x+.1,3.6,z).rotation.z=-Math.PI/2}
  // 四面气垫墙（+x 侧留门）
  function wall(x0,z0,x1,z1,c){const len=Math.hypot(x1-x0,z1-z0),mx=(x0+x1)/2,mz=(z0+z1)/2;
    const w=capsule(p,c,mx,.78,mz,.24,len);
    w.quaternion.setFromUnitVectors(v(0,1,0),v(x1-x0,0,z1-z0).normalize());
    const w2=capsule(p,'#fff6e0',mx,1.3,mz,.16,len*.94);w2.quaternion.copy(w.quaternion)}
  wall(-2.05,-2.05,2.05,-2.05,'#ff7a9c');wall(-2.05,2.05,-.75,2.05,'#35c9b5');wall(.75,2.05,2.05,2.05,'#35c9b5');
  wall(-2.05,-2.05,-2.05,2.05,'#ffd166');wall(2.05,-2.05,2.05,-.8,'#b08cff');wall(2.05,.8,2.05,2.05,'#b08cff');
  // 拱门
  const arch=mesh(p,new T.TorusGeometry(.85,.2,10,28,Math.PI),'#ff9ab5',2.05,1.1,0);arch.rotation.y=Math.PI/2;
  for(let i=0;i<4;i++)sph(p,i%2?bulb:glow('#ff9ad5',1.5),2.05,.36+i*.24*(i%2?1:-1)+.2,i%2?.7:-.7,.06,false);
  const seat=group(p,0,.56,0);
  regRide({root:p,name:'充气城堡',short:'充气城堡',icon:'⌂',col:'#ffb3c8',cx,cz,rr:3.2,gate:inward(cx,cz,4.8),exit:inward(cx,cz,4.2),duration:9,board:.8,seat,sit:false,yoff:0,hint:'在充气城堡里蹦蹦跳！',
    tick(e,dt){seat.position.y=.56+Math.abs(Math.sin(e*3.2))*1.1}});
}

// 24) STAR STORM — 星际风暴：倾斜旋转环、六只火箭舱
{
  const cx=20.0,cz=-4.3,p=group(scene,cx,0,cz);
  cyl(p,MAT_STONE,0,.15,0,2.3,.3);torusRing(p,'#ffd66b',0,.32,0,2.1,.06,'y',false);
  cyl(p,'#a9b6ea',0,1.6,0,.36,3.2);
  for(let i=0;i<5;i++){const a=i*TAU/5;beam(p,'#c9d4f7',v(Math.cos(a)*.36,.3,Math.sin(a)*.36),v(Math.cos(a)*1.2,.9,Math.sin(a)*1.2),.05)}
  const hub=group(p,0,3.2,0);
  cyl(hub,'#ffd66b',0,-.1,0,.6,.5);torusRing(hub,'#ff9a9a',0,.2,0,.62,.06,'y',false);
  mesh(hub,new T.ConeGeometry(1.1,.9,24),stripeMat(['#b08cff','#fff6e0'],10),0,.55,0);sph(hub,MAT_GOLD,0,.98,0,.15,false);halo(hub,0,.98,0,1.8);
  const ring=group(hub,0,-.05,0);
  torusRing(ring,'#ffd66b',0,0,0,1.25,.07,'y',false);
  const arms=[],cols=[coral,teal,gold,violet,'#7fc8f0','#ff9ad5'];
  for(let i=0;i<6;i++){const a=i*TAU/6,arm=group(ring,Math.cos(a)*1.25,0,Math.sin(a)*1.25);arm.rotation.y=-a;
    beam(arm,'#dfe6ff',v(0,0,0),v(1.15,0,0),.055);
    const pod=group(arm,1.25,-.3,0),col=cols[i];
    capsule(pod,col,0,0,0,.27,.46).rotation.x=Math.PI/2;
    mesh(pod,new T.ConeGeometry(.16,.3,12),col,0,0,.36);
    sph(pod,glow('#ffe08a',1.4),0,0,.46,.08,false);
    for(const s of [-1,1]){mesh(pod,new T.ConeGeometry(.14,.34,8),'#ffd66b',s*.24,-.06,-.26).rotation.z=s*.5}
    cyl(pod,MAT_IRON,0,-.3,0,.14,.12).rotation.x=Math.PI/2;sph(pod,glow('#8ff0ff',1.6),0,-.34,0,.11,false);
    for(const z of [-.14,.14])sph(pod,cyanG,.24,.06,z,.045,false);
    arms.push({arm,pod,seat:seatAt(pod,0,.22,0)})}
  regRide({root:p,name:'星际风暴',short:'星际风暴',icon:'✹',col:'#c8a6ff',cx,cz,rr:3.2,gate:inward(cx,cz,4.8),exit:inward(cx,cz,4.2),duration:9,board:.8,seat:arms[0].seat,sit:true,yoff:0,hint:'星际风暴转起来，抓紧扶手！',
    tick(e,dt){hub.rotation.y=e*.9;ring.rotation.z=Math.sin(e*.9)*.26;ring.rotation.x=Math.cos(e*.9)*.2}});
}

// ===== 25–54) 30 个新设施 =====
// 25) 迷你过山车 — 椭圆小山丘轨道，四节小车厢循环
{
  const cx=45.7,cz=7.0,p=group(scene,cx,0,cz);
  const curve=new T.CatmullRomCurve3([v(-3.3,.6,-1.5),v(-1.6,1.4,-2.0),v(1.4,1.5,-2.0),v(3.3,.6,-1.4),v(3.4,.55,1.2),v(1.4,1.2,2.0),v(-1.6,1.2,2.0),v(-3.4,.55,1.2)],true);
  rbox(p,'#d9c9ad',0,.14,0,8.2,.28,5.6,.5,false);
  for(const d of [-.26,.26]){const pts=[];for(let i=0;i<90;i++){const t=i/90,q=curve.getPointAt(t),g=curve.getTangentAt(t),L=Math.hypot(g.x,g.z)||1;pts.push(v(q.x+g.z/L*d,q.y+.05,q.z-g.x/L*d))}
    mesh(p,new T.TubeGeometry(new T.CatmullRomCurve3(pts,true),120,.055,7,true),d>0?glow('#ffe08a',.8):glow('#ff8a8a',.8),0,0,0,1,1,1,false)}
  for(let i=0;i<14;i++){const t=i/14,q=curve.getPointAt(t);if(q.y>.8)beam(p,'#b7a6d6',v(q.x,0,q.z),v(q.x,q.y,q.z),.05)}
  for(let i=0;i<9;i++){const t=i/9,q=curve.getPointAt(t),g=curve.getTangentAt(t),o=mesh(p,boxG,'#c9b49c',q.x,q.y,q.z,.62,.05,.1,false);o.rotation.y=Math.atan2(g.x,g.z)}
  const cars=[],cols=['#ff7a7a','#ffd166','#49c9b8','#b492f5'];
  for(let i=0;i<4;i++){const c=group(p);rbox(c,cols[i],0,.16,0,.62,.16,.52,.12);rbox(c,cols[i],0,.32,-.22,.58,.26,.07,.04);
    rbox(c,'#fff6e0',0,.26,0,.3,.08,.3,.03,false);sph(c,bulb,0,.42,.2,.05,false);cars.push({g:c,seat:seatAt(c,0,.3,0)})}
  regRide({root:p,name:'迷你过山车',short:'小过山车',icon:'⛭',col:'#ffb36b',cx,cz,rr:5.0,gate:inward(cx,cz,6.5),exit:inward(cx,cz,5.9),duration:9,board:.8,seat:cars[0].seat,sit:true,yoff:0,hint:'小车出发啦，抓紧扶手！',
    alignDock(){const cur=wrap((this.phase||0)+elapsed*.17);if(cur>.05)this.phase=(this.phase||0)-cur+.04},
    tick(e,dt){const base=(this.phase||0)+e*.17;for(let i=0;i<4;i++){const t=wrap(base-i*.06),q=curve.getPointAt(t),g=curve.getTangentAt(t);cars[i].g.position.set(q.x,q.y-.05,q.z);cars[i].g.rotation.set(0,Math.atan2(g.x,g.z),0)}}});
}

// 26) 太空梭 — 两端高、中间低的 V 形轨道，滑车来回穿梭
{
  const cx=49.2,cz=19.2,p=group(scene,cx,0,cz);
  rbox(p,'#c9d4f7',0,.14,0,8.0,.28,2.6,.4,false);
  for(const z of [-.6,.6]){beam(p,'#7fc8f0',v(-3.4,2.7,z),v(0,.55,z),.08);beam(p,'#7fc8f0',v(0,.55,z),v(3.4,2.7,z),.08)}
  for(const x of [-3.3,-1.7,1.7,3.3]){const y=.6+2.1*Math.abs(x)/3.4;for(const z of [-.6,.6])beam(p,'#9fb0e6',v(x,0,z),v(x,y,z),.06);sph(p,bulb,x,y+.1,.9,.07,false)}
  for(const x of [-3.5,3.5]){cyl(p,MAT_BRASS,x,2.75,0,.16,.9).rotation.x=Math.PI/2;sph(p,glow('#ffd166',1.6),x,3.05,0,.13,false)}
  const car=group(p),cols=['#ff8a8a','#ffd166','#49c9b8'];
  rbox(car,'#e9edf7',0,.16,0,.62,.16,1.5,.14);rbox(car,'#ff7a7a',0,.3,.64,.5,.3,.14,.06);rbox(car,'#ff7a7a',0,.3,-.64,.5,.3,.14,.06);
  for(let i=0;i<3;i++){const z=-.45+i*.45;rbox(car,cols[i],0,.3,z,.5,.16,.36,.06);rbox(car,cols[i],0,.46,z-.16,.5,.26,.07,.04);sph(car,bulb,0,.6,z-.18,.05,false)}
  const seat=seatAt(car,0,.36,0);
  regRide({root:p,name:'太空梭',short:'太空梭',icon:'⊛',col:'#7fd0ff',cx,cz,rr:4.4,gate:inward(cx,cz,5.9),exit:inward(cx,cz,5.3),duration:9,board:.8,seat,sit:true,yoff:0,hint:'太空梭冲上斜坡又滑回来啦！',
    tick(e,dt){const u=.5-.5*Math.cos(e*.9),x=-3.1+6.2*u,y=.75+1.95*Math.abs(x)/3.4;car.position.set(x,y,0);car.rotation.z=-Math.sign(x)*.32}});
}

// 27) 跳跳蛙 — 小青蛙一蹦一蹦往上跳
{
  const cx=48.1,cz=30.7,p=group(scene,cx,0,cz);
  cyl(p,MAT_STONE,0,.14,0,2.1,.28);torusRing(p,'#ffd66b',0,.3,0,1.9,.06,'y',false);
  cyl(p,'#7fbf6a',0,2.6,0,.17,5.2);mesh(p,new T.ConeGeometry(.5,.6,14),'#5fae52',0,5.4,0);sph(p,bulb,0,5.8,0,.12,false);halo(p,0,5.8,0,1.6);
  const lift=group(p,0,.5,0),cols=['#7fcf68','#ffd166','#49c9b8','#ff9ad5'];
  for(let i=0;i<4;i++){const a=i*TAU/4,s=group(lift,Math.cos(a)*.85,0,Math.sin(a)*.85);s.rotation.y=-a;
    sph(s,cols[i],0,.22,0,.34,.28,.42);sph(s,cols[i],0,.42,.28,.22,.2,.22);
    for(const x of [-.12,.12]){sph(s,'#fff',x,.55,.38,.075,false);sph(s,'#1b1412',x,.56,.44,.035,false)}
    rbox(s,'#fff6e0',0,.36,0,.34,.06,.36,.03,false)}
  const seat=seatAt(lift,Math.cos(0)*.85,.32,Math.sin(0)*.85);
  regRide({root:p,name:'跳跳蛙',short:'跳跳蛙',icon:'●',col:'#7fcf68',cx,cz,rr:2.6,gate:inward(cx,cz,4.1),exit:inward(cx,cz,3.5),duration:9,board:.8,seat,sit:true,yoff:0,hint:'小青蛙一蹦一蹦！',
    tick(e,dt){lift.rotation.y=e*.45;const ph=e*2.1;lift.position.y=.5+Math.max(0,Math.sin(ph))*2.3}});
}

// 28) 迷你摩天轮 — 六舱小摩天轮
{
  const cx=33.7,cz=33.1,p=group(scene,cx,0,cz),R=3.0,hub=4.5,rotor=group(p,0,hub,0),cabs=[];
  rbox(p,'#e8dcc4',0,.2,0,5.4,.4,3.0,.24);
  for(const z of [-.6,.6])for(const x of [-1.9,1.9])beam(p,'#c14f4b',v(x,.4,z),v(0,hub,z),.12);
  cyl(p,MAT_BRASS,0,hub,0,.34,1.6,false).rotation.x=Math.PI/2;
  for(const z of [-.5,.5]){mesh(rotor,ringG,MAT_GOLD,0,0,z,R,R,R);mesh(rotor,ringG,'#ff8a8a',0,0,z,R-.22,R-.22,1,false)}
  for(let i=0;i<6;i++){const a=i*TAU/6,x=R*Math.sin(a),y=-R*Math.cos(a);beam(rotor,'#d8c08a',v(0,0,0),v(x,y,0),.04);
    const cb=group(rotor,x,y,0);sph(cb,bulb,x*0+0,y*0-.62,0,.02,false);
    rbox(cb,['#ff8a8a','#49c9b8','#ffd166','#b492f5','#7fc8f0','#ff9ad5'][i],0,-.52,0,.96,.46,.82,.2);
    rbox(cb,'#fff6e0',0,-.22,0,1.04,.1,.9,.08);
    for(const s of [-1,1])sph(cb,s*.42,-.36,.42,.06,false);cabs.push([cb,seatAt(cb,0,-.34,.02)])}
  for(let i=0;i<24;i++){const a=i*TAU/24;sph(rotor,i%2?bulb:cyanG,Math.sin(a)*R,Math.cos(a)*R,.62,.06,false)}
  regRide({root:p,name:'迷你摩天轮',short:'迷你摩天轮',icon:'◎',col:'#ffd185',cx,cz,rr:4.4,gate:inward(cx,cz,5.9),exit:inward(cx,cz,5.3),duration:10,board:1,seat:cabs[0][1],sit:true,yoff:-.05,hint:'小摩天轮慢慢转！',
    tick(e,dt){rotor.rotation.z+=dt*.24;for(const [c] of cabs)c.rotation.z=-rotor.rotation.z}});
}

// 29) 太空火箭 — 五枚小火箭绕塔旋转升降
{
  const cx=29.5,cz=43.9,p=group(scene,cx,0,cz);
  cyl(p,MAT_STONE,0,.14,0,1.9,.28);torusRing(p,'#ffd66b',0,.3,0,1.7,.055,'y',false);
  cyl(p,'#a9b6ea',0,2.6,0,.24,5.2);for(const y of [1.5,2.8,4.1])torusRing(p,'#ffd66b',0,y,0,.28,.05,'y',false);
  const hub=group(p,0,5.2,0);mesh(hub,new T.ConeGeometry(.9,.7,20),stripeMat(['#b08cff','#fff6e0'],10),0,.35,0);sph(hub,bulb,0,.8,0,.12,false);
  const arms=[],cols=['#ff7a7a','#ffd166','#49c9b8','#b492f5','#7fc8f0'];
  for(let i=0;i<5;i++){const a=i*TAU/5,arm=group(hub);arm.rotation.y=-a;const sw=group(arm);
    beam(sw,'#dfe6ff',v(0,-.05,0),v(1.9,-.05,0),.05);
    const rk=group(sw,1.95,0,0),c=cols[i];
    mesh(rk,new T.CylinderGeometry(.3,.34,.9,16),c,0,-.1,0);mesh(rk,new T.ConeGeometry(.3,.55,16),c,0,.62,0);
    for(const s of [-1,1]){mesh(rk,new T.ConeGeometry(.16,.34,8),'#ffd66b',s*.3,-.42,0).rotation.z=s*.5}
    torusRing(rk,'#fff6e0',0,.24,0,.305,.03,'y',false);sph(rk,'#bfeaff',0,.2,.3,.1,.12,.06,false);
    mesh(rk,new T.ConeGeometry(.16,.34,10),glow('#ffb14d',1.8),0,-.66,0).rotation.x=Math.PI;sph(rk,glow('#ffe08a',1.8),0,-.9,0,.1,false);
    arms.push({sw,rk,seat:seatAt(rk,0,.0,0),i})}
  regRide({root:p,name:'太空火箭',short:'太空火箭',icon:'▲',col:'#c8a6ff',cx,cz,rr:3.4,gate:inward(cx,cz,4.9),exit:inward(cx,cz,4.3),duration:9,board:.8,seat:arms[0].seat,sit:true,yoff:0,hint:'小火箭点火升空！',
    tick(e,dt){hub.rotation.y=e*.75;for(const a of arms)a.sw.rotation.z=Math.sin(e*1.7+a.i*1.25)*.3}});
}

// 30) 转转桶 — 圆台上的啤酒桶反向自转
{
  const cx=21.5,cz=54.1,p=group(scene,cx,0,cz),plat=group(p,0,.2,0);
  cyl(p,MAT_STONE,0,.12,0,3.2,.24);torusRing(p,'#ffd66b',0,.26,0,3.05,.06,'y',false);
  cyl(plat,'#c98f5f',0,.04,0,2.9,.12);cyl(plat,'#ffd66b',0,.12,0,2.95,.05);
  for(let i=0;i<16;i++){const a=i*TAU/16;sph(plat,i%2?bulb:pinkG,Math.cos(a)*2.88,.14,Math.sin(a)*2.88,.06,false)}
  const tubs=[];for(let i=0;i<5;i++){const a=i*TAU/5,g=group(plat,Math.cos(a)*1.65,0,Math.sin(a)*1.65),t=group(g);
    const c=['#b5651d','#a0522d','#c47a3a','#9a5b2a','#b86f30'][i];
    mesh(t,new T.CylinderGeometry(.66,.6,.9,20),c,0,.5,0);
    for(const y of [.12,.5,.88])torusRing(t,MAT_IRON,0,y,0,.63,.045,'y',false);
    torusRing(t,MAT_BRASS,0,.5,0,.64,.03,'y',false);
    cyl(t,'#fff6e0',0,.98,0,.6,.06,false);cyl(t,MAT_BRASS,0,1.03,0,.1,.08,false);
    const seat=seatAt(t,0,.92,0);tubs.push({t,seat,a})}
  regRide({root:p,name:'转转桶',short:'转转桶',icon:'⬢',col:'#ffb36b',cx,cz,rr:3.8,gate:inward(cx,cz,5.3),exit:inward(cx,cz,4.7),duration:8,board:.8,seat:tubs[0].seat,sit:true,yoff:0,hint:'坐在木桶里转圈圈！',
    tick(e,dt){plat.rotation.y+=dt*.4;for(const t of tubs){t.t.rotation.y-=dt*1.1;t.t.rotation.z=Math.sin(e*1.5+t.a)*.05}}});
}

// 31) 摆摆龙 — 龙形小船左右摆荡
{
  const cx=8.2,cz=46.5,p=group(scene,cx,0,cz),pivot=group(p,0,3.4,0);
  rbox(p,MAT_STONE,0,.13,0,5.6,.26,2.8,.35,false);
  for(const z of [-.5,.5])for(const x of [-1.9,1.9])beam(p,'#b5455a',v(x,.26,z),v(0,3.4,z),.14);
  for(const z of [-.5,.5])beam(p,'#9b3a4c',v(-1.0,1.8,z),v(1.0,1.8,z),.06);
  cyl(p,MAT_GOLD,0,3.4,0,.24,1.4,false).rotation.x=Math.PI/2;halo(p,0,3.4,0,1.8);
  const boat=group(pivot);
  for(let i=-2;i<=2;i++){const w=1.2-.12*Math.abs(i);rbox(boat,'#3fae6e',i*.52,-.3,0,.5,.3,.9,.12);rbox(boat,'#ffd166',i*.52,-.12,0,.5,.1,.86,.06)}
  // 龙头与龙尾
  const hd=group(boat,1.55,.05,0);sph(hd,'#3fae6e',0,.18,0,.3,.3,.34);mesh(hd,new T.ConeGeometry(.2,.42,10),'#3fae6e',0,.32,.28).rotation.x=.7;
  for(const z of [-.14,.14]){sph(hd,'#fff',0,.34,z,.075,false);sph(hd,'#1b1412',0,.36,z*1.1+.02,.035,false)}
  for(let k=0;k<4;k++)box(hd,'#ffd166',-.1-.1*k,.5-.03*k,0,.12,.3,.24,.04);
  mesh(boat,new T.ConeGeometry(.16,.6,10),'#3fae6e',-1.55,.12,0).rotation.z=Math.PI/2;
  rbox(boat,'#ff7a7a',0,-.1,0,1.6,.08,.74,.06,false);
  const seat=seatAt(boat,0,-.16,.2);
  regRide({root:p,name:'摆摆龙',short:'摆摆龙',icon:'✿',col:'#ffd166',cx,cz,rr:4.0,gate:inward(cx,cz,5.6),exit:inward(cx,cz,5.0),duration:9,board:.8,seat,sit:true,yoff:0,hint:'小龙船摆起来啦！',
    tick(e,dt){pivot.rotation.z=Math.sin(e*1.7)*.78}});
}

// 32) 小蜜蜂 — 六只小蜜蜂绕花心飞舞
{
  const cx=-2.9,cz=52.7,p=group(scene,cx,0,cz);
  cyl(p,MAT_STONE,0,.14,0,1.9,.28);torusRing(p,'#ffd66b',0,.3,0,1.7,.055,'y',false);
  cyl(p,'#7fcf68',0,2.4,0,.22,4.8);for(const y of [1.4,2.6,3.8])torusRing(p,'#ffe08a',0,y,0,.26,.05,'y',false);
  const hub=group(p,0,4.8,0);sph(hub,'#ffd166',0,.3,0,.55,.35,.55);for(let i=0;i<5;i++){const a=i*TAU/5;sph(hub,'#ff9ad5',Math.cos(a)*.52,.46,Math.sin(a)*.52,.2,.12,.2,false)}
  const arms=[],cols=['#ffd166','#ffb14d','#ffe08a','#ffc85c','#ffd97a','#ffbe6b'];
  for(let i=0;i<6;i++){const a=i*TAU/6,arm=group(hub);arm.rotation.y=-a;const sw=group(arm);
    beam(sw,'#e9e2ff',v(0,0,0),v(1.95,0,0),.045);torusRing(sw,MAT_BRASS,1.95,0,0,.08,.03,'y',false);
    const bee=group(sw,1.95,-.45,0);
    sph(bee,cols[i],0,0,0,.3,.26,.4);for(const x of [-.1,.1])torusRing(bee,'#3a2f24',x,0,0,.27,.04,'x',false);
    sph(bee,'#3a2f24',0,.06,.36,.2,.18,.18);for(const s of [-1,1])sph(bee,'#fff',s*.11,.14,.48,.06,false);
    for(const s of [-1,1]){const w=mesh(bee,new T.SphereGeometry(.22,.1,.34,12,8),'#ffffff',s*.2,.26,0);w.rotation.z=s*.35;w.material.transparent=true;w.material.opacity=.8}
    arms.push({sw,bee,seat:seatAt(bee,0,.2,-.02),i})}
  regRide({root:p,name:'小蜜蜂',short:'小蜜蜂',icon:'✎',col:'#ffd166',cx,cz,rr:3.2,gate:inward(cx,cz,4.7),exit:inward(cx,cz,4.1),duration:9,board:.8,seat:arms[0].seat,sit:true,yoff:0,hint:'小蜜蜂嗡嗡嗡，飞到花丛中！',
    tick(e,dt){hub.rotation.y=e*.8;for(const a of arms)a.sw.rotation.z=Math.sin(e*1.9+a.i*1.05)*.26}});
}

// 33) 飞天扫帚 — 六把魔法扫帚载人旋转起伏
{
  const cx=-15.4,cz=56.8,p=group(scene,cx,0,cz);
  cyl(p,MAT_STONE,0,.14,0,1.9,.28);torusRing(p,'#ffd66b',0,.3,0,1.7,.055,'y',false);
  cyl(p,'#8f7ab5',0,2.0,0,.22,4.0);mesh(p,new T.ConeGeometry(.6,.7,16),'#ffd166',0,4.35,0);sph(p,glow('#ffe08a',1.8),0,4.85,0,.2,false);halo(p,0,4.85,0,2.0);
  const top=group(p,0,4.0,0),br=[],cols=['#ff7a7a','#35c9b5','#ffd166','#b08cff','#7fc8f0','#ff9ad5'];
  for(let i=0;i<6;i++){const a=i*TAU/6,arm=group(top);arm.rotation.y=-a;
    const sw=group(arm);cyl(sw,MAT_BRASS,1.7,0,0,.035,.5,false);
    const b=group(sw,1.85,-.5,0);b.rotation.y=Math.PI/2;
    cyl(b,MAT_WOOD,0,.02,0,.05,1.5,false);box(b,'#ffd166',0,.02,-.95,.14,.4,.36).rotation.x=Math.PI;
    for(let k=0;k<7;k++)box(b,'#e8c86a',(k-3)*.045,0,-1.2,.03,.34,.05,false).rotation.x=Math.PI;
    torusRing(b,cols[i],0,.02,.55,.1,.035,'y',false);
    br.push({sw,b,seat:seatAt(b,0,.15,0),i})}
  regRide({root:p,name:'飞天扫帚',short:'飞天扫帚',icon:'✎',col:'#c8a6ff',cx,cz,rr:3.2,gate:inward(cx,cz,4.7),exit:inward(cx,cz,4.1),duration:9,board:.8,seat:br[0].seat,sit:true,yoff:0,hint:'骑上飞天扫帚，起飞喽！',
    tick(e,dt){top.rotation.y+=dt*.6;for(const b of br){b.sw.rotation.z=Math.sin(e*1.8+b.i*1.1)*.3;b.sw.rotation.x=Math.sin(e*2.4+b.i)*.12}}});
}

// 34) 滑索飞人 — 两塔之间的钢索，吊椅来回滑行
{
  const cx=-20.6,cz=42.7,p=group(scene,cx,0,cz);
  rbox(p,'#d9c9ad',0,.12,0,10.2,.24,3.2,.5,false);
  for(const [x,h] of [[-4.3,4.9],[4.3,4.1]]){for(const z of [-.7,.7])beam(p,'#8fa0d6',v(x,0,z),v(x,h,z),.13);
    beam(p,'#7a8cc4',v(x-1.0,0,0),v(x,h,0),.06);beam(p,'#7a8cc4',v(x+1.0,0,0),v(x,h,0),.06);
    cyl(p,MAT_GOLD,x,h+.02,0,.2,1.6,false).rotation.x=Math.PI/2;sph(p,cyanG,x,h+.34,0,.11,false);halo(p,x,h+.34,0,1.4)}
  mesh(p,new T.TubeGeometry(new T.CatmullRomCurve3([v(-4.3,4.7,0),v(-2,4.25,0),v(0,4.12,0),v(2,4.0,0),v(4.3,3.9,0)]),40,.04,6,false),'#3f3a4c',0,0,0,1,1,1,false);
  for(const x of [-2.4,2.4]){cyl(p,'#e9edf7',x,2.2,0,.08,4.2);torusRing(p,'#ffd66b',x,1.2,0,.2,.05,'y',false)}
  const chair=group(p);
  torusRing(chair,MAT_IRON,0,0,0,.17,.055,'z',false);
  beam(chair,MAT_BRASS,v(0,-.05,0),v(0,-1.3,0),.035);
  rbox(chair,'#ff7a7a',0,-1.42,0,.9,.13,.56,.08);rbox(chair,'#ff7a7a',0,-1.16,.26,.9,.42,.09,.05);
  for(const x of [-.42,.42]){beam(chair,MAT_BRASS,v(x,-1.3,0),v(x,-.95,0),.028);beam(chair,MAT_BRASS,v(x,-1.3,.26),v(x,-.95,.26),.028);beam(chair,MAT_BRASS,v(x,-1.0,0),v(x,-1.0,.26),.028)}
  const seat=seatAt(chair,0,-1.35,.02);
  regRide({root:p,name:'滑索飞人',short:'滑索飞人',icon:'☄',col:'#8fe0ff',cx,cz,rr:5.2,gate:inward(cx,cz,6.7),exit:inward(cx,cz,6.1),duration:9,board:.8,seat,sit:true,yoff:0,hint:'抓紧吊椅，滑索飞过去！',
    tick(e,dt){const u=.5-.5*Math.cos(e*.62),x=-4.1+8.2*u,sag=4.7-(u)*.8-Math.sin(u*Math.PI)*.35;
      chair.position.set(x,sag,0);chair.rotation.z=Math.sin(e*.62)*.22}});
}

// 35) 疯狂巴士 — 会倾斜旋转的巴士
{
  const cx=-32.7,cz=41.4,p=group(scene,cx,0,cz),rot=group(p,0,.3,0);
  cyl(p,MAT_STONE,0,.14,0,3.7,.28);torusRing(p,'#ffd66b',0,.3,0,3.55,.06,'y',false);
  const bus=group(rot,0,.6,0);
  rbox(bus,'#ffd166',0,.5,0,2.9,.9,1.25,.22);rbox(bus,'#fff6e0',0,1.02,0,2.7,.16,1.05,.1,false);
  for(let i=0;i<4;i++){rbox(bus,'#9fd8ff',.9-i*.6,.56,.63,.44,.4,.04,.03,false);rbox(bus,'#9fd8ff',.9-i*.6,.56,-.63,.44,.4,.04,.03,false)}
  rbox(bus,'#ff7a7a',0,.74,0,.5,.3,.05,.02,false);mesh(bus,new T.ConeGeometry(.16,.24,10),'#ffd166',1.48,.42,0).rotation.z=-Math.PI/2;
  for(const x of [-1,1])for(const z of [-.62,.62])mesh(bus,new T.CylinderGeometry(.26,.26,.14,16),MAT_IRON,x,.06,z).rotation.x=Math.PI/2;
  rbox(bus,'#ff7a7a',0,.94,.62,.7,.14,.04,.02,false);
  const seat=seatAt(bus,-.3,.86,.1);
  regRide({root:p,name:'疯狂巴士',short:'疯狂巴士',icon:'⇹',col:'#ffd166',cx,cz,rr:4.0,gate:inward(cx,cz,5.5),exit:inward(cx,cz,4.9),duration:9,board:.8,seat,sit:true,yoff:0,hint:'疯狂巴士摇摇晃晃出发啦！',
    tick(e,dt){rot.rotation.y=e*.55;bus.rotation.z=Math.sin(e*1.5)*.3;bus.position.y=.6+Math.sin(e*1.5)*.18}});
}

// 36) 冲浪高手 — 摇摆冲浪板
{
  const cx=-45.4,cz=36.3,p=group(scene,cx,0,cz);
  cyl(p,MAT_STONE,0,.14,0,2.0,.28);torusRing(p,'#ffd66b',0,.3,0,1.85,.055,'y',false);
  cyl(p,'#7fb8e8',0,.9,0,.3,.9);
  const board=group(p,0,1.5,0);
  rbox(board,'#49c9b8',0,0,0,.9,.1,2.3,.2);rbox(board,'#fff6e0',0,.06,0,.14,.03,2.0,.02,false);
  rbox(board,'#ff7a7a',0,.07,-.5,.5,.03,.4,.03,false);
  mesh(board,new T.ConeGeometry(.45,.5,4),'#ff7a7a',0,0,.4);
  for(const z of [-1.1,1.1])sph(board,'#ffd166',0,0,z,.14,.07,.16,false);
  sph(board,glow('#7fd0ff',1.4),0,.1,1.15,.16,false);
  const seat=seatAt(board,0,.08,0);
  regRide({root:p,name:'冲浪高手',short:'冲浪高手',icon:'✱',col:'#7fd0ff',cx,cz,rr:2.8,gate:inward(cx,cz,4.3),exit:inward(cx,cz,3.7),duration:9,board:.8,seat,sit:true,yoff:0,hint:'站稳啦，冲浪板在摇晃！',
    tick(e,dt){board.rotation.x=Math.sin(e*1.5)*.28;board.rotation.z=Math.cos(e*1.05)*.2;board.position.y=1.5+Math.sin(e*.8)*.16}});
}

// 37) 香蕉船 — 黄色香蕉船绕小水池转圈
{
  const cx=-40.8,cz=22.5,p=group(scene,cx,0,cz);
  cyl(p,MAT_STONE,0,.12,0,3.3,.24);torusRing(p,'#e9dcc0',0,.25,0,3.1,.14,'y',false);
  const water=mesh(p,new T.CylinderGeometry(3.0,3.0,.08,48),makeWaterMat('#e0f6ff',3.0,.021),0,.2,0,1,1,1,false);
  torusRing(p,'#bfe9ff',0,.24,0,2.2,.03,'y',false);
  for(let i=0;i<10;i++){const a=i*TAU/10;sph(p,'#ffffff',Math.cos(a)*1.6,.24,Math.sin(a)*1.6,.16,.03,.1,false)}
  const curve=new T.CatmullRomCurve3([v(-1.9,0,0),v(0,0,-1.9),v(1.9,0,0),v(0,0,1.9)],true);
  const boat=group(p);
  for(let i=-1;i<=1;i++){const b=capsule(boat,'#ffd166',0,.32,i*.62,.3,.5);b.rotation.x=Math.PI/2;cyl(boat,'#ff9a3d',0,.66,i*.62,.05,.02,false)}
  for(const z of [-.62,0,.62]){rbox(boat,'#ff7a7a',0,.62,z,.5,.1,.4,.05,false);beam(boat,MAT_BRASS,v(.22,.64,z),v(.22,.16,z),.03);beam(boat,MAT_BRASS,v(-.22,.64,z),v(-.22,.16,z),.03)}
  cyl(boat,'#35c9b5',0,.78,.95,.035,.6);mesh(boat,new T.ConeGeometry(.16,.26,8),'#ff7a7a',.1,1.1,.95).rotation.z=-Math.PI/2;
  const seat=seatAt(boat,0,.66,0);
  regRide({root:p,name:'香蕉船',short:'香蕉船',icon:'⊘',col:'#ffd166',cx,cz,rr:3.8,gate:inward(cx,cz,5.3),exit:inward(cx,cz,4.7),duration:9,board:.8,seat,sit:true,yoff:0,hint:'香蕉船绕着小水池转圈！',
    tick(e,dt){const t=(e*.09)%1;boat.position.copy(curve.getPointAt(t)).setY(.26);const tg=curve.getTangentAt(t);boat.rotation.y=Math.atan2(tg.x,tg.z);boat.rotation.z=Math.sin(e*2.4)*.06}});
}

// 38) 水上滚筒 — 浮在水里的旋转滚筒
{
  const cx=-50.0,cz=14.9,p=group(scene,cx,0,cz);
  cyl(p,MAT_STONE,0,.12,0,2.5,.24);torusRing(p,'#e9dcc0',0,.25,0,2.32,.13,'y',false);
  mesh(p,new T.CylinderGeometry(2.22,2.22,.08,44),makeWaterMat('#e0f6ff',3.0,.021),0,.2,0,1,1,1,false);
  for(let i=0;i<8;i++){const a=i*TAU/8;sph(p,'#ffffff',Math.cos(a)*1.3,.24,Math.sin(a)*1.3,.15,.03,.1,false)}
  const roll=group(p,0,.85,0),cols=['#ff7a7a','#fff6e0','#35c9b5','#ffd166','#7fc8f0','#fff6e0'];
  const cylG2=new T.CylinderGeometry(1.0,1.0,1.9,24,1,true);
  const meshR=mesh(roll,cylG2,new T.MeshStandardMaterial({color:'#bfeaff',roughness:.15,metalness:.1,transparent:true,opacity:.55,side:T.DoubleSide}),0,0,0);
  for(let i=0;i<6;i++){const a=i*TAU/6;const seg=mesh(roll,boxG,cols[i],Math.cos(a)*.9,0,Math.sin(a)*.9,.6,.06,1.8,false);seg.rotation.y=0;seg.rotation.z=a+Math.PI/2}
  for(const x of [-.96,.96]){torusRing(roll,'#ffd166',x,0,0,1.0,.07,'x',false);torusRing(roll,'#ff7a7a',x,0,0,.86,.05,'x',false)}
  const frame=group(p,0,.55,0);rbox(frame,'#ffd166',0,0,0,.5,.1,1.6,.06,false);rbox(frame,'#ff7a7a',0,.3,-.7,.5,.5,.08,.04,false);
  const seat=seatAt(frame,0,.08,0);
  regRide({root:p,name:'水上滚筒',short:'水上滚筒',icon:'⧫',col:'#7fd0ff',cx,cz,rr:2.6,gate:inward(cx,cz,4.1),exit:inward(cx,cz,3.5),duration:9,board:.8,seat,sit:true,yoff:0,hint:'滚筒在水面上转呀转！',
    tick(e,dt){roll.rotation.x-=dt*1.4;roll.position.y=.85+Math.sin(e*1.6)*.08;frame.position.y=.55+Math.sin(e*1.6)*.08}});
}

// 39) 碰碰船 — 圆形水池里的碰碰船
{
  const cx=-57.3,cz=2.6,p=group(scene,cx,0,cz);
  cyl(p,MAT_STONE,0,.12,0,4.1,.24);torusRing(p,'#e9d9b8',0,.26,0,3.92,.15,'y',false);
  mesh(p,new T.CylinderGeometry(3.7,3.7,.08,56),makeWaterMat('#ffffff',3.4,.019),0,.21,0,1,1,1,false);
  torusRing(p,'#bfe9ff',0,.25,0,3.3,.03,'y',false);torusRing(p,'#bfe9ff',0,.25,0,2.0,.03,'y',false);
  for(let i=0;i<16;i++){const a=i*TAU/16;sph(p,'#ffffff',Math.cos(a)*2.7,.25,Math.sin(a)*2.7,.15,.03,.1,false)}
  const boats=[],bc=['#ff7a7a','#35c9b5','#ffd166','#b08cff','#7fc8f0'];
  for(let i=0;i<5;i++){const a=i*TAU/5,b=group(p,Math.cos(a)*2.1,.16,Math.sin(a)*2.1);
    buildBumperBoat(b,bc[i],i);
    boats.push({g:b,seat:seatAt(b,0,.3,0),vx:(i%2?1:-1)*1.2,vz:(i<2?1:-1)*1.0})}
  regRide({root:p,name:'碰碰船',short:'碰碰船',icon:'◇',col:'#8fe0ff',cx,cz,rr:4.6,gate:inward(cx,cz,6.1),exit:inward(cx,cz,5.5),duration:9,board:.8,seat:boats[0].seat,sit:true,yoff:0,hint:'在水池里碰碰船，水花四溅！',
    tick(e,dt){for(const b of boats){b.g.position.x+=b.vx*dt;b.g.position.z+=b.vz*dt;
        const d=Math.hypot(b.g.position.x,b.g.position.z);if(d>2.55){b.g.position.x*=2.55/d;b.g.position.z*=2.55/d;const nx=b.g.position.x/2.55,nz=b.g.position.z/2.55,r=b.vx*nx+b.vz*nz;b.vx-=2*r*nx;b.vz-=2*r*nz}
        b.g.rotation.y=Math.atan2(b.vx,b.vz);b.g.position.y=.16+Math.sin(e*1.8+b.vx)*.03}
      for(let i=0;i<boats.length;i++)for(let j=i+1;j<boats.length;j++){const a=boats[i],b=boats[j],dx=a.g.position.x-b.g.position.x,dz=a.g.position.z-b.g.position.z,d=Math.hypot(dx,dz)||.001;
        if(d<1.2){const ux=dx/d,uz=dz/d,ov=(1.2-d)*.5;a.g.position.x+=ux*ov;a.g.position.z+=uz*ov;b.g.position.x-=ux*ov;b.g.position.z-=uz*ov;
          const t=a.vx;a.vx=b.vx;b.vx=t;const t2=a.vz;a.vz=b.vz;b.vz=t2}}}});
}

// 40) 蹦极塔 — 弹力绳把座椅弹上弹下
{
  const cx=-46.8,cz=-6.9,p=group(scene,cx,0,cz);
  cyl(p,MAT_STONE,0,.14,0,1.8,.28);torusRing(p,'#ffd66b',0,.3,0,1.6,.055,'y',false);
  for(let i=0;i<3;i++){const a=i*TAU/3;beam(p,'#8fa0d6',v(Math.cos(a)*.85,0,Math.sin(a)*.85),v(Math.cos(a)*.22,8.6,Math.sin(a)*.22),.11)}
  for(let y=1.6;y<8;y+=1.5)torusRing(p,'#ffd66b',0,y,0,.3,.06,'y',false);
  cyl(p,MAT_GOLD,0,8.7,0,.14,1.2).rotation.z=Math.PI/2;for(const x of [-.66,.66])torusRing(p,'#ff7a7a',x,8.7,0,.24,.05,'x',false);
  sph(p,glow('#ff5c5c',2),0,9.1,0,.14,false);halo(p,0,9.1,0,1.8);
  const seatG=group(p,0,1.2,0);
  rbox(seatG,'#ff7a7a',0,0,0,.9,.14,.9,.08);rbox(seatG,'#ff7a7a',0,.34,-.38,.9,.5,.1,.05);
  for(const x of [-.45,.45])for(const z of [-.45,.45])beam(seatG,'#ffe08a',v(x,.1,z),v(x*.4,3.4,z*.4),.025);
  for(const x of [-.42,.42])beam(seatG,MAT_BRASS,v(x,.06,.42),v(x,.3,.42),.03);
  const seat=seatAt(seatG,0,.08,0);
  regRide({root:p,name:'蹦极塔',short:'蹦极塔',icon:'✥',col:'#ff8a8a',cx,cz,rr:2.2,gate:inward(cx,cz,3.7),exit:inward(cx,cz,3.1),duration:9,board:.8,seat,sit:true,yoff:0,hint:'弹力绳拉满，弹上去啦！',
    tick(e,dt){const ph=e%5;let y;if(ph<1.9)y=1.2+(ph/1.9)*4.6;else if(ph<2.5)y=5.8-((ph-1.9)/.6)*4.6;else{const k=ph-2.5;y=1.2+Math.abs(Math.sin(k*5.2))*(2.6*Math.exp(-k*1.05))}seatG.position.y=y}});
}

// 41) 旋转飞毯 — 旋转摆动的魔法飞毯
{
  const cx=-49.6,cz=-18.6,p=group(scene,cx,0,cz);
  rbox(p,MAT_STONE,0,.14,0,5.6,.28,3.8,.4,false);torusRing(p,'#ffd66b',0,.3,0,2.2,.06,'y',false);
  for(const z of [-1.3,1.3]){cyl(p,'#8f7ab5',0,1.5,z,.18,2.8);mesh(p,new T.ConeGeometry(.36,.5,12),'#ffd166',0,3.1,z);sph(p,bulb,0,3.42,z,.09,false)}
  const rotorG=group(p,0,2.6,0);
  const carpet=group(rotorG);
  rbox(carpet,'#c85a8a',0,0,0,3.3,.12,2.1,.14);rbox(carpet,'#ffd166',0,.07,0,3.0,.03,1.8,.05,false);
  rbox(carpet,'#7a3f6b',0,.09,0,2.0,.03,1.1,.04,false);rbox(carpet,'#ffd166',0,.1,0,1.2,.03,.6,.03,false);
  for(const x of [-1.7,1.7])for(let k=-3;k<=3;k++)sph(carpet,'#ffd166',x,.02,k*.3,.06,.1,.1,false);
  const seat=seatAt(carpet,0,.14,0);
  regRide({root:p,name:'旋转飞毯',short:'旋转飞毯',icon:'⌬',col:'#ff8ac0',cx,cz,rr:4.0,gate:inward(cx,cz,5.6),exit:inward(cx,cz,5.0),duration:9,board:.8,seat,sit:true,yoff:0,hint:'坐上魔法飞毯，左摇右摆飞起来！',
    tick(e,dt){rotorG.rotation.y=e*.5;carpet.rotation.z=Math.sin(e*1.6)*.32;carpet.position.y=Math.sin(e*1.6)*.14}});
}

// 42) 叮当电车 — 椭圆轨道上的观光电车
{
  const cx=-48.1,cz=-30.8,p=group(scene,cx,0,cz);
  const curve=new T.CatmullRomCurve3([v(-3.4,0,-1.6),v(-1.2,0,-2.4),v(1.4,0,-2.3),v(3.4,0,-1.2),v(3.5,0,1.2),v(1.4,0,2.3),v(-1.2,0,2.4),v(-3.4,0,1.4)],true);
  mesh(p,new T.TubeGeometry(curve,120,.07,7,true),'#5a6080',0,.1,0,1,1,1,false);
  for(const d of [-.3,.3]){const pts=[];for(let i=0;i<80;i++){const t=i/80,q=curve.getPointAt(t),g=curve.getTangentAt(t),L=Math.hypot(g.x,g.z)||1;pts.push(v(q.x+g.z/L*d,.14,q.z-g.x/L*d))}mesh(p,new T.TubeGeometry(new T.CatmullRomCurve3(pts,true),100,.05,6,true),MAT_BRASS,0,0,0,1,1,1,false)}
  const tram=group(p);
  for(let i=0;i<2;i++){const c=group(tram,0,0,i*.95),col=i?'#ff7a7a':'#ffd166';
    rbox(c,col,0,.34,0,.9,.36,1.1,.14);rbox(c,'#fff6e0',0,.62,0,.86,.1,1.04,.08,false);
    for(const z of [-.32,0,.32])rbox(c,'#9fd8ff',0,.42,z,.74,.24,.24,.04,false);
    for(const x of [-.4,.4])for(const z of [-.3,.3])mesh(c,new T.CylinderGeometry(.13,.13,.07,14),MAT_IRON,x,.15,z).rotation.z=Math.PI/2;
    if(i===0){rbox(c,'#fff6e0',0,.78,0,.8,.14,.9,.06,false);rbox(c,'#35c9b5',0,.86,0,.7,.06,.8,.04,false);sph(c,bulb,0,.96,0,.09,false);cyl(c,MAT_BRASS,0,1.0,.38,.03,.3,false);sph(c,bulb,0,1.16,.38,.07,false)}
    else{rbox(c,'#fff6e0',0,.78,0,.8,.12,.9,.06,false);rbox(c,'#ffd166',0,.85,0,.7,.05,.8,.04,false)}}
  const seat=seatAt(tram,0,.68,.2);
  regRide({root:p,name:'叮当电车',short:'叮当电车',icon:'⚙',col:'#ffd166',cx,cz,rr:4.8,gate:inward(cx,cz,6.3),exit:inward(cx,cz,5.7),duration:9,board:.8,seat,sit:true,yoff:0,hint:'叮叮当当，电车出发！',
    alignDock(){const cur=wrap((this.phase||0)+elapsed*.14);if(cur>.05)this.phase=(this.phase||0)-cur+.04},
    tick(e,dt){const t=wrap((this.phase||0)+e*.14),q=curve.getPointAt(t),g=curve.getTangentAt(t);tram.position.set(q.x,0,q.z);tram.rotation.y=Math.atan2(g.x,g.z)}});
}

// 43) 小丑转椅 — 弹跳的小丑弹簧椅
{
  const cx=-33.3,cz=-33.9,p=group(scene,cx,0,cz),plat=group(p,0,.2,0);
  cyl(p,MAT_STONE,0,.12,0,3.0,.24);torusRing(p,'#ffd66b',0,.26,0,2.85,.06,'y',false);
  cyl(plat,'#ff7a9c',0,.04,0,2.7,.12);cyl(plat,'#ffd166',0,.12,0,2.75,.05);
  for(let i=0;i<14;i++){const a=i*TAU/14;sph(plat,i%2?bulb:cyanG,Math.cos(a)*2.68,.14,Math.sin(a)*2.68,.06,false)}
  const cs=[];for(let i=0;i<5;i++){const a=i*TAU/5,g=group(plat,Math.cos(a)*1.5,0,Math.sin(a)*1.5);
    const c=['#ff7a7a','#35c9b5','#ffd166','#b08cff','#7fc8f0'][i];
    cyl(g,MAT_IRON,0,.3,0,.05,.5);torusRing(g,MAT_GOLD,0,.3,0,.13,.04,'y',false);
    const sp=group(g,0,.55,0);rbox(sp,c,0,0,0,.56,.14,.54,.07);rbox(sp,c,-.24,.26,0,.1,.4,.52,.05);
    sph(sp,'#fff6e0',0,.32,0,.2,.2,.2);for(const x of [-.08,.08]){sph(sp,'#1b1412',x,.36,.17,.03,false)}sph(sp,'#ff5c5c',0,.28,.19,.05,false);
    mesh(sp,new T.ConeGeometry(.14,.26,8),'#ffd166',0,.52,0);sph(sp,bulb,-.14,.1,.16,.05,false);
    cs.push({sp,seat:seatAt(sp,0,.08,0),i})}
  regRide({root:p,name:'小丑转椅',short:'小丑转椅',icon:'⌖',col:'#ff9ac0',cx,cz,rr:3.2,gate:inward(cx,cz,4.7),exit:inward(cx,cz,4.1),duration:9,board:.8,seat:cs[0].seat,sit:true,yoff:0,hint:'小丑弹簧椅，一蹦一蹦转圈圈！',
    tick(e,dt){plat.rotation.y+=dt*.5;for(const c of cs)c.sp.position.y=.55+Math.abs(Math.sin(e*2.6+c.i*.7))*1.0}});
}

// 44) 太空舱 — 三轴旋转的陀螺太空舱
{
  const cx=-28.5,cz=-44.1,p=group(scene,cx,0,cz);
  cyl(p,MAT_STONE,0,.16,0,2.0,.32);torusRing(p,'#8ff0ff',0,.34,0,1.7,.055,'y',false);
  const base=group(p,0,.5,0);cyl(base,'#8f7ab5',0,.9,0,.3,1.8);torusRing(base,'#ffd66b',0,1.8,0,.34,.055,'y',false);
  const ring1=group(base,0,2.3,0),ring2=group(ring1),ring3=group(ring2);
  torusRing(ring1,'#ffd66b',0,0,0,1.5,.09,'x',false);torusRing(ring2,'#ff8ac0',0,0,0,1.32,.075,'y',false);torusRing(ring3,'#7fd0ff',0,0,0,1.1,.06,'z',false);
  for(let i=0;i<12;i++){const a=i*TAU/12;sph(ring1,i%2?cyanG:bulb,0,Math.cos(a)*1.5,Math.sin(a)*1.5,.07,false)}
  const pod=group(ring3);sph(pod,'#eef4ff',0,0,0,.5,.62,.5);sph(pod,'#9fc4ff',0,.16,.32,.3,.24,.26,false);
  torusRing(pod,'#ffd66b',0,0,0,.3,.035,'y',false);
  const seat=seatAt(pod,0,-.05,.16);
  regRide({root:p,name:'太空舱',short:'太空舱',icon:'☍',col:'#8ff0ff',cx,cz,rr:2.8,gate:inward(cx,cz,4.3),exit:inward(cx,cz,3.7),duration:9,board:.8,seat,sit:true,yoff:0,hint:'三轴翻滚，宇航员准备好了吗？',
    tick(e,dt){base.rotation.y+=dt*.35;ring1.rotation.x+=dt*1.1;ring2.rotation.y+=dt*.85;ring3.rotation.z+=dt*.7}});
}

// 45) 淘气堡 — 儿童软体乐园：滑梯、球池、蹦床
{
  const cx=-21.3,cz=-54.2,p=group(scene,cx,0,cz);
  rbox(p,'#ffeef4',0,.16,0,5.8,.3,5.6,.5,false);rbox(p,'#7fd0ff',0,.33,0,2.6,.06,2.0,.3,false);
  // 软体平台与拱门
  const c1='#ff7a9c',c2='#ffd166',c3='#35c9b5',c4='#b08cff';
  capsule(p,c1,-2.2,1.1,-2.2,.34,1.8);capsule(p,c2,2.2,1.1,-2.2,.34,1.8);capsule(p,c3,-2.2,1.1,2.2,.34,1.8);capsule(p,c4,2.2,1.1,2.2,.34,1.8);
  for(const [x,z,c] of [[-2.2,-2.2,c1],[2.2,-2.2,c2],[-2.2,2.2,c3],[2.2,2.2,c4]]){mesh(p,new T.ConeGeometry(.6,.7,12),c,x,2.2,z);sph(p,bulb,x,2.66,z,.08,false)}
  rbox(p,'#ffd166',0,1.9,-2.2,4.6,.2,1.6,.2);
  // 滑梯（弯管）
  tube(p,'#35c9b5',[v(-2.2,1.9,-1.4),v(-1.9,1.5,-.4),v(-1.2,.8,.6),v(-1.4,.45,1.6),v(-2.2,.4,2.0)],.42,40,false);
  // 球池
  const balls=['#ff7a7a','#ffd166','#35c9b5','#b08cff','#7fc8f0','#ff9ad5'];
  for(let i=0;i<26;i++){const x=-1.1+(i%5)*.55+.2*Math.sin(i*2),z=-1.4+Math.floor(i/5)*.42;sph(p,balls[i%6],x,.55+((i*7)%3)*.16,z,.19,false)}
  rbox(p,'#ff7a9c',-1.6,.36,-1.3,2.6,.5,.16,.14,false);
  // 跳跳台
  const pad=group(p,0,.42,1.2);const sp=mesh(pad,new T.CircleGeometry(.9,24),new T.MeshStandardMaterial({color:'#ffd166',roughness:.6,side:T.DoubleSide}),0,0,0,1,1,1,false);sp.rotation.x=-Math.PI/2;
  const seat=group(pad,0,.05,0);
  regRide({root:p,name:'淘气堡',short:'淘气堡',icon:'❁',col:'#ffb3c8',cx,cz,rr:3.6,gate:inward(cx,cz,5.1),exit:inward(cx,cz,4.5),duration:9,board:.8,seat,sit:false,yoff:0,hint:'滑梯、球池、蹦床，随便玩！',
    tick(e,dt){seat.position.y=.05+Math.abs(Math.sin(e*3.4))*1.5}});
}

// 46) 挖掘机 — 沙池里的儿童挖掘机
{
  const cx=-7.5,cz=-46.4,p=group(scene,cx,0,cz);
  rbox(p,'#e9d6a8',0,.16,0,5.6,.3,4.8,.55,false);
  for(let i=0;i<26;i++){const a=i*2.4,r=.4+i*.07;sph(p,'#dcc48f',Math.cos(a)*r,.34,Math.sin(a)*r*.7,.22,.1,.22,false)}
  const arms=[],cols=['#ffd166','#35c9b5','#ff7a7a'];
  for(let i=0;i<3;i++){const a=i*TAU/3+.3,base=group(p,Math.cos(a)*1.7,0,Math.sin(a)*1.7);base.rotation.y=-a;
    cyl(base,MAT_IRON,0,.34,0,.5,.3);rbox(base,cols[i],0,.62,0,.9,.5,.9,.14);rbox(base,'#9fd8ff',0,.78,.42,.6,.34,.06,.03,false);
    rbox(base,cols[i],0,1.02,-.36,.84,.34,.1,.05);
    const boom=group(base,0,.7,.32);beam(boom,cols[i],v(0,0,0),v(0,.6,.9),.09);
    const stick=group(boom,0,.6,.9);beam(stick,cols[i],v(0,0,0),v(0,-.42,.8),.075);
    const bucket=group(stick,0,-.42,.8);rbox(bucket,MAT_IRON,0,-.1,0,.5,.32,.4,.08);
    arms.push({boom,stick,bucket,base,seat:seatAt(base,0,.66,.1),i})}
  regRide({root:p,name:'挖掘机',short:'挖掘机',icon:'✜',col:'#ffd166',cx,cz,rr:3.0,gate:inward(cx,cz,4.5),exit:inward(cx,cz,3.9),duration:9,board:.8,seat:arms[0].seat,sit:true,yoff:0,hint:'握好操纵杆，挖呀挖呀挖！',
    tick(e,dt){for(const a of arms){a.boom.rotation.x=.35+Math.sin(e*.9+a.i*1.4)*.28;a.stick.rotation.x=-.7+Math.sin(e*.9+a.i*1.4+1.1)*.4;a.bucket.rotation.x=.5+Math.sin(e*.9+a.i*1.4+2)*.5}}});
}

// 47) 直升机 — 螺旋桨呼呼转的直升机观光
{
  const cx=1.6,cz=-52.4,p=group(scene,cx,0,cz);
  cyl(p,MAT_STONE,0,.14,0,2.0,.28);torusRing(p,'#ffd66b',0,.3,0,1.8,.055,'y',false);
  cyl(p,'#8fa0d6',0,2.1,0,.24,4.2);for(const y of [1.2,2.4,3.6])torusRing(p,'#ffd66b',0,y,0,.28,.05,'y',false);
  const hub=group(p,0,4.2,0);mesh(hub,new T.ConeGeometry(.85,.6,18),'#ffd166',0,.3,0);
  const arms=[],cols=['#ff7a7a','#35c9b5','#7fc8f0'];
  for(let i=0;i<3;i++){const a=i*TAU/3,arm=group(hub);arm.rotation.y=-a;const sw=group(arm);
    beam(sw,'#dfe6ff',v(0,0,0),v(1.9,0,0),.05);
    const h=group(sw,1.95,-.35,0),c=cols[i];
    capsule(h,c,0,0,0,.26,.5).rotation.x=Math.PI/2;sph(h,'#bfeaff',0,.06,.34,.22,.2,.24,false);
    rbox(h,c,0,.12,-.55,.08,.34,.4,.03,false);beam(h,MAT_IRON,v(0,0,-.4),v(0,.1,-.85),.05);
    const tail=group(h,0,.14,-.85);for(const s of [0,1]){const bl=mesh(tail,boxG,'#4a4458',0,0,0,.05,.5,.03,false);bl.rotation.z=s*Math.PI/2}
    const rot=group(h,0,.34,0);rot.rotation.y=.4;
    for(let k=0;k<3;k++){const bl=mesh(rot,boxG,'#e9edf7',Math.cos(k*TAU/3)*.9,0,Math.sin(k*TAU/3)*.9,1.2,.03,.16,false);bl.rotation.y=-k*TAU/3}
    sph(rot,MAT_GOLD,0,0,0,.1,false);cyl(h,MAT_IRON,0,.24,0,.04,.2,false);
    for(const z of [-.2,.2])beam(h,MAT_IRON,v(.18,-.32,z),v(-.18,-.32,z),.025);
    arms.push({sw,h,rot,seat:seatAt(h,0,.16,0),i})}
  regRide({root:p,name:'直升机',short:'直升机',icon:'⊞',col:'#7fc8f0',cx,cz,rr:3.4,gate:inward(cx,cz,4.9),exit:inward(cx,cz,4.3),duration:9,board:.8,seat:arms[0].seat,sit:true,yoff:0,hint:'直升机起飞，螺旋桨呼呼转！',
    tick(e,dt){hub.rotation.y=e*.6;for(const a of arms){a.sw.rotation.z=Math.sin(e*1.4+a.i)*.2;a.rot.rotation.y+=dt*20}}});
}

// 48) 旋转小鸭 — 小鸭船绕池旋转
{
  const cx=15.1,cz=-55.9,p=group(scene,cx,0,cz);
  cyl(p,MAT_STONE,0,.12,0,3.4,.24);torusRing(p,'#e9dcc0',0,.25,0,3.2,.14,'y',false);
  mesh(p,new T.CylinderGeometry(3.05,3.05,.08,48),makeWaterMat('#e0f6ff',2.8,.02),0,.2,0,1,1,1,false);
  torusRing(p,'#bfe9ff',0,.24,0,2.4,.03,'y',false);
  cyl(p,'#ffd166',0,1.2,0,.3,2.2);mesh(p,new T.ConeGeometry(.7,.6,16),'#ff7a7a',0,2.5,0);sph(p,bulb,0,2.9,0,.1,false);
  const rotorG=group(p,0,.18,0),ducks=[],cols=['#ffd166','#fff6e0','#ffb36b','#ffe08a'];
  for(let i=0;i<4;i++){const a=i*TAU/4,d=group(rotorG,Math.cos(a)*2.0,0,Math.sin(a)*2.0);d.rotation.y=-a;
    torusRing(d,'#f4f4f4',0,.12,0,.58,.12,'y');
    sph(d,cols[i],0,.42,0,.44,.36,.6);sph(d,cols[i],0,1.0,.26,.3,.3,.3);cyl(d,'#ff9a3d',0,.96,.56,.12,.16).rotation.x=Math.PI/2;
    for(const x of [-.12,.12]){sph(d,'#fff',x,1.12,.42,.08,false);sph(d,'#1b1412',x,1.13,.48,.035,false)}
    for(const s of [-1,1])sph(d,cols[i],s*.42,.44,-.06,.14,.22,.3,false);
    rbox(d,'#ff7a7a',0,.74,-.05,.52,.1,.56,.06,false);
    ducks.push({d,seat:seatAt(d,0,.8,0)})}
  regRide({root:p,name:'旋转小鸭',short:'旋转小鸭',icon:'❃',col:'#ffd166',cx,cz,rr:3.4,gate:inward(cx,cz,4.9),exit:inward(cx,cz,4.3),duration:9,board:.8,seat:ducks[0].seat,sit:true,yoff:0,hint:'小鸭嘎嘎，绕着池塘转！',
    tick(e,dt){rotorG.rotation.y+=dt*.45;for(let i=0;i<ducks.length;i++){ducks[i].d.position.y=Math.sin(e*1.8+i)*.12}}});
}

// 49) 动感影院 — 会晃动座椅的小影院
{
  const cx=21.0,cz=-41.2,p=group(scene,cx,0,cz);
  rbox(p,'#e8dcc4',0,.14,0,7.0,.28,5.6,.4,false);
  // 银幕墙
  rbox(p,'#5a4a78',0,1.9,-2.4,6.6,3.4,.24,.15);rbox(p,'#bfeaff',0,2.0,-2.26,5.2,2.2,.06,.04,false);
  rbox(p,'#ffd166',0,3.5,-2.2,5.8,.16,.14,.05);rbox(p,'#ff7a7a',0,.72,-2.2,5.8,.1,.14,.04);
  for(const x of [-3.0,3.0]){cyl(p,MAT_BRASS,x,1.9,-2.1,.07,3.4);sph(p,bulb,x,3.68,-2.1,.1,false);halo(p,x,3.68,-2.1,1.5)}
  mesh(p,new T.ConeGeometry(.9,.5,16),'#ff9ad5',0,3.65,-1.6).rotation.x=.5;
  // 顶棚
  rbox(p,'#ff9ab5',0,3.9,0,6.9,.24,5.2,.2);torusRing(p,'#ffd66b',0,3.95,0,2.4,.08,'y',false);
  for(let i=0;i<8;i++){const x=-2.7+i*.77;sph(p,i%2?bulb:cyanG,x,3.74,1.8,.08,false)}
  // 晃动座椅平台
  const platformG=group(p,0,.5,.6);
  rbox(platformG,'#6a5a90',0,0,0,5.2,.24,3.6,.2,false);
  const seats=[];for(let r=0;r<2;r++)for(let k=0;k<3;k++){const x=-1.7+k*1.7,z=r===0?.9:-.35;
    const sg=group(platformG,x,.16,z);rbox(sg,'#ff7a7a',0,0,0,.9,.14,.7,.1);rbox(sg,'#ff7a7a',0,.36,-.31,.9,.6,.12,.08);
    rbox(sg,'#ffd166',0,.6,-.34,.4,.14,.12,.05,false);for(const s of [-1,1])beam(sg,MAT_BRASS,v(s*.44,.06,.2),v(s*.44,.3,.2),.03);
    seats.push(seatAt(sg,0,.1,0))}
  regRide({root:p,name:'动感影院',short:'动感影院',icon:'◍',col:'#ff9ad5',cx,cz,rr:4.2,gate:inward(cx,cz,5.7),exit:inward(cx,cz,5.1),duration:9,board:.8,seat:seats[3],sit:true,yoff:0,hint:'电影开演，座椅跟着画面晃动！',
    tick(e,dt){platformG.rotation.x=Math.sin(e*2.1)*.13;platformG.rotation.z=Math.sin(e*1.4+1)*.09;platformG.position.y=.5+Math.abs(Math.sin(e*2.4))*.06}});
}

// 50) 摩天秋千 — 巨型 A 字秋千
{
  const cx=32.3,cz=-41.2,p=group(scene,cx,0,cz),pivot=group(p,0,4.8,0);
  rbox(p,MAT_STONE,0,.13,0,3.6,.26,3.4,.35,false);
  for(const z of [-1.4,1.4])for(const x of [-1.5,1.5])beam(p,'#8f6a52',v(x,.26,z),v(0,4.8,z),.15);
  for(const z of [-1.4,1.4])beam(p,'#7a5a44',v(-.85,2.7,z),v(.85,2.7,z),.07);
  cyl(p,MAT_GOLD,0,4.8,0,.24,3.0,false).rotation.x=Math.PI/2;
  for(const z of [-1.56,1.56])torusRing(p,'#ffd66b',0,4.8,z,.3,.07,'z',false);
  const swing=group(pivot);
  for(const z of [-.6,.6]){beam(swing,MAT_BRASS,v(0,0,z),v(0,-3.4,z),.04);beam(swing,MAT_BRASS,v(0,0,z),v(0,-3.4,-z),.03)}
  rbox(swing,MAT_WOOD,0,-3.48,0,1.0,.12,1.8,.08);
  rbox(swing,'#ffd166',0,-3.12,.82,.9,.42,.08,.05);
  for(const z of [-.6,.6]){beam(swing,'#ffd66b',v(.5,-3.5,z),v(.5,-3.3,z),.03);beam(swing,MAT_BRASS,v(-.5,-3.5,z),v(-.5,-3.3,z),.03)}
  for(const x of [-.5,.5])for(const z of [-.86,.86])sph(swing,cyanG,x,-3.42,z,.055,false);
  const seat=seatAt(swing,0,-3.42,.2);
  regRide({root:p,name:'摩天秋千',short:'摩天秋千',icon:'⊚',col:'#ffd166',cx,cz,rr:3.4,gate:inward(cx,cz,4.9),exit:inward(cx,cz,4.3),duration:9,board:.8,seat,sit:true,yoff:0,hint:'秋千越荡越高，风好大！',
    tick(e,dt){pivot.rotation.x=Math.sin(e*1.1)*.82}});
}

// 51) 转转雪圈 — 雪坡上的旋转雪圈
{
  const cx=45.3,cz=-36.6,p=group(scene,cx,0,cz);
  rbox(p,'#e9f4ff',0,.12,0,6.6,.24,6.2,.5,false);
  // 雪坡
  for(let i=0;i<6;i++){const y=.4+i*.28;rbox(p,i%2?'#ffffff':'#dceeff',0,y,-1.9+i*.42,4.4,.26,1.4,.3,false)}
  // 顶端平台
  rbox(p,'#e9f4ff',0,1.5,-2.2,3.0,.24,1.8,.2,false);
  for(const x of [-1.3,1.3]){cyl(p,MAT_BRASS,x,1.9,-2.9,.06,1.0);sph(p,glow('#8fe0ff',1.6),x,2.45,-2.9,.11,false)}
  // 旋转雪圈转盘
  const plat=group(p,0,.3,1.4),tubes=[],cols=['#ff7a7a','#7fc8f0','#ffd166','#b08cff','#49c9b8'];
  cyl(plat,'#dceeff',0,.05,0,2.0,.14);torusRing(plat,'#8fd0ff',0,.14,0,1.95,.06,'y',false);
  for(let i=0;i<5;i++){const a=i*TAU/5,t=group(plat,Math.cos(a)*1.05,0,Math.sin(a)*1.05);
    torusRing(t,cols[i],0,.4,0,.46,.2,'y');torusRing(t,'#ffffff',0,.4,0,.46,.08,'y',false);
    cyl(t,'#9fd8ff',0,.43,0,.36,.05,false);
    tubes.push({t,seat:seatAt(t,0,.46,0),a})}
  for(const x of [-1.6,1.6])for(const z of [-1.6,1.6]){sph(p,'#ffffff',x,.55,z,.26,.26,.26,false)}
  regRide({root:p,name:'转转雪圈',short:'转转雪圈',icon:'☼',col:'#8fe0ff',cx,cz,rr:3.8,gate:inward(cx,cz,5.3),exit:inward(cx,cz,4.7),duration:9,board:.8,seat:tubes[0].seat,sit:true,yoff:0,hint:'坐在雪圈里，在雪坡上转圈！',
    tick(e,dt){plat.rotation.y+=dt*.55;for(let i=0;i<tubes.length;i++){tubes[i].t.position.y=Math.sin(e*1.6+i)*.07;tubes[i].t.rotation.y+=dt*.9}}});
}

// 52) 弹跳飞人 — 蹦床 + 弹力绳，弹得更高
{
  const cx=41.8,cz=-22.6,p=group(scene,cx,0,cz);
  cyl(p,MAT_STONE,0,.14,0,2.2,.28);torusRing(p,'#ffd66b',0,.3,0,2.0,.055,'y',false);
  const netTex=(()=>{const c=document.createElement('canvas');c.width=c.height=96;const g=c.getContext('2d');g.fillStyle='#3f4f7a';g.fillRect(0,0,96,96);g.strokeStyle='rgba(180,230,255,.5)';g.lineWidth=2;for(let i=0;i<=6;i++){g.beginPath();g.moveTo(i*16,0);g.lineTo(i*16,96);g.stroke();g.beginPath();g.moveTo(0,i*16);g.lineTo(96,i*16);g.stroke()}const t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;return t})();
  const mp=mesh(p,new T.CircleGeometry(1.65,36),new T.MeshStandardMaterial({map:netTex,roughness:.55,side:T.DoubleSide}),0,.42,0,1,1,1,false);mp.rotation.x=-Math.PI/2;
  torusRing(p,'#8fe0ff',0,.42,0,1.68,.09,'y',false);
  // 四根弹力绳与吊带
  for(let i=0;i<4;i++){const a=i*TAU/4+.78,x=Math.cos(a)*1.6,z=Math.sin(a)*1.6;
    cyl(p,MAT_BRASS,x,1.9,z,.05,2.9);mesh(p,new T.ConeGeometry(.16,.34,10),'#ffd166',x,3.42,z);sph(p,bulb,x,3.64,z,.08,false)}
  const seatG=group(p,0,.5,0);
  for(let i=0;i<4;i++){const a=i*TAU/4+.78;beam(seatG,'#ff9ad5',v(Math.cos(a)*.32,0,Math.sin(a)*.32),v(Math.cos(a)*1.5,.5,Math.sin(a)*1.5),.02)}
  rbox(seatG,'#ffd166',0,0,0,.56,.14,.5,.07);rbox(seatG,'#ff9ad5',0,.32,-.24,.56,.42,.1,.05);
  const seat=seatAt(seatG,0,.08,0);
  regRide({root:p,name:'弹跳飞人',short:'弹跳飞人',icon:'◈',col:'#ff9ad5',cx,cz,rr:2.6,gate:inward(cx,cz,4.1),exit:inward(cx,cz,3.5),duration:9,board:.8,seat,sit:true,yoff:0,hint:'弹力绳帮你飞高高！',
    tick(e,dt){seatG.position.y=.55+Math.abs(Math.sin(e*3.1))*2.6}});
}

// 53) 飘飘球 — 四个小热气球上下浮动旋转
{
  const cx=50.1,cz=-14.7,p=group(scene,cx,0,cz);
  cyl(p,MAT_STONE,0,.14,0,1.9,.28);torusRing(p,'#ffd66b',0,.3,0,1.7,.055,'y',false);
  cyl(p,'#a9b6ea',0,2.3,0,.22,4.6);for(const y of [1.5,2.8,4.1])torusRing(p,'#ffd66b',0,y,0,.26,.05,'y',false);
  const hub=group(p,0,4.6,0),arms=[],cols=['#ff7a7a','#ffd166','#49c9b8','#b492f5'];
  for(let i=0;i<4;i++){const a=i*TAU/4,arm=group(hub);arm.rotation.y=-a;const sw=group(arm);
    beam(sw,'#f0eaff',v(0,0,0),v(1.75,0,0),.05);
    const g=group(sw,1.8,-.1,0);
    sph(g,cols[i],0,1.55,0,.55,.6,.55);torusRing(g,'#fff6e0',0,1.55,0,.56,.045,'y',false);torusRing(g,MAT_BRASS,0,1.2,0,.42,.03,'y',false);
    sph(g,'#fff6e0',0,.94,0,.26,.18,.26);cyl(g,'#c9a86a',0,.84,0,.05,.16,false);
    for(const s of [-1,1])for(const t of [-1,1])beam(g,MAT_BRASS,v(s*.12,.72,t*.12),v(s*.3,1.0,t*.3),.016);
    rbox(g,'#a9714c',0,.62,0,.46,.3,.46,.08);rbox(g,MAT_BRASS,0,.74,0,.5,.05,.5,.03,false);
    arms.push({sw,g,seat:seatAt(g,0,.72,0),i})}
  regRide({root:p,name:'飘飘球',short:'飘飘球',icon:'✹',col:'#ffb0c8',cx,cz,rr:3.4,gate:inward(cx,cz,4.9),exit:inward(cx,cz,4.3),duration:9,board:.8,seat:arms[0].seat,sit:true,yoff:0,hint:'小气球一上一下，慢慢飘！',
    tick(e,dt){hub.rotation.y=e*.5;for(const a of arms)a.sw.rotation.z=Math.sin(e*1.2+a.i*1.3)*.26}});
}

// 54) 摇摆屋 — 摇来摇去的小木屋
{
  const cx=57.0,cz=-3.0,p=group(scene,cx,0,cz);
  rbox(p,'#d9c9ad',0,.12,0,4.6,.24,4.2,.4,false);
  const rock=group(p,0,.9,0);
  rbox(rock,'#c98552',0,0,0,2.9,.22,2.5,.2);
  const house=group(rock,0,.12,0);
  rbox(house,'#ffe0b8',0,.85,0,2.4,1.7,2.0,.15);
  for(const x of [-.62,.62]){rbox(house,'#9fd8ff',x,.98,.99,.6,.5,.05,.04,false);rbox(house,'#8fd0ff',x,.98,-.99,.6,.5,.05,.04,false)}
  rbox(house,'#a9714c',0,.52,1.02,.66,1.04,.08,.05);sph(house,MAT_GOLD,.22,.55,1.08,.06,false);
  for(const s of [-1,1]){const roof=mesh(house,boxG,'#e0574f',0,2.0,s*.62,2.7,.16,1.5,false);roof.rotation.x=s*.72}
  mesh(house,new T.ConeGeometry(.34,.5,4),'#fff6e0',0,2.34,0).rotation.y=Math.PI/4;sph(house,bulb,0,2.66,0,.08,false);
  for(const x of [-.95,.95])sph(house,'#ffd166',x,1.62,.88,.09,.09,.05,false);
  const seat=seatAt(house,0,.62,-.2);
  // 弹簧底座
  for(const x of [-1.1,1.1]){torusRing(p,MAT_IRON,x,.42,.9,.2,.06,'x',false);torusRing(p,MAT_IRON,x,.42,-.9,.2,.06,'x',false)}
  regRide({root:p,name:'摇摆屋',short:'摇摆屋',icon:'⌂',col:'#ffd166',cx,cz,rr:3.0,gate:inward(cx,cz,4.5),exit:inward(cx,cz,3.9),duration:9,board:.8,seat,sit:true,yoff:0,hint:'小木屋摇呀摇，坐稳啦！',
    tick(e,dt){rock.rotation.z=Math.sin(e*1.7)*.2;rock.rotation.x=Math.cos(e*1.25)*.09;rock.position.y=.9+Math.abs(Math.sin(e*1.7))*.05}});
}

// 55) FLUME RIDE — 激流勇进：原木船爬上木塔高台，从水槽俯冲进水池，溅起水花
{
  const cx=-33.9,cz=-2.4,p=group(scene,cx,0,cz);
  // ---- 水池（靠入口一侧）
  const pool=group(p,1.9,0,0);
  cyl(pool,MAT_STONE,0,.16,0,2.5,.32);
  mesh(pool,new T.CylinderGeometry(2.2,2.2,.2,32),'#9b8a70',0,.3,0,1,1,1,false);
  const water=mesh(pool,new T.CircleGeometry(2.12,36),makeWaterMat('#e8fbff',2.0,.024,{transparent:true,opacity:.9}),0,.345,0,1,1,1,false);water.rotation.x=-Math.PI/2;
  torusRing(pool,'#e6d7bd',0,.44,0,2.24,.15,'y',false);
  for(let i=0;i<10;i++){const a=i*TAU/10+.2;sph(pool,i%2?bulb:cyanG,Math.cos(a)*2.38,.52,Math.sin(a)*2.38,.075,false)}
  for(let i=0;i<7;i++){const a=i*TAU/7;sph(pool,'#c9ab8f',Math.cos(a)*2.38,.3,Math.sin(a)*2.38,.24,.14,.24,false)}
  for(let i=0;i<5;i++){const a=i*TAU/5+1.1;mesh(pool,new T.CircleGeometry(.24,10),'#6fcf8a',Math.cos(a)*1.7,.36,Math.sin(a)*1.7).rotation.x=-Math.PI/2}
  // ---- 木塔高台（远离入口一侧）
  const tower=group(p,-2.9,0,0);
  rbox(tower,MAT_STONE,0,.15,0,3.4,.3,3.4,.3);
  for(const x of [-1.25,1.25])for(const z of [-1.25,1.25]){beam(tower,MAT_WOOD,v(x,0,z),v(x*.72,5.0,z*.72),.13)}
  for(const y of [1.6,3.1]){for(const sgn of [-1,1]){beam(tower,MAT_WOOD2,v(-1.1,y,sgn*1.05),v(-.86,y+1.1,sgn*.86),.05);beam(tower,MAT_WOOD2,v(1.1,y,sgn*1.05),v(.86,y+1.1,sgn*.86),.05)}}
  rbox(tower,MAT_WOOD2,0,5.06,0,2.6,.14,2.6,.1);
  for(const x of [-1.05,1.05])for(const z of [-1.05,1.05])cyl(tower,MAT_BRASS,x,5.8,z,.05,1.3);
  mesh(tower,new T.ConeGeometry(1.95,1.05,4),stripeMat(['#ff7a7a','#fff6e0'],8),0,7.0,0).rotation.y=Math.PI/4;
  sph(tower,bulb,0,7.6,0,.11,false);halo(tower,0,7.45,0,1.8);
  for(let i=0;i<4;i++){const a=i*TAU/4+.78;sph(tower,i%2?bulb:cyanG,Math.cos(a)*1.52,5.56,Math.sin(a)*1.52,.07,false)}
  for(const x of [-1.1,1.1]){beam(tower,MAT_BRASS,v(x,5.1,1.25),v(x,5.9,1.25),.035);sph(tower,bulb,x,5.95,1.25,.06,false)}
  // ---- 俯冲水槽（塔顶 → 水面）+ 两侧白边护栏 + 支架
  const chutePts=[v(-2.6,5.25,0),v(-1.3,4.85,0),v(.1,3.55,0),v(1.4,1.75,0),v(2.45,.62,0)];
  const chute=new T.CatmullRomCurve3(chutePts);
  mesh(p,new T.TubeGeometry(chute,44,.6,10,false),new T.MeshStandardMaterial({color:'#38b8e8',roughness:.1,metalness:.4,transparent:true,opacity:.86}),0,0,0,1,1,1,false);
  for(const side of [-.62,.62]){const pts=chutePts.map(q=>v(q.x,q.y,side));mesh(p,new T.TubeGeometry(new T.CatmullRomCurve3(pts),44,.075,6,false),MAT_WHITE,0,0,0,1,1,1,false)}
  for(let i=1;i<5;i++){const pt=chute.getPointAt(i/5);beam(p,MAT_WOOD,v(pt.x,0,pt.z),v(pt.x,pt.y-.45,pt.z),.075);torusRing(p,MAT_BRASS,pt.x,pt.y*.55,pt.z,.1,.03,'y',false);sph(p,bulb,pt.x,pt.y+.48,pt.z,.06,false)}
  // ---- 提升坡道（水池边 → 塔顶）
  const liftPts=[v(1.9,1.25,0),v(.4,2.15,0),v(-1.0,3.25,0),v(-2.3,4.65,0)];
  mesh(p,new T.TubeGeometry(new T.CatmullRomCurve3(liftPts),32,.4,8,false),'#3f7fa0',0,0,0,1,1,1,false);
  for(const side of [-.3,.3]){const pts=liftPts.map(q=>v(q.x,q.y,side));mesh(p,new T.TubeGeometry(new T.CatmullRomCurve3(pts),32,.045,5,false),'#d5e2f2',0,0,0,1,1,1,false)}
  for(let i=1;i<4;i++){const pt=new T.CatmullRomCurve3(liftPts).getPointAt(i/4);beam(p,MAT_WOOD,v(pt.x,0,pt.z),v(pt.x,pt.y-.3,pt.z),.06)}
  // ---- 船行路径（闭合）：水池 → 提升坡 → 塔顶转向 → 俯冲 → 水池回旋
  const path=new T.CatmullRomCurve3([
    v(2.6,.44,0),v(1.7,.44,-1.15),v(.6,.72,-1.0),v(.1,1.7,-.45),v(-.9,3.0,-.2),v(-2.2,4.5,-.05),v(-2.85,5.3,0),
    v(-2.3,5.2,.05),v(-1.1,4.75,.05),v(.1,3.5,.05),v(1.4,1.75,.05),v(2.3,.72,.05),v(3.0,.44,.7),v(2.6,.44,1.15)
  ],true);
  // ---- 原木船 x2
  const boats=[],bcols=['#b5623a','#c97a46'];
  for(let i=0;i<2;i++){const b=group(p),c=bcols[i];
    capsule(b,c,0,.2,0,.34,.95).rotation.x=Math.PI/2;
    rbox(b,'#8f4a2c',0,.4,0,1.42,.09,.5,.04,false);
    rbox(b,'#8f4a2c',0,.28,-.02,1.7,.12,.78,.06);
    for(const sgn of [-1,1]){rbox(b,c,sgn*.6,.36,0,.18,.36,.6,.06);torusRing(b,MAT_BRASS,sgn*.72,.42,.34,.08,.03,'x',false)}
    rbox(b,cream,0,.5,-.58,.5,.22,.1,.03,false);
    sph(b,MAT_GOLD,0,.8,.8,.09,.12,.09,false);sph(b,bulb,0,.94,.8,.055,false);
    boats.push({g:b,seat:seatAt(b,0,.44,-.06)})}
  // ---- 水花（船俯冲入水时）
  const splash=group(p,2.95,.44,.35);splash.visible=false;
  const splashRings=[0,1,2].map(()=>{const m=new T.MeshBasicMaterial({color:'#eaf8ff',transparent:true,opacity:.9});const r=mesh(splash,new T.TorusGeometry(.5,.075,8,26),m,0,0,0,1,1,1,false);r.rotation.x=Math.PI/2;return r});
  const splashDrops=[];for(let i=0;i<9;i++){const a=i*TAU/9+.3;const m=new T.MeshBasicMaterial({color:'#f2fbff',transparent:true,opacity:.95});const d=mesh(splash,ballG,m,Math.cos(a)*.5,0,Math.sin(a)*.5,.085,.125,.085,false);splashDrops.push({m:d,a})}
  const CYC=13;
  regRide({root:p,name:'激流勇进',short:'激流勇进',icon:'≋',col:'#5cc8ff',cx,cz,rr:5.4,gate:inward(cx,cz,7.0),exit:inward(cx,cz,6.3),duration:9,board:.8,seat:boats[0].seat,sit:true,yoff:0,boardPt:v(cx+4.6,0,cz),hint:'原木船爬上高台，冲进水池溅起大水花！',
    alignDock(){const cur=wrap((this.phase||0)+elapsed/CYC);if(cur>.07&&cur<.95)this.phase=(this.phase||0)-cur+.02},
    tick(e,dt){const base=(this.phase||0)+e/CYC;
      for(let i=0;i<boats.length;i++){const t=wrap(base+i*.5),pt=path.getPointAt(t),tg=path.getTangentAt(t);
        boats[i].g.position.copy(pt);boats[i].g.rotation.y=Math.atan2(tg.x,tg.z);
        boats[i].g.rotation.x=-Math.asin(Math.max(-.5,Math.min(.5,tg.y)))*.45}
      const hit=wrap(base-.72),show=hit<.22;splash.visible=show;
      for(const r of splashRings)r.visible=false;for(const d of splashDrops)d.m.visible=false;
      if(show){const s=hit/.22;
        splashRings.forEach((r,i)=>{const k=(s-i*.14)/.72;if(k>0&&k<1){r.visible=true;r.scale.setScalar(.5+k*2.4);r.material.opacity=(1-k)*.9}});
        splashDrops.forEach((d,i)=>{const k=(s-i*.025)/.8;if(k>0&&k<1){d.m.visible=true;const rr=.4+k*2.0;d.m.position.set(Math.cos(d.a)*rr,.08+Math.sin(Math.PI*k)*1.35,Math.sin(d.a)*rr);d.m.scale.setScalar(1-k*.65)}})}}});}

// a few warm point lights for atmosphere
for(const [x,y,z,c,int] of [[-12.5,5,-5.5,'#ffaf5f',28],[14,4,-4.5,'#ffc86b',26],[8,3,13,'#ff9a6b',22],[0,3,-8,'#ffb0c8',18],[0,3,6,'#ffbe73',20]]){
  const pl=new T.PointLight(c,int,12);pl.position.set(x,y,z);scene.add(pl)}

// ===== 乘坐姿势分配：按设施玩法指定主角姿势（关节骨架与姿势定义见 HERO / POSE_DEF）=====
{
  const POSE_BY_SHORT={
    过山车:'handsUp',小过山车:'handsUp',跳楼机:'handsUp',太空梭:'handsUp',海盗船:'handsUp',大摆锤:'handsUp',
    旋转飞盘:'handsUp',星际风暴:'handsUp',蹦极塔:'handsUp',滑索飞人:'handsUp',飞天扫帚:'handsUp',摩天秋千:'handsUp',
    弹跳飞人:'handsUp',冲浪高手:'handsUp',疯狂巴士:'handsUp',太空火箭:'handsUp',跳跳蛙:'handsUp',激流勇进:'handsUp',彩虹滑道:'handsUp',
    摩天轮:'wave',迷你摩天轮:'wave',旋转木马:'wave',小火车:'wave',游船:'wave',漂流:'wave',缆车:'wave',飞碟:'wave',
    咖啡杯:'wave',叮当电车:'wave',转转雪圈:'wave',飘飘球:'wave',摇摆屋:'wave',香蕉船:'wave',旋转小鸭:'wave',
    卡丁车:'drive',挖掘机:'drive',直升机:'drive',碰碰车:'drive',热气球:'drive',自控飞机:'drive',碰碰船:'drive'
  };
  for(const r of rides){r.pose=POSE_BY_SHORT[r.short]||(r.drive?'drive':(r.sit===false?null:'sit'))}
}
// 统一压低环境反射对漫反射的冲淡，仅保留金属/玻璃/水面的高光质感
(function tuneEnv(){const done=new Set(),boost=new Set([MAT_GOLD,MAT_BRASS,MAT_GLASS,MAT_IRON]);
  scene.traverse(o=>{if(!o.isMesh)return;const ms=Array.isArray(o.material)?o.material:[o.material];for(const m of ms){if(!m||done.has(m)||!m.isMeshStandardMaterial)continue;done.add(m);m.envMapIntensity=m.userData.envI!==undefined?m.userData.envI:(boost.has(m)?.8:(m.map&&m.roughness<.12?.75:.22))}});
})();
buildAO();buildLightPools();
