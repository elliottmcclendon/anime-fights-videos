// Loads the VRM fighter, recolours it, and poses it with full-body IK. Author space: +z forward, +y up, +x = character's left.
import * as T from 'three';import{GLTFLoader}from'three/examples/jsm/loaders/GLTFLoader.js';import{VRMLoaderPlugin}from'@pixiv/three-vrm';
const V=(x,y,z)=>new T.Vector3(x,y,z),Q=()=>new T.Quaternion(),D=Math.PI/180,RY=Q().setFromAxisAngle(V(0,1,0),Math.PI),RYi=RY.clone().invert();
const eul=(x,y,z)=>Q().setFromEuler(new T.Euler(x*D,y*D,z*D,'YXZ'));
export const lerp=(a,b,k)=>a+(b-a)*k;
function recolour(tex,fn){const i=tex.image,c=document.createElement('canvas');c.width=i.width;c.height=i.height;const g=c.getContext('2d');g.drawImage(i,0,0);const d=g.getImageData(0,0,c.width,c.height),p=d.data;for(let n=0;n<p.length;n+=4){const l=(p[n]*.3+p[n+1]*.59+p[n+2]*.11)/255,o=fn(l,p[n]/255,p[n+1]/255,p[n+2]/255);p[n]=o[0]*255;p[n+1]=o[1]*255;p[n+2]=o[2]*255}g.putImageData(d,0,0);const t=tex.clone();t.source=new T.Source(c);t.needsUpdate=true;return t}
export async function load(look){const l=new GLTFLoader();l.register(p=>new VRMLoaderPlugin(p));const v=(await l.loadAsync('models/fighter.vrm')).userData.vrm;
 const cache=new Map();v.scene.traverse(o=>{if(!o.isMesh)return;o.frustumCulled=false;{const nm=[].concat(o.material)[0].name,e=/Tops/.test(nm)?.009:/Bottoms/.test(nm)?.005:0;if(e&&!o.geometry.__e){o.geometry.__e=1;const a=o.geometry.attributes.position,n=o.geometry.attributes.normal,seen=new Set(o.geometry.index.array);for(const i of seen)a.setXYZ(i,a.getX(i)+n.getX(i)*e,a.getY(i)+n.getY(i)*e,a.getZ(i)+n.getZ(i)*e)}}o.castShadow=true;o.receiveShadow=false;for(const m of[].concat(o.material)){const k=/Hair/.test(m.name)?'hair':/Tops/.test(m.name)?'top':/Bottoms/.test(m.name)?'pants':/Iris/.test(m.name)?'eye':/Brow|Eyelash|Eyeline/.test(m.name)?'brow':/SKIN/.test(m.name)?'skin':null;
  if(k&&look[k]&&m.map&&!m.__d){m.__d=1;const id=m.map.uuid+k;if(!cache.has(id))cache.set(id,recolour(m.map,look[k]));m.map=cache.get(id);if(m.shadeMultiplyTexture)m.shadeMultiplyTexture=m.map;if(look.shade?.[k]&&m.shadeColorFactor)m.shadeColorFactor.set(look.shade[k])}
  if(m.color&&!m.__c){m.__c=1;if(k=='top'||k=='pants'){m.color.set('#fff');m.shadeColorFactor?.set('#8a8494')}m.color.multiplyScalar(k=='eye'?.8:.6);if(m.shadeColorFactor)m.shadeColorFactor.multiplyScalar(.5)}
  if(m.outlineWidthFactor!==undefined&&m.isOutline)m.outlineWidthFactor=Math.max(m.outlineWidthFactor,.0016)}});
 const g=new T.Group(),inner=new T.Group();inner.add(v.scene);v.scene.rotation.y=Math.PI;g.add(inner);g.updateMatrixWorld(true);
 const H=v.humanoid,names=['hips','spine','chest','upperChest','neck','head','leftShoulder','leftUpperArm','leftLowerArm','leftHand','rightShoulder','rightUpperArm','rightLowerArm','rightHand','leftUpperLeg','leftLowerLeg','leftFoot','leftToes','rightUpperLeg','rightLowerLeg','rightFoot','rightToes'];
 const has=n=>!!H.getNormalizedBoneNode(n),rp={};for(const n of names)if(has(n))rp[n]=H.getNormalizedBoneNode(n).getWorldPosition(V());
 const chest=has('upperChest')?'upperChest':'chest',par={spine:'hips',chest:'spine',upperChest:'chest',neck:chest,head:'neck'};for(const s of['left','right'])Object.assign(par,{[s+'Shoulder']:chest,[s+'UpperArm']:s+'Shoulder',[s+'LowerArm']:s+'UpperArm',[s+'Hand']:s+'LowerArm',[s+'UpperLeg']:'hips',[s+'LowerLeg']:s+'UpperLeg',[s+'Foot']:s+'LowerLeg'});
 for(const s of['left','right'])for(const f of['Index','Middle','Ring','Little','Thumb'])for(const j of f=='Thumb'?['Proximal','Distal']:['Proximal','Intermediate','Distal']){const n=H.getNormalizedBoneNode(s+f+j);if(n)n.userData.curl=[s=='left'?1:-1,f=='Thumb'?.6:1,f=='Thumb']}
 const fingers=[];v.scene.traverse(o=>o.userData.curl&&fingers.push(o));
 const G={},P={};const setG=(n,q)=>{G[n]=q.clone();const pq=par[n]?G[par[n]]:Q();H.getNormalizedBoneNode(n).quaternion.copy(RYi).multiply(pq.clone().invert()).multiply(q).multiply(RY)};
 const fk=n=>P[n]=rp[n].clone().sub(rp[par[n]]).applyQuaternion(G[par[n]]).add(P[par[n]]);
 const basis=(d,p)=>{const x=d.clone().normalize(),y=p.clone().addScaledVector(x,-p.dot(x));if(y.lengthSq()<1e-6)y.set(.01,.3,1).addScaledVector(x,-(.01*x.x+.3*x.y+x.z));y.normalize();return new T.Matrix4().makeBasis(x,y,V().crossVectors(x,y))};
 function limb(a,b,c,target,pole,restPole){fk(a);const o=P[a],l1=rp[b].distanceTo(rp[a]),l2=rp[c].distanceTo(rp[b]),t=target.clone().sub(o);const d=T.MathUtils.clamp(t.length(),.12,(l1+l2)*.998);t.normalize();
  const x=(l1*l1-l2*l2+d*d)/(2*d),h=Math.sqrt(Math.max(0,l1*l1-x*x)),pp=pole.clone().addScaledVector(t,-pole.dot(t)).normalize(),m=t.clone().multiplyScalar(x).addScaledVector(pp,h),e=t.clone().multiplyScalar(d).sub(m);
  const r=(n,k,dir)=>setG(n,Q().setFromRotationMatrix(basis(dir,pp).multiply(basis(rp[k].clone().sub(rp[n]),restPole).invert())));r(a,b,m);P[b]=o.clone().add(m);r(b,c,e);P[c]=P[b].clone().add(e)}
 const f={vrm:v,group:g,P,rp,scale:look.scale||1};g.scale.setScalar(f.scale);
 f.raw=n=>H.getRawBoneNode(n);
 f.world=n=>f.raw(n).getWorldPosition(V());
 f.pose=(p,root)=>{ // p: hip,tor[pitch,yaw,roll],hy,head[pitch,yaw],hL,hR,fL,fR,fp[L,R],fist
  g.position.set(root.x,root.y,root.z);g.rotation.y=root.yaw*D;const W=eul(root.pitch||0,0,root.roll||0),hip=V(...p.hip);const w=a=>V(...a).sub(hip).applyQuaternion(W).add(hip);
  P.hips=hip.clone();H.getNormalizedBoneNode('hips').position.copy(hip).applyQuaternion(RYi);setG('hips',W.clone().multiply(eul(p.tor[0]*.25,p.hy,0)));
  const sp=['spine','chest','upperChest'].filter(has);sp.forEach((n,i)=>{fk(n);const k=(i+1)/sp.length;setG(n,W.clone().multiply(eul(p.tor[0]*(.25+.75*k),lerp(p.hy,p.tor[1],k),p.tor[2]*k)))});
  fk('neck');const hq=W.clone().multiply(eul(p.head[0],p.head[1],p.head[2]||0));setG('neck',G[chest].clone().slerp(hq,.5));fk('head');setG('head',hq);
  for(const[s,m,h,ft,i]of[['left',1,p.hL,p.fL,0],['right',-1,p.hR,p.fR,1]]){fk(s+'Shoulder');const tg=w(h),reach=tg.clone().sub(P[s+'Shoulder']).normalize();
   setG(s+'Shoulder',G[chest].clone().multiply(eul(0,-m*T.MathUtils.clamp(reach.z,-.5,1)*18,m*T.MathUtils.clamp(reach.y,-.3,1)*16)));
   limb(s+'UpperArm',s+'LowerArm',s+'Hand',tg,V(m*(p.elb??.55),-.75,-.55).applyQuaternion(G[chest]),V(0,0,-1));setG(s+'Hand',G[s+'LowerArm']);
   limb(s+'UpperLeg',s+'LowerLeg',s+'Foot',w([ft[0],ft[1]+.085,ft[2]]),V(m*.22,.15,1).applyQuaternion(G.hips),V(0,0,1));setG(s+'Foot',W.clone().multiply(eul(p.fp[i],m*18,0)))}
  for(const n of fingers){const[s,k,th]=n.userData.curl;n.quaternion.setFromAxisAngle(th?V(0,1,0):V(0,0,1),(th?s:s)*k*(p.fist??1)*1.35)}};
 f.expr=o=>{for(const k of['angry','happy','sad','blink','aa','ih','relaxed','oh'])v.expressionManager.setValue(k,o[k]||0)};
 f.update=dt=>{v.update(Math.max(dt,1e-4));g.updateMatrixWorld(true)};return f}
