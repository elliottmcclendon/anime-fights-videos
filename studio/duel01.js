// Duel 01: everything is a pure function of time, so trails/scarves/afterimages just re-sample the past.
const W=1080,H=1920,FPS=30,cv=document.getElementById('c'),g=cv.getContext('2d');
const D=Math.PI/180,clamp=(v,a=0,b=1)=>Math.max(a,Math.min(b,v)),lerp=(a,b,k)=>a+(b-a)*k;
const ss=(a,b,t)=>{const k=clamp((t-a)/(b-a));return k*k*(3-2*k)};
const rnd=n=>{const x=Math.sin(n*127.1+311.7)*43758.5453;return x-Math.floor(x)};
// angles: 0=down, 90=forward, 180=up
const P={
 stand:{l:3,hd:0,aF:[14,24],aB:[-12,4],lF:[12,4],lB:[-14,-12],s:40},
 low:{l:26,hd:-8,aF:[-10,-35],aB:[60,20],lF:[72,-4],lB:[-42,-68],s:-75},
 dash:{l:58,hd:-35,aF:[-35,-55],aB:[-50,-80],lF:[80,5],lB:[-45,-85],s:-85},
 high:{l:-10,hd:5,aF:[160,195],aB:[140,190],lF:[38,-6],lB:[-30,-46],s:240},
 down:{l:32,hd:-10,aF:[72,62],aB:[58,66],lF:[66,0],lB:[-46,-62],s:58},
 lowW:{l:20,hd:-5,aF:[-25,-15],aB:[-5,10],lF:[55,-8],lB:[-35,-55],s:-60},
 up:{l:-6,hd:5,aF:[122,135],aB:[-50,-20],lF:[42,0],lB:[-38,-50],s:155},
 block:{l:-8,hd:4,aF:[62,112],aB:[50,118],lF:[36,-4],lB:[-42,-52],s:168},
 clash:{l:24,hd:-10,aF:[30,112],aB:[18,112],lF:[60,-2],lB:[-48,-62],s:146},
 thrust:{l:36,hd:-15,aF:[88,90],aB:[-60,-80],lF:[74,2],lB:[-52,-66],s:90},
 kick:{l:-34,hd:20,aF:[10,50],aB:[-70,-40],lF:[98,94],lB:[-6,-12],s:-20},
 hit:{l:-38,hd:-25,aF:[75,50],aB:[60,95],lF:[60,30],lB:[35,0],s:110},
 skid:{l:42,hd:-20,aF:[-20,-40],aB:[50,15],lF:[88,10],lB:[-30,-80],s:-70},
 leap:{l:10,hd:-5,aF:[165,200],aB:[150,195],lF:[80,-30],lB:[10,-70],s:245},
 air:{l:28,hd:-10,aF:[70,58],aB:[55,60],lF:[50,-45],lB:[-20,-75],s:50},
 done:{l:40,hd:-20,aF:[92,96],aB:[-70,-85],lF:[82,0],lB:[-55,-72],s:98},
 kneel:{l:30,hd:15,aF:[28,8],aB:[20,40],lF:[88,0],lB:[-5,-92],s:6},
 lie:{l:0,hd:0,aF:[20,30],aB:[-30,-60],lF:[8,0],lB:[-6,-14],s:70},
};
// [t, x, height, pose, rot, ease] ease: 0 smooth, 1 snap(ease-out), 2 accelerate
const A=[[0,-190,0,'stand'],[1.0,-190,0,'stand'],[1.45,-200,0,'low'],[1.8,-205,0,'low'],[1.9,-190,0,'dash'],[2.05,-132,0,'clash',0,2],
 [2.35,-138,0,'clash'],[2.5,-125,0,'high'],[2.62,-100,0,'down',0,2],[2.78,-110,0,'lowW'],[2.95,-120,0,'block',0,1],[3.1,-115,0,'lowW'],[3.22,-90,0,'up',0,2],
 [3.38,-100,0,'high'],[3.5,-130,0,'block',0,1],[3.66,-125,0,'lowW'],[3.78,-85,0,'thrust',0,2],[3.95,-128,0,'clash'],[4.1,-126,0,'clash'],[4.2,-95,0,'hit',0,1],
 [4.5,-420,70,'hit',-40,1],[4.72,-560,0,'skid',0],[5.1,-640,0,'skid',0,1],[5.5,-640,0,'low'],[5.72,-640,0,'block',0,1],[6.0,-650,0,'block'],
 [6.12,-645,0,'lowW'],[6.25,-610,0,'kick',0,2],[6.45,-600,0,'low'],[6.62,-560,260,'lowW'],[6.75,-520,390,'up',0,2],[6.95,-470,470,'leap',-20],[7.1,-440,500,'air',10,2],
 [7.3,-330,560,'lowW'],[7.42,-290,600,'up',0,2],[7.7,-250,690,'leap',-360],[7.95,-235,680,'leap',-360],[8.07,-225,640,'air',-345,2],[8.071,-225,640,'air',15],[8.5,-260,0,'kneel',0,2],
 [8.9,-270,0,'kneel'],[9.3,-290,0,'stand'],[10.2,-290,0,'low'],[10.9,-290,0,'low'],[10.98,-250,0,'dash'],[11.06,195,0,'done',0,1],[12.4,205,0,'done'],[13.1,205,0,'stand'],[16,205,0,'stand']];
