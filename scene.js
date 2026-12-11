import * as THREE from 'three';
import {OrbitControls} from 'three/addons/controls/OrbitControls.js';

const host=document.getElementById('stage'),cv=document.getElementById('three');
const angIn=document.getElementById('ang'),spdIn=document.getElementById('spd');
let renderer;
try{renderer=new THREE.WebGLRenderer({canvas:cv,antialias:true,alpha:true});}
catch(e){host.insertAdjacentHTML('beforeend','<p style="position:absolute;inset:0;display:grid;place-items:center;color:#a3acb9">Tu navegador no soporta WebGL. Usa el simulador de abajo.</p>');throw e;}
renderer.setPixelRatio(Math.min(devicePixelRatio,2));
renderer.shadowMap.enabled=true;
const scene=new THREE.Scene();
const camera=new THREE.PerspectiveCamera(40,1,.1,100);
camera.position.set(2.2,1.6,5.2);
const controls=new OrbitControls(camera,cv);
controls.enableDamping=true;controls.enablePan=false;controls.minDistance=3;controls.maxDistance=9;
controls.maxPolarAngle=Math.PI*.52;controls.target.set(0,.2,0);

scene.add(new THREE.HemisphereLight(0xbfd6ff,0x1a1f2b,1.1));
const sun=new THREE.DirectionalLight(0xffffff,2.2);sun.position.set(3,5,4);sun.castShadow=true;
sun.shadow.mapSize.set(1024,1024);Object.assign(sun.shadow.camera,{left:-4,right:4,top:4,bottom:-4});scene.add(sun);

const L=3.6; // longitud del riel (m de escena) = 1 m real
const floor=new THREE.Mesh(new THREE.PlaneGeometry(14,14),new THREE.MeshStandardMaterial({color:0x10151c,roughness:1}));
floor.rotation.x=-Math.PI/2;floor.position.y=-1.2;floor.receiveShadow=true;scene.add(floor);
const grid=new THREE.GridHelper(14,28,0x2a3342,0x1b2230);grid.position.y=-1.19;scene.add(grid);

const ramp=new THREE.Group();scene.add(ramp);
const rail=new THREE.Mesh(new THREE.BoxGeometry(L,.08,1),new THREE.MeshStandardMaterial({color:0xb8c2cf,metalness:.9,roughness:.35}));
rail.position.y=-.04;rail.receiveShadow=true;rail.castShadow=true;ramp.add(rail);
// marcas cada 0.25 m
for(let i=0;i<=4;i++){const t=new THREE.Mesh(new THREE.BoxGeometry(.02,.005,1.02),new THREE.MeshBasicMaterial({color:i%4?0x5b6678:0x60a5fa}));
  t.position.set(-L/2+i*L/4,.002,0);ramp.add(t);}
const magnet=new THREE.Group();
const body=new THREE.Mesh(new THREE.CylinderGeometry(.16,.16,.22,40),new THREE.MeshStandardMaterial({color:0x8b93a1,metalness:.9,roughness:.25}));
body.castShadow=true;magnet.add(body);
const top=new THREE.Mesh(new THREE.CylinderGeometry(.162,.162,.05,40),new THREE.MeshStandardMaterial({color:0xef4444,metalness:.5,roughness:.4}));top.position.y=.085;magnet.add(top);
magnet.position.set(-L/2+.2,.11+.01,0);ramp.add(magnet);
// flecha de v
const arrow=new THREE.ArrowHelper(new THREE.Vector3(1,0,0),new THREE.Vector3(0,.5,0),.01,0x4ade80,.12,.08);magnet.add(arrow);

const {accel,MU,VT,bFor,model,M0}=window.EDO;
const hudT=document.getElementById('h-t'),hudV=document.getElementById('h-v'),hudX=document.getElementById('h-x');
let t=0,running=true,hold=0;
const state={ang:45};
function setAngle(a){state.ang=a;const th=a*Math.PI/180;ramp.rotation.z=-th;
  ramp.position.set(-.1,-1.2+(L/2)*Math.sin(th)+.04,0); // extremo bajo apoyado en el piso
  document.getElementById('o-ang').textContent=a+'°';reset();}
// b interpolado entre experimentos (31,45,60) para ángulos libres
function bAt(a){const p=[[31,bFor(31)],[45,bFor(45)],[60,bFor(60)]];
  if(a<=31)return p[0][1];if(a>=60)return p[2][1];
  const i=a<45?0:1,[a0,b0]=p[i],[a1,b1]=p[i+1];return b0+(b1-b0)*(a-a0)/(a1-a0);}
let md;function reset(){t=0;hold=0;md=model(M0,bAt(state.ang),accel(state.ang,MU));}
angIn.addEventListener('input',()=>setAngle(+angIn.value));
spdIn.addEventListener('input',()=>{document.getElementById('o-spd').textContent=(+spdIn.value).toFixed(1).replace(/\.0$/,'')+'×';});
document.getElementById('replay').addEventListener('click',reset);
setAngle(45);

function resize(){const w=host.clientWidth,h=host.clientHeight;renderer.setSize(w,h,false);camera.aspect=w/h;camera.updateProjectionMatrix();}
new ResizeObserver(resize).observe(host);resize();
let visible=true;new IntersectionObserver(e=>{visible=e[0].isIntersecting;}).observe(host);
const reduce=matchMedia('(prefers-reduced-motion: reduce)').matches;
const clock=new THREE.Clock();
renderer.setAnimationLoop(()=>{
  const dt=Math.min(clock.getDelta(),.05);
  if(!visible)return;
  if(hold>0){hold-=dt;if(hold<=0)reset();}
  else{t+=dt*(+spdIn.value);}
  const x=md.x(t),v=md.v(t),xs=Math.min(x,1)/1; // 1 m real
  const travel=L-.4;
  magnet.position.x=-L/2+.2+Math.min(x,1)*travel;
  if(x>=1&&hold<=0)hold=1.2;
  magnet.rotation.y=0;
  arrow.setLength(Math.max(.01,v*2.2),.12,.08);
  hudT.textContent=t.toFixed(2)+' s';hudV.textContent=v.toFixed(3)+' m/s';hudX.textContent=Math.min(x,1).toFixed(3)+' m';
  controls.update();renderer.render(scene,camera);
});