// Verlet cloth sheet pinned along its top edge
export class Cloth{constructor(nx,ny,len,pin,width,mat,taper=1){this.nx=nx;this.ny=ny;this.pin=pin;this.dy=len/(ny-1);this.p=[];this.o=[];this.w=width;this.taper=taper;this.init=false;const g=this.geo=new T.BufferGeometry();g.setAttribute('position',new T.BufferAttribute(new Float32Array(nx*ny*3),3));const ix=[],uv=[];for(let y=0;y<ny;y++)for(let x=0;x<nx;x++){uv.push(x/(nx-1),y/(ny-1));if(x<nx-1&&y<ny-1){const a=y*nx+x;ix.push(a,a+nx,a+1,a+1,a+nx,a+nx+1)}}g.setIndex(ix);g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));this.mesh=new T.Mesh(g,mat);this.mesh.castShadow=true;this.mesh.frustumCulled=false}
 step(dt,caps,wind,down){const{nx,ny,p,o}=this,top=this.pin(),fl=.02;if(!this.init||p[0].distanceTo(top[0].p)>1.2){for(let y=0;y<ny;y++)for(let x=0;x<nx;x++){const q=top[x].p.clone().addScaledVector(down,y*this.dy).addScaledVector(top[x].n,y*this.dy*.35);p[y*nx+x]=q;o[y*nx+x]=q.clone()}this.init=true}
  const n=6,h=dt/n;if(h>1e-6)for(let s=0;s<n;s++){for(let i=nx;i<nx*ny;i++){const v=p[i].clone().sub(o[i]).multiplyScalar(.985);if(v.length()>.16)v.setLength(.16);o[i].copy(p[i]);p[i].add(v).addScaledVector(wind,h*h).add(V(0,-9.8*h*h,0))}
   for(let x=0;x<nx;x++)p[x].copy(top[x].p).lerp(o[x],1-(s+1)/n);
   for(let k=0;k<5;k++){for(let y=0;y<ny;y++)for(let x=0;x<nx;x++){const i=y*nx+x;if(y)this.c(i-nx,i,this.dy,y==1);if(x<nx-1&&y)this.c(i,i+1,this.w(x)*lerp(1,this.taper,y/(ny-1)),false);if(y>1)this.c(i-2*nx,i,this.dy*1.9,y==2,true)}
    for(let i=nx;i<nx*ny;i++){for(const[a,b,r]of caps){const ab=b.clone().sub(a),t=T.MathUtils.clamp(p[i].clone().sub(a).dot(ab)/ab.lengthSq(),0,1),c=a.clone().addScaledVector(ab,t),d=p[i].clone().sub(c),l=d.length();if(l<r&&l>1e-5)p[i].addScaledVector(d,(r-l)/l)}if(p[i].y<fl)p[i].y=fl}}
   for(let x=0;x<nx;x++)o[x].copy(top[x].p)}
  const a=this.geo.attributes.position;p.forEach((q,i)=>a.setXYZ(i,q.x,q.y,q.z));a.needsUpdate=true;this.geo.computeVertexNormals()}
 c(i,j,r,pin,min){const a=this.p[i],b=this.p[j],d=b.clone().sub(a),l=d.length();if(l<1e-6||min&&l>r)return;d.multiplyScalar((l-r)/l);if(pin)b.sub(d);else{a.addScaledVector(d,.5);b.addScaledVector(d,-.5)}}}