const B=[[0,190,0,'stand'],[1.1,190,0,'stand'],[1.5,200,0,'low'],[1.8,205,0,'low'],[1.9,190,0,'dash'],[2.05,132,0,'clash',0,2],
 [2.35,138,0,'clash'],[2.5,120,0,'lowW'],[2.62,130,0,'block',0,1],[2.82,115,0,'high'],[2.95,95,0,'down',0,2],[3.1,115,0,'lowW'],[3.22,130,0,'block',0,1],
 [3.38,110,0,'high'],[3.5,90,0,'down',0,2],[3.66,110,0,'lowW'],[3.78,130,0,'block',0,1],[3.95,128,0,'clash'],[4.08,70,0,'low'],[4.2,55,0,'kick',0,2],
 [4.5,40,0,'low'],[5.0,20,0,'low'],[5.12,-20,60,'leap'],[5.4,-280,330,'leap',-10],[5.58,-420,300,'leap',5],[5.72,-450,60,'air',5,2],[5.85,-440,0,'down'],[6.05,-440,0,'clash'],
 [6.25,-425,10,'hit',0,1],[6.75,-330,440,'hit',-60,1],[7.1,-240,540,'hit',-100,1],[7.42,-90,650,'hit',-160,1],[7.8,-60,690,'hit',-200],[8.07,-50,620,'hit',-240,1],[8.24,20,0,'lie',-275,2],
 [8.45,90,70,'lie',-300],[8.65,150,0,'kneel',-360],[8.651,150,0,'kneel',0],[9.0,160,0,'kneel'],[9.5,190,0,'stand'],[10.2,190,0,'low'],[10.9,190,0,'low'],[10.98,150,0,'dash'],[11.06,-300,0,'done',0,1],
 [12.3,-308,0,'done'],[12.5,-308,0,'kneel'],[13.0,-308,0,'kneel'],[13.5,-290,0,'lie',88,2],[16,-290,0,'lie',88]];
// hits: t, x, y(height), power, colour, freeze seconds
const HITS=[[2.05,0,215,1,.22],[2.62,10,215,.6,.07],[2.95,-15,215,.6,.07],[3.22,15,215,.6,.07],[3.5,-20,215,.6,.07],[3.78,20,200,.8,.1],[4.2,-60,170,1.1,.18,1],
 [5.72,-560,215,1.4,.25],[6.25,-460,170,1,.14,1],[6.75,-400,600,.8,.1,1],[7.1,-320,640,.8,.1,1],[7.42,-170,740,.9,.12,1],[8.07,-110,700,1.3,.25,1],[8.24,20,5,1.8,.16,2]];
const PASS=11.02,END=15.2;
// action clock with hit-stop + slow motion
const clock=[];{let a=0;const left=HITS.map(h=>h[4]);let holdPass=.0;
 while(a<END){clock.push(a);let dt=1/FPS;const i=HITS.findIndex((h,k)=>left[k]>0&&a>=h[0]-1e-6);
  if(i>=0){left[i]-=dt;a+=dt*.06}else{let sp=1;if(a>7.62&&a<7.93)sp=.55;let n=a+dt*sp;const j=HITS.findIndex((h,k)=>left[k]>0&&a<h[0]&&n>=h[0]);if(j>=0)n=HITS[j][0];a=n}}}
window.N=clock.length;window.META={fps:FPS,clock,hits:HITS,pass:PASS};
const face=(who,t)=>who?-1:1; // both keep facing: after the pass they stand back to back
function state(who,t){const K=who?B:A;t=clamp(t,0,15.99);let i=0;while(i<K.length-2&&K[i+1][0]<=t)i++;const a=K[i],b=K[i+1];let k=clamp((t-a[0])/(b[0]-a[0]));
 const e=b[5]||0;k=e==1?1-(1-k)**3:e==2?k*k:k*k*(3-2*k);const p=P[a[3]],q=P[b[3]],m=(u,v)=>lerp(u,v,k),br=Math.sin(t*3+who*2);
 return{x:m(a[1],b[1]),h:m(a[2],b[2]),rot:m(a[4]||0,b[4]||0),l:m(p.l,q.l)+br*1.2,hd:m(p.hd,q.hd),s:m(p.s,q.s)+br*2,
  aF:[m(p.aF[0],q.aF[0])+br*2,m(p.aF[1],q.aF[1])+br*2],aB:p.aB.map((v,n)=>m(v,q.aB[n])),lF:p.lF.map((v,n)=>m(v,q.lF[n])),lB:p.lB.map((v,n)=>m(v,q.lB[n]))}}
function joints(who,t){const s=state(who,t),f=face(who,t),go=(o,a,n)=>({x:o.x+Math.sin(a*D)*n*f,y:o.y+Math.cos(a*D)*n});
 const j={hip:{x:0,y:0}};j.neck=go(j.hip,180-s.l,118);j.sh=go(j.hip,180-s.l,104);j.head=go(j.neck,180-s.l-s.hd,30);
 for(const[n,o,a,l1,l2]of[['aF','sh',s.aF,56,56],['aB','sh',s.aB,56,54],['lF','hip',s.lF,86,88],['lB','hip',s.lB,86,88]]){j[n+1]=go(j[o],a[0],l1);j[n+2]=go(j[n+1],a[1],l2)}
 j.toeF=go(j.lF2,s.lF[1]+80,26);j.toeB=go(j.lB2,s.lB[1]+80,26);j.tip=go(j.aF2,s.s,165);j.butt=go(j.aF2,s.s+180,26);
 const r=s.rot*D*f,c=Math.cos(r),n=Math.sin(r);for(const k in j){const q=j[k];j[k]={x:q.x*c-q.y*n,y:q.x*n+q.y*c}}
 let low=-1e9;for(const k of['hip','neck','head','lF1','lF2','lB1','lB2','toeF','toeB'])low=Math.max(low,j[k].y+(k=='head'?24:k=='hip'||k=='neck'?18:4));
 for(const k in j){j[k].x+=s.x;j[k].y-=low+s.h}j.f=f;j.ang=Math.atan2(j.head.x-j.neck.x,-(j.head.y-j.neck.y));return j}
const COL=[{blade:'#bff4ff',glow:'#25b8ff',scarf:'#ff2f45',scarfD:'#a3142d',eye:'#8ff0ff'},{blade:'#ffe3b0',glow:'#ff7a1a',scarf:'#7c4dff',scarfD:'#43249e',eye:'#ffb13d'}];
const poly=(pts,c)=>{g.fillStyle=c;g.beginPath();pts.forEach((p,i)=>i?g.lineTo(p.x,p.y):g.moveTo(p.x,p.y));g.closePath();g.fill()};
function limb(a,b,wa,wb,c){const d=Math.atan2(b.y-a.y,b.x-a.x),n={x:-Math.sin(d),y:Math.cos(d)};
 poly([{x:a.x+n.x*wa,y:a.y+n.y*wa},{x:b.x+n.x*wb,y:b.y+n.y*wb},{x:b.x-n.x*wb,y:b.y-n.y*wb},{x:a.x-n.x*wa,y:a.y-n.y*wa}],c);
 g.beginPath();g.arc(a.x,a.y,wa,0,7);g.fill();g.beginPath();g.arc(b.x,b.y,wb,0,7);g.fill()}
function body(j,who,c,cB){ // far limbs, torso, near limbs
 const leg=(a,b,t,c)=>{limb(j.hip,a,17,19,c);limb(a,b,18,11,c);const d=Math.atan2(b.y-a.y,b.x-a.x),n={x:-Math.sin(d),y:Math.cos(d)},m={x:lerp(a.x,b.x,.72),y:lerp(a.y,b.y,.72)};
  poly([{x:a.x+n.x*18,y:a.y+n.y*18},{x:m.x+n.x*25,y:m.y+n.y*25},{x:m.x-n.x*25,y:m.y-n.y*25},{x:a.x-n.x*18,y:a.y-n.y*18}],c);limb(b,t,8,5,c)};
 const arm=(a,b,c)=>{limb(j.sh,a,13,11,c);limb(a,b,11,7,c);const m={x:lerp(a.x,b.x,.7),y:lerp(a.y,b.y,.7)};poly([{x:a.x-11,y:a.y},{x:a.x+11,y:a.y},{x:m.x+9,y:m.y+17},{x:m.x-12,y:m.y+20}],c)};
 arm(j.aB1,j.aB2,cB);leg(j.lB1,j.lB2,j.toeB,cB);
 limb(j.hip,j.sh,19,25,c);limb(j.sh,j.neck,20,9,c);leg(j.lF1,j.lF2,j.toeF,c);
 g.save();g.translate(j.head.x,j.head.y);g.rotate(j.ang);g.scale(j.f,1);g.fillStyle=c;
 g.beginPath();g.moveTo(-18,-16);g.quadraticCurveTo(2,-30,18,-12);g.lineTo(21,3);g.lineTo(15,20);g.lineTo(6,25);g.lineTo(-14,16);g.closePath();g.fill();
 g.beginPath();if(who==0){const S=[[20,-6],[34,-26],[14,-26],[20,-52],[0,-34],[-10,-62],[-18,-32],[-44,-46],[-32,-20],[-58,-14],[-32,-2],[-44,16],[-14,14]];S.forEach((p,i)=>i?g.lineTo(...p):g.moveTo(...p))}
 else{[[21,-2],[26,-20],[10,-34],[-14,-34],[-30,-16],[-26,12],[-12,18]].forEach((p,i)=>i?g.lineTo(...p):g.moveTo(...p));g.moveTo(8,-30);g.quadraticCurveTo(22,-40,30,-64);g.quadraticCurveTo(2,-54,-6,-30)}
 g.closePath();g.fill();g.restore();
 arm(j.aF1,j.aF2,c)}
function ribbon(who,t,off,len,w,c,sway){const p=[],f=face(who,t);for(let i=0;i<=16;i++){const k=i/16,q=joints(who,t-k*.26);const n=q.neck;
  const n0=joints(who,t).neck,dx=n.x-n0.x,dy=n.y-n0.y,cl=Math.min(1,k*len*.8/(Math.hypot(dx,dy)+1e-6));p.push({x:n0.x+dx*cl-f*(k*len)*(1-.45*Math.min(1,Math.hypot(dx,dy)/200)),y:n0.y+dy*cl+off+k*24+Math.sin(t*7-k*6+sway)*k*26-k*k*len*.12})}
 const L=[],R=[];p.forEach((q,i)=>{const k=i/16,ww=w*(.55+k*.7),a=p[Math.max(0,i-1)],b=p[Math.min(16,i+1)],d=Math.atan2(b.y-a.y,b.x-a.x);L.push({x:q.x-Math.sin(d)*ww,y:q.y+Math.cos(d)*ww});R.unshift({x:q.x+Math.sin(d)*ww,y:q.y-Math.cos(d)*ww})});poly([...L,...R],c)}
function trail(who,t,span=.13,al=1){const n=40,T=[];for(let i=0;i<=n;i++){const j=joints(who,t-span*i/n);T.push([j.tip,{x:lerp(j.aF2.x,j.tip.x,.3),y:lerp(j.aF2.y,j.tip.y,.3)}])}
 let sp=Math.hypot(T[0][0].x-T[11][0].x,T[0][0].y-T[11][0].y);if(sp<25)return;g.save();g.globalCompositeOperation='lighter';
 for(let i=0;i<n;i++){const k=1-i/n;g.globalAlpha=al*k*k*clamp(sp/140)*.85;poly([T[i][0],T[i+1][0],T[i+1][1],T[i][1]],COL[who].glow);if(i<18){g.globalAlpha*=(1-i/18)*.7;poly([T[i][0],T[i+1][0],T[i+1][1],T[i][1]],COL[who].blade)}void(0)}g.restore()}
function fighter(who,t,o={}){const j=joints(who,t),C=COL[who];
 if(!o.ghost){ribbon(who,t,6,who?95:150,8,C.scarfD,1.3);ribbon(who,t,2,who?80:170,9,C.scarf,0);trail(who,t)}
 // sword
 const broken=who==1&&t>PASS&&!o.ghost,tip=broken?{x:lerp(j.aF2.x,j.tip.x,.42),y:lerp(j.aF2.y,j.tip.y,.42)}:j.tip;
 const sword=()=>{g.save();g.lineCap='round';g.strokeStyle=C.glow;g.lineWidth=7;g.shadowColor=C.glow;g.shadowBlur=o.ghost?0:34;g.beginPath();g.moveTo(j.aF2.x,j.aF2.y);g.lineTo(tip.x,tip.y);g.stroke();g.shadowBlur=0;g.strokeStyle=C.blade;g.lineWidth=3.5;g.stroke();
  g.strokeStyle='#0a0610';g.lineWidth=8;g.beginPath();g.moveTo(j.aF2.x,j.aF2.y);g.lineTo(j.butt.x,j.butt.y);g.stroke();g.restore()};
 if(o.ghost){g.save();g.globalAlpha=o.a;g.globalCompositeOperation='lighter';body(j,who,C.glow,C.glow);g.restore();return}
 sword();
 g.save();g.translate(who?-3.5:3.5,-3);body(j,who,o.rim||'#ff8f6b',o.rim||'#ff8f6b');g.restore();body(j,who,'#0d0814','#150c1f');
 limb({x:j.neck.x-10,y:j.neck.y+3},{x:j.neck.x+10,y:j.neck.y+3},8,8,C.scarf);
 const dead=who==1&&t>12.9;if(!dead){g.save();g.translate(j.head.x,j.head.y);g.rotate(j.ang);g.scale(j.f,1);g.fillStyle=C.eye;g.shadowColor=C.glow;g.shadowBlur=22;g.beginPath();g.moveTo(5,-3);g.lineTo(19,-6);g.lineTo(18,0);g.closePath();g.fill();g.fill();g.restore()}
 g.fillStyle='#0d0814';g.beginPath();g.arc(j.aF2.x,j.aF2.y,8,0,7);g.fill()}
// camera keys: t,x,y(height),zoom
const CAM=[[0,0,300,1.55],[.95,0,280,1.75],[1.8,0,240,1.9],[2.05,0,215,2.6],[2.4,0,225,2.1],[3.7,0,215,2.25],[4.2,-20,205,2.5],[4.6,-250,250,1.45],[5.1,-340,300,1.4],[5.72,-545,190,2.15],[6.2,-540,190,2.2],[6.75,-420,560,1.8],[7.42,-200,720,1.8],[7.9,-150,790,2.0],[8.07,-140,740,2.0],[8.26,-40,190,1.7],[8.9,-60,220,1.55],[9.6,-50,260,1.7],[10.9,-50,200,2.0],[11.06,-50,230,1.1],[12.4,-50,240,1.18],[14,-50,300,1.22],[16,-50,310,1.24]];
function cam(t){let i=0;while(i<CAM.length-2&&CAM[i+1][0]<=t)i++;const a=CAM[i],b=CAM[i+1],k=ss(a[0],b[0],t);return[1,2,3].map(n=>lerp(a[n],b[n],k))}
const layer=(cx,cy,z,p,fn)=>{g.save();g.translate(W/2,H*.56);g.scale(lerp(1.5,z,p),lerp(1.5,z,p));g.translate(-cx*p,cy*p);fn();g.restore()};
function ridge(seed,base,amp,c,x0=-1800,x1=1800){g.fillStyle=c;g.beginPath();g.moveTo(x0,2500);for(let x=x0;x<=x1;x+=20)g.lineTo(x,-base-amp*(Math.sin(x*.004+seed)*.5+Math.sin(x*.011+seed*2)*.3+Math.sin(x*.031+seed*3)*.12+.5));g.lineTo(x1,2500);g.fill()}
function bg(t,v,cx,cy,z){const fin=ss(8.9,10.4,t),sky=g.createLinearGradient(0,0,0,H*.75);
 const mix=(a,b)=>`rgb(${a.map((q,i)=>Math.round(lerp(q,b[i],fin)))})`;
 sky.addColorStop(0,mix([24,8,48],[8,8,34]));sky.addColorStop(.45,mix([122,20,72],[40,20,92]));sky.addColorStop(.8,mix([255,92,62],[196,52,104]));sky.addColorStop(1,mix([255,178,96],[255,130,120]));g.fillStyle=sky;g.fillRect(0,0,W,H);
 layer(cx,cy,z,.12,()=>{g.fillStyle='#fff';for(let i=0;i<70;i++){g.globalAlpha=.25+.5*rnd(i)*Math.abs(Math.sin(v+i));g.fillRect(rnd(i+9)*1100-550,-rnd(i+99)*700-150,2,2)}g.globalAlpha=1;
  const m=g.createRadialGradient(0,-215,140,0,-215,430);m.addColorStop(0,'rgba(255,200,140,.6)');m.addColorStop(1,'rgba(255,120,90,0)');g.fillStyle=m;g.fillRect(-900,-900,1800,1400);
  const r=g.createLinearGradient(0,-420,0,0);r.addColorStop(0,'#fff3d6');r.addColorStop(1,'#ffb07a');g.fillStyle=r;g.beginPath();g.arc(0,-215,205,0,7);g.fill();
  g.fillStyle='rgba(230,130,90,.22)';for(const[a,b,c]of[[-70,-290,40],[60,-230,58],[-30,-150,30],[100,-330,22],[-120,-190,20]]){g.beginPath();g.arc(a,b,c,0,7);g.fill()}
  for(let i=0;i<9;i++){g.fillStyle=`rgba(${i%2?'90,16,66':'255,150,110'},.${i%2?4:2})`;const x=((rnd(i+3)*1500+v*(8+i*2))%1500)-750,y=-40-rnd(i+20)*520,w=150+rnd(i)*180;g.beginPath();g.ellipse(x,y,w,7+rnd(i+5)*9,0,0,7);g.ellipse(x+w*.3,y-9,w*.5,9,0,0,7);g.fill()}});
 layer(cx,cy,z,.25,()=>ridge(1,60,130,mix([128,30,72],[74,28,88])));layer(cx,cy,z,.42,()=>{ridge(4,25,90,mix([78,16,58],[44,18,66]))});
 layer(cx,cy,z,.65,()=>{const c=mix([42,10,42],[24,10,44]);ridge(7,8,30,c);g.fillStyle=c;// torii gates
  for(const[x,s]of[[-360,1],[250,.8]]){g.save();g.translate(x,0);g.scale(s,s);g.fillRect(-95,-300,20,320);g.fillRect(75,-300,20,320);g.fillRect(-120,-245,240,16);g.beginPath();g.moveTo(-160,-335);g.quadraticCurveTo(0,-300,160,-335);g.lineTo(148,-298);g.quadraticCurveTo(0,-280,-148,-298);g.fill();g.fillRect(-10,-290,20,50);g.restore()}});
}
function ground(t,v){const q=g.createLinearGradient(0,0,0,500);q.addColorStop(0,'#1d0a26');q.addColorStop(1,'#050208');g.fillStyle=q;g.fillRect(-3000,-2,6000,2500);g.fillStyle='rgba(255,140,100,.5)';g.fillRect(-3000,-3,6000,2.5);
 g.strokeStyle='#160820';g.lineWidth=3;g.beginPath();for(let i=0;i<620;i++){const x=i*5-1650+rnd(i)*5,h=9+rnd(i+7)*24;g.moveTo(x,2);g.quadraticCurveTo(x+2,-h*.6,x+7+Math.sin(v*4+x*.02)*7,-h)}g.stroke();
 if(t>8.24){const k=ss(8.24,8.3,t);g.strokeStyle='#ff7a3a';g.lineWidth=2.5;g.globalAlpha=.9*(1-ss(8.6,10.5,t))+.12;for(let i=0;i<11;i++){let x=20,y=6;g.beginPath();g.moveTo(x,y);const d=(i/10*2-1);for(let n=0;n<6;n++){x+=(d*48+(rnd(i*9+n)-.5)*34)*k;y+=(6+rnd(i+n*5)*22*(1-Math.abs(d)*.6))*k;g.lineTo(x,y)}g.stroke()}g.globalAlpha=1}}
function fx(h,i,t,v,hv){const[ht,x,y,pw,,kind]=h,e=t-ht,ev=v-hv;if(ev<-.001||ev>1.4)return;g.save();g.translate(x,-y);g.globalCompositeOperation='lighter';
 if(ev<.34){const k=ev/.34,a=1-k;g.globalAlpha=a;g.strokeStyle='#fff';g.lineWidth=16*a*pw;g.beginPath();g.ellipse(0,0,(30+240*(1-(1-k)**3))*pw,(30+240*(1-(1-k)**3))*pw*(kind==2?.18:.8),kind==2?0:.5,0,7);g.stroke();
  const f=clamp(1-ev/.16);if(f>0){g.globalAlpha=f;g.fillStyle='#fff';g.rotate(rnd(i)*3);g.beginPath();for(let n=0;n<16;n++){const r=(n%2?16:90+rnd(n+i*7)*130)*pw*(.5+f*.6);g.lineTo(Math.cos(n*Math.PI/8)*r,Math.sin(n*Math.PI/8)*r)}g.fill();g.setTransform(g.getTransform())}}
 g.restore();g.save();g.translate(x,-y);g.globalCompositeOperation='lighter';g.lineCap='round';
 for(let n=0;n<46*pw;n++){const s=rnd(n+i*50),a=kind==2?-Math.PI*rnd(n+i*31):rnd(n+i*31)*6.283,vv=(180+s*760)*pw,T=ev,l=.25+rnd(n*3+i)*.6;if(T>l)continue;const dr=1-Math.exp(-T*4),dr2=1-Math.exp(-Math.max(0,T-.03)*4),p=q=>[Math.cos(a)*vv*q/4*1.3,Math.sin(a)*vv*q/4*1.3];const A=p(dr),B=p(dr2);g.globalAlpha=1-T/l;g.strokeStyle=n%3?'#ffb347':'#fff6d8';g.lineWidth=1.5+s*3;g.beginPath();g.moveTo(A[0],A[1]+420*T*T);g.lineTo(B[0],B[1]+420*Math.max(0,T-.03)**2);g.stroke()}
 g.restore()}
function dust(x,t0,t,pw,sd){const e=t-t0;if(e<0||e>1.3)return;g.save();for(let n=0;n<26;n++){const s=n%2?1:-1,k=1-Math.exp(-e*3.5),r=(16+rnd(n+sd)*36)*pw*(.4+k);g.globalAlpha=.34*(1-e/1.3);g.fillStyle=n%3?'#7c3550':'#d9825f';g.beginPath();g.arc(x+s*rnd(n+sd+4)*330*pw*k,-r*.5-rnd(n+sd+8)*110*pw*k,r,0,7);g.fill()}g.restore()}
function aura(who,t,a,v){if(a<=0)return;const j=joints(who,t);g.save();g.globalCompositeOperation='lighter';const c=COL[who].glow,q=g.createRadialGradient(j.hip.x,j.hip.y-20,10,j.hip.x,j.hip.y-20,210);q.addColorStop(0,c);q.addColorStop(1,'transparent');g.globalAlpha=.55*a;g.fillStyle=q;g.fillRect(j.hip.x-220,j.hip.y-240,440,440);
 for(let n=0;n<34;n++){const l=(v*1.7+rnd(n+who*40))%1,x=j.hip.x+(rnd(n+who*7)-.5)*190*(1-l*.5),y=-l*380;g.globalAlpha=a*Math.sin(l*3.14)*.85;g.fillStyle=n%4?c:'#fff';g.beginPath();g.moveTo(x-5,y);g.lineTo(x,y-34-rnd(n)*50);g.lineTo(x+5,y);g.fill()}g.restore()}
function lines(a,cx,cy,v,c='#fff'){if(a<=0)return;const fr=Math.floor(v*20);g.save();g.translate(cx,cy);g.fillStyle=c;g.globalAlpha=a;for(let i=0;i<64;i++){const an=(i+rnd(i+fr*3))/64*6.283,r=560+rnd(i+fr*7)*420,w=.006+rnd(i+fr)*.016;g.beginPath();g.moveTo(Math.cos(an)*r,Math.sin(an)*r);g.lineTo(Math.cos(an-w)*2000,Math.sin(an-w)*2000);g.lineTo(Math.cos(an+w)*2000,Math.sin(an+w)*2000);g.fill()}g.restore()}
function text(s,y,size,a,c='#fff'){if(a<=0)return;g.save();g.globalAlpha=a;g.font=`italic 900 ${size}px Inter`;g.textAlign='center';g.lineJoin='round';g.strokeStyle='#12061c';g.lineWidth=size*.2;g.strokeText(s,W/2,y);g.fillStyle=c;g.fillText(s,W/2,y);g.restore()}
const vt=a=>clock.findIndex(q=>q>=a-1e-6)/FPS,HV=HITS.map(h=>vt(h[0])),PV=vt(PASS);
window.draw=n=>{const t=clock[n],v=n/FPS;let[cx,cy,z]=cam(t);
 let sh=0;HV.forEach((h,i)=>{const e=v-h;if(e>=0&&e<.5)sh+=HITS[i][3]*26*(1-e/.5)**2});if(t>10&&t<10.9)sh+=5*ss(10,10.9,t);
 g.setTransform(1,0,0,1,0,0);g.globalAlpha=1;g.save();g.translate(W/2,H/2);g.rotate((rnd(n+5)-.5)*sh*.0012);g.scale(1.05,1.05);g.translate(-W/2+(rnd(n)-.5)*sh*2,-H/2+(rnd(n+77)-.5)*sh*2);
 const pe=v-PV,frozen=pe>=0&&pe<.5; // the crossing: stark two-tone frame
 if(frozen){g.fillStyle='#f6f1ea';g.fillRect(-60,-60,W+120,H+120)}else bg(t,v,cx,cy,z);
 layer(cx,cy,z,1,()=>{if(frozen){g.fillStyle='#08040c';g.fillRect(-3000,0,6000,2500)}else ground(t,v);
  const pw=Math.max(ss(1.1,1.7,t)*(1-ss(1.95,2.1,t))*.6,ss(9.4,10.6,t)*(1-ss(10.95,11,t)));aura(0,t,pw,v);aura(1,t,pw,v);
  dust(-190,1.9,t,.8,1);dust(190,1.9,t,.8,2);dust(-560,4.68,t,1,3);dust(-600,4.9,t,.8,9);dust(-640,5.74,t,1.3,4);dust(-560,6.5,t,.9,5);dust(20,8.24,t,2.1,6);dust(-260,8.5,t,.8,7);dust(-308,12.5,t,.6,8);dust(-290,13.42,t,.9,11);
  const order=[1,0];for(const w of order){if(frozen){const o=joints(w,11.06);body(o,w,'#08040c','#08040c');g.strokeStyle='#08040c';g.lineWidth=6;g.beginPath();g.moveTo(o.aF2.x,o.aF2.y);g.lineTo(o.tip.x,o.tip.y);g.stroke();continue}
   const s0=state(w,t),s1=state(w,t-.06),sp=Math.hypot(s0.x-s1.x,s0.h-s1.h);if(sp>28)for(let k=4;k>0;k--)fighter(w,t-k*.032,{ghost:1,a:.2*(1-k/5)*clamp(sp/70)});
   fighter(w,t,{rim:t>9.6?'#ff8fb0':'#ff9a70'})}
  if(t>PASS&&!frozen){const e=pe-.5,k=Math.min(e,1.02);// spinning blade shard
   g.save();const y=-(210+330*k-520*k*k*.98),x=-110+k*70;g.translate(x,Math.min(y,-34));g.rotate(e<1.02?e*17:.12);g.strokeStyle='#ff7a1a';g.lineWidth=7;g.shadowColor='#ff7a1a';g.shadowBlur=25;g.beginPath();g.moveTo(0,-46);g.lineTo(0,46);g.stroke();g.strokeStyle='#ffe3b0';g.lineWidth=3;g.stroke();g.restore()}
  HITS.forEach((h,i)=>fx(h,i,t,v,HV[i]))});
 if(!frozen){// drifting petals
  for(let i=0;i<46;i++){const d=.5+rnd(i)*1.3,x=((rnd(i+1)*1400+v*150*d-cx*d*.6)%1400+1400)%1400-160,y=((rnd(i+2)*2100+v*95*d+cy*d*.8)%2100+2100)%2100-90;g.save();g.translate(x,y);g.rotate(v*2*d+i);g.globalAlpha=.8;g.fillStyle=i%3?'#ff9db0':'#ffd0c4';g.beginPath();g.ellipse(0,0,9*d,4*d*Math.abs(Math.sin(v*3+i))+1,0,0,7);g.fill();g.restore()}}
 if(pe>=.0&&pe<1.1){const k=clamp(pe/.07),a=pe<.5?1:1-(pe-.5)/.6;g.save();g.globalAlpha=a;g.translate(W/2,H*.47);g.rotate(-.2);g.fillStyle=pe<.5?'#e5112d':'#fff';const w=pe<.5?15:15*a;g.beginPath();g.moveTo(-800,0);g.quadraticCurveTo(0,-w*1.6,-800+1600*k,0);g.quadraticCurveTo(0,w*1.6,-800,0);g.fill();g.restore()}
 let la=0;HV.forEach((h,i)=>{const e=v-h;if(e>=0&&e<.22&&HITS[i][3]>=.8)la=Math.max(la,.8*(1-e/.22))});if(t>1.85&&t<2.05)la=.7;if(t>10&&t<PASS)la=Math.max(la,.55*ss(10,10.8,t));lines(la,W/2,H*.5,v);
 g.restore();
 HV.forEach((h,i)=>{const f=Math.round((v-h)*FPS);if(HITS[i][3]>=1&&f==1){g.globalCompositeOperation='difference';g.fillStyle='#fff';g.fillRect(0,0,W,H);g.globalCompositeOperation='saturation';g.fillStyle='#777';g.fillRect(0,0,W,H);g.globalCompositeOperation='source-over'}});
 const vg=g.createRadialGradient(W/2,H/2,650,W/2,H/2,1250);vg.addColorStop(0,'transparent');vg.addColorStop(1,'rgba(8,0,16,.6)');if(!frozen){g.fillStyle=vg;g.fillRect(0,0,W,H)}
 const o=1-ss(1.55,1.8,t);text('ONLY ONE',400,118,o);text('WALKS AWAY',525,118,o*ss(.35,.5,t),'#ff4a55');
 text('WHO’S NEXT?',420,122,ss(13.6,13.9,t));
};
