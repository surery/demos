import * as THREE from './vendor/three.module.min.js';
import { OrbitControls } from './vendor/OrbitControls.js';

export function initDocklands3D(container, callbacks = {}) {
  const renderer = new THREE.WebGLRenderer({antialias:true, alpha:true});
  const canvas = renderer.domElement;
  const oldPosition = container.style.position;
  if (getComputedStyle(container).position === 'static') container.style.position = 'relative';
  canvas.style.cssText = 'display:block;width:100%;height:100%';
  container.append(canvas);
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  renderer.shadowMap.autoUpdate = false;
  const scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(42,1,.025,90);
  const orbit = new OrbitControls(camera,canvas);
  orbit.enableDamping = true;
  orbit.autoRotateSpeed = .52;
  orbit.maxPolarAngle = Math.PI*.494;
  const V = (x,y,z)=>new THREE.Vector3(x,y,z), pi = Math.PI;
  const materials = new Set(), textures = new Set(), geometries = new Set();
  function mat(color, options={}) {
    const m = new THREE.MeshStandardMaterial({color,roughness:.78,...options});
    materials.add(m);
    return m;
  }
  let seed = 193;
  const rand = ()=> (seed = seed*16807%2147483647)/2147483647;
  function texture(paint, size=512) {
    const c=document.createElement('canvas');
    c.width=c.height=size;
    paint(c.getContext('2d'),size);
    const t=new THREE.CanvasTexture(c);
    t.colorSpace=THREE.SRGBColorSpace;
    t.wrapS=t.wrapT=THREE.RepeatWrapping;
    t.anisotropy=Math.min(8,renderer.capabilities.getMaxAnisotropy());
    textures.add(t);
    return t;
  }
  function finish(color,type,period) {
    const map=texture((c,s)=>{
      c.fillStyle=color;
      c.fillRect(0,0,s,s);
      if(type==='tile'){
        c.strokeStyle='#58585a';
        c.lineWidth=2;
        for(let i=0;i<8;i++){
          c.strokeRect(i*64,0,64,s);
          c.strokeRect(0,i*64,s,64);
        }
        // Keep grout uniform at texture boundaries.
        c.fillStyle=color;
        for(let i=0;i<8;i++)for(let j=0;j<8;j++) c.fillRect(i*64+1,j*64+1,62,62);
        return;
      }
      if(type==='board'){
        for(let i=0;i<12;i++){
          for(let j=-1;j<2;j++){
            const x=j*256+(i%3)*85,y=i*s/12;
            c.fillStyle='rgba(77,44,21,'+rand()*.105+')';
            c.fillRect(x,y,256,s/12);
            c.strokeStyle='#60412670';
            c.lineWidth=.65;
            c.strokeRect(x,y,256,s/12);
          }
        }
      }
      if(type==='board'||type==='oak')for(let i=0;i<3800;i++){
        const x=rand()*s,y=rand()*s;
        c.strokeStyle=rand()<.5?'#5c361316':'#fff4d522';
        c.lineWidth=rand()*1.3;
        c.beginPath(); c.moveTo(x,y); c.quadraticCurveTo(x+52,y+rand()*5-2.5,x+119,y); c.stroke();
      }
      const data=c.getImageData(0,0,s,s);
      for(let i=0;i<data.data.length;i+=4){
        const n=(rand()-.5)*(type==='fabric'?38:13);
        for(let j=0;j<3;j++)data.data[i+j]+=n;
      }
      c.putImageData(data,0,0);
    });
    const m=mat(0xffffff,{map,bumpMap:map,bumpScale:type==='tile'?.002:.001,roughness:type==='tile'?.36:.78});
    m.period=period;
    return m;
  }
  const floor=finish('#B89E7E','board',2.4),oak=finish('#D2B082','oak',1.25);
  const wall=finish('#AEAFB2','plaster',1.6),tile=finish('#faf9f6','tile',1.2);
  const linen=finish('#fffdf9','fabric',.65),throwMat=finish('#999996','fabric',.5);
  const white=mat(0xfaf8f3),black=mat(0x1a1c1f),leather=mat(0x343338,{roughness:.42});
  const cream=finish('#dbcab3','fabric',.65),curtain=finish('#bebbb8','fabric',1);
  const steel=mat(0xabb4b9,{metalness:.32,roughness:.25}),stone=finish('#888789','plaster',.8);
  const glass=mat(0x97c6d2,{transparent:true,opacity:.2,depthWrite:false,side:THREE.DoubleSide});
  const screen=mat(0x10151c,{roughness:.18}),mirror=mat(0xb7c7cf,{roughness:.12});
  const glow=mat(0xfff0ce,{emissive:0xffe6bc,emissiveIntensity:2});
  const upper=new THREE.Group(), ceiling=new THREE.Group();
  scene.add(upper,ceiling);
  let parent=scene;
  function group(x,z,angle,fn){
    const prev=parent,g=new THREE.Group();
    g.position.set(x,0,z); g.rotation.y=angle; prev.add(g);
    parent=g;fn();parent=prev;
  }
  function mesh(geo,m,x,y,z){
    geometries.add(geo);
    const obj=new THREE.Mesh(geo,m);
    obj.position.set(x,y,z);
    obj.receiveShadow=true;
    obj.castShadow=!m.transparent && m!==glow;
    parent.add(obj);
    return obj;
  }
  // Rounded surfaces retain metric UVs on each face.
  const shapes=new Map();
  function box(m,x,y,z,w,h,d,r=0){
    const key=[w,h,d,r,m.period].join('/');
    let geo=shapes.get(key);
    if(!geo){
      const n=r?8:1;
      geo=new THREE.BoxGeometry(w,h,d,n,n,n);
      const {position:p,normal,uv}=geo.attributes;
      const limit=V(w/2-r,h/2-r,d/2-r),low=limit.clone().negate();
      for(let i=0;i<p.count;i++){
        const a=V().fromBufferAttribute(p,i);
        if(m.period)uv.setXY(i,uv.getX(i)*(normal.getX(i)?d:w)/m.period,uv.getY(i)*(normal.getY(i)?d:h)/m.period);
        if(r){
          const b=a.clone().clamp(low,limit),v=a.sub(b).normalize();
          b.addScaledVector(v,r);
          p.setXYZ(i,b.x,b.y,b.z);normal.setXYZ(i,v.x,v.y,v.z);
        }
      }
      shapes.set(key,geo);
    }
    return mesh(geo,m,x,y,z);
  }
  const cylinder=new THREE.CylinderGeometry(1,1,1,40);
  function disc(m,x,y,z,r,h,depth=r){
    const o=mesh(cylinder,m,x,y,z);o.scale.set(r,h,depth);return o;
  }
  function rod(m,a,b,r=.012){
    const start=V(...a),end=V(...b),mid=start.clone().lerp(end,.5);
    const o=disc(m,mid.x,mid.y,mid.z,r,start.distanceTo(end));
    o.quaternion.setFromUnitVectors(V(0,1,0),end.sub(start).normalize());
    return o;
  }
  const shade=mat(0x34251c,{transparent:true,opacity:.43,depthWrite:false,map:texture((c,s)=>{
    const g=c.createRadialGradient(s/2,s/2,0,s/2,s/2,s/2);
    g.addColorStop(0,'white');g.addColorStop(.52,'#ffffffaa');g.addColorStop(1,'#ffffff00');
    c.fillStyle=g;c.fillRect(0,0,s,s);
  },128)});
  function shadow(x,z,w,d,y=.004){
    mesh(new THREE.PlaneGeometry(w,d),shade,x,y,z).rotation.x=-pi/2;
  }
  const walls=[];
  const doors=[];
  function door(id,x,z,rotation,width){
    group(x,z,rotation,()=>{
      doors.push({id,node:parent});
      box(white,0,1.09,0,width,2.18,.044);
      for(const s of [-1,1]){
        disc(black,width*.36,1.01,s*.034,.037,.03).rotation.x=pi/2;
        handle(width*.30,1.01,s*.065,.16);
      }
    });
  }
  door('bath_shower',2.58,1.46,pi/2,.848);
  door('bath_tub',7.02,1.46,pi/2,.848);
  door('bedroom',6.025,3.34,0,.834);
  function partition(x,z,w,d,m=wall){
    const o=box(m,x,1.425,z,w,2.85,d);
    walls.push(o);
    if(m===wall)box(white,x,.054,z,w+.032,.108,d+.032);
  }
  box(black,4.8,-.165,3.3,9.6,.18,6.6);
  box(floor,4.8,-.04,3.3,9.6,.08,6.6);
  partition(4.8,.06,9.6,.12);
  partition(9.54,3.3,.12,6.36);
  partition(.06,2.31,.12,4.38);
  partition(.06,6.41,.12,.38);
  partition(4.83,6.54,3.98,.12);
  partition(.32,6.54,.4,.12);
  partition(9.26,6.54,.44,.12);
  partition(5.315,3.34,.53,.12);
  partition(6.775,3.34,.61,.12);
  partition(7.02,2.82,.12,1.04);
  for(const x of [5.58,6.47])box(white,x,1.1,3.34,.055,2.2,.154);
  parent=upper;
  box(wall,6.025,2.525,3.34,.89,.65,.12);
  box(white,6.025,2.19,3.34,.94,.055,.154);
  parent=scene;
  partition(5.05,4.91,.12,3.14);
  for(const x of [1.32,8.28]){
    box(tile,x,.001,1.15,2.4,.004,2.06);
    partition(x,2.24,2.64,.12);
    partition(x,.13,2.4,.02,tile);
    partition(x<4?.13:9.47,1.16,.02,2.04,tile);
    partition(x,2.17,2.4,.02,tile);
    const edge=x<4?2.58:7.02;
    partition(edge,.565,.12,.89);
    partition(edge,2.045,.12,.27);
    for(const z of [1.01,1.91])box(white,edge,1.09,z,.15,2.18,.05);
    parent=upper;
    box(wall,edge,2.515,1.46,.12,.67,.9);
    parent=scene;
  }
  function windowBay(x,z,width,angle){
    group(x,z,angle,()=>{
      box(steel,0,.006,.29,width,.012,.19);
      for(let i=0;i<10;i++)box(black,0,.014,.21+i*.017,width,.006,.007);
    });
    parent=upper;
    group(x,z,angle,()=>{
      box(glass,0,1.4,0,width,2.8,.018);
      for(const y of [.06,2.76])box(black,0,y,0,width,.12,.105);
      for(let i=0;i<=3;i++)box(black,(width-.07)*(i/3-.5),1.41,0,.07,2.71,.105);
      for(const side of [-1,1]){
        const geo=new THREE.PlaneGeometry(.42,2.76,64,5),p=geo.attributes.position;
        for(let i=0;i<p.count;i++)p.setZ(i,.052*Math.cos(p.getX(i)*79));
        geo.computeVertexNormals();curtain.side=THREE.DoubleSide;
        mesh(geo,curtain,side*(width/2-.11),1.42,.155);
      }
    });
    parent=scene;
  }
  windowBay(1.68,6.54,2.32,pi);
  windowBay(.06,5.36,1.72,pi/2);
  windowBay(7.93,6.54,2.22,pi);

  function handle(x,y,z,length=.27){
    box(black,x,y,z,length,.023,.042);
  }
  function chair(x,z,angle=0,bar=false){
    group(x,z,angle,()=>{
      const h=bar?.74:.46,m=bar?white:cream;
      shadow(0,0,.84,.83);
      for(const i of [-1,1])for(const j of [-1,1])
        rod(black,[i*.225,0,j*.22],[i*.154,h,j*.145],.014);
      if(bar)box(black,0,.28,.19,.4,.022,.022);
      box(m,0,h,0,.5,.11,.47,.053);
      box(m,0,h+.18,-.21,.51,.37,.11,.054).rotation.x=-.14;
      for(const i of [-1,1])box(m,i*.214,h+.115,-.1,.084,.2,.26,.04).rotation.x=-.37;
    });
  }
  function wardrobe(x,z,angle,width){
    group(x,z,angle,()=>{
      box(white,0,1.31,0,width,2.62,.55);
      for(const s of [-1,1]){
        box(white,s*width/4,1.33,.293,width/2-.009,2.56,.04,.008);
        box(black,s*.047,1.2,.338,.018,.77,.038);
      }
    });
  }
  function desk(x,z,angle){
    group(x,z,angle,()=>{
      shadow(0,.35,3,1.1);
      box(white,0,.745,.285,2.02,.06,.57,.012);
      box(white,-.985,.36,.28,.05,.72,.56);
      box(white,.683,.36,.265,.65,.72,.51);
      for(let i=0;i<3;i++){
        box(white,.683,.15+i*.225,.54,.645,.215,.05,.008);
        handle(.683,.18+i*.225,.585);
      }
      box(black,0,1.59,.055,1.46,.84,.075,.025);
      box(screen,0,1.59,.096,1.421,.8,.012);
      disc(black,-.77,.794,.25,.105,.035);
      rod(black,[-.77,.8,.25],[-.77,1.19,.25]);
      rod(black,[-.77,1.19,.25],[-.55,1.25,.25]);
      disc(black,-.55,1.2,.25,.075,.12);
      chair(-.29,.89,pi-.11);
    });
  }
  desk(.14,3.44,pi/2);
  desk(5.12,4.95,pi/2);
  box(white,.48,.35,6.03,.49,.7,.5,.022);
  for(const y of [.24,.49])box(stone,.48,y,5.776,.45,.008,.01);
  group(4.98,4.84,-pi/2,()=>{
    box(oak,0,.72,0,3.02,1.44,.05);
    shadow(0,.55,3.85,1.8);
    box(leather,0,.246,.55,2.58,.29,.96,.08);
    for(const s of [-1,1]){
      box(leather,s*1.225,.435,.56,.204,.61,.985,.083);
      for(const z of [.2,.88])disc(black,s*1.13,.074,z,.04,.148);
    }
    for(const x of [-.74,0,.74]){
      box(leather,x,.46,.667,.732,.184,.731,.088);
      box(leather,x,.722,.233,.735,.644,.256,.106).rotation.x=-.16;
    }
  });
  for(const [x,z,y,m] of [[3.23,4.58,.426,oak],[2.94,5.23,.316,stone]]){
    shadow(x,z,1.3,1.42);
    disc(m,x,y,z,.35,.046,.53);
    for(const i of [-1,1])for(const j of [-1,1])disc(black,x+i*.207,y/2,z+j*.322,.013,y);
  }
  box(tile,1.53,1.32,2.32,1.74,1.2,.033);
  box(oak,1.53,.763,2.56,1.78,.075,.51,.015);
  disc(black,1.53,1.68,2.455,.072,.16);
  box(black,1.53,1.7,2.393,.034,.045,.155);
  chair(1.71,3.16,pi+.14);
  wardrobe(8.65,2.59,0,1.58);
  group(9.445,4.79,-pi/2,()=>{
    box(oak,0,.702,0,2.92,1.404,.06);
    shadow(0,1.17,3.27,3.65);
    box(stone,0,.214,1.092,1.91,.355,2.14,.085);
    box(linen,0,.478,1.101,1.925,.254,2.156,.116);
    box(linen,0,.594,1.421,1.995,.205,1.565,.099);
    box(linen,0,.69,.807,1.99,.105,.309,.052);
    box(throwMat,0,.683,1.827,2.019,.079,.541,.038);
    for(const s of [-1,1]){
      box(linen,s*.466,.764,.284,.879,.325,.493,.16).rotation.x=.48;
      box(linen,s*.452,.737,.532,.817,.216,.437,.108).rotation.x=.21;
      box(oak,s*1.193,.476,.234,.424,.13,.399,.018);
      disc(black,s*1.193,1.063,.147,.069,.153).rotation.x=-.47;
      box(black,s*1.193,1.094,.083,.05,.052,.155);
    }
  });
  // Entry and galley
  box(black,6.27,1.14,.146,1.07,2.28,.05);
  box(leather,6.27,1.103,.183,.967,2.205,.04);
  handle(5.94,1.02,.239,.16);
  wardrobe(5.403,.399,0,.652);
  group(6.919,2.638,-pi/2,()=>{
    box(oak,0,1.186,0,1.278,2.372,.062);
    for(let i=-2;i<=2;i++)rod(black,[i*.208,1.706,.03],[i*.208,1.79,.138],.019);
    box(white,0,.224,.252,1.18,.448,.443,.036);
    box(cream,0,.475,.252,1.178,.071,.443,.03);
  });
  box(black,5.327,1.195,.759,.39,2.165,.04);
  box(mirror,5.327,1.195,.788,.362,2.13,.02);
  function tap(x,y,z,m=steel){
    rod(m,[x,y,z],[x,y+.258,z],.019);
    rod(m,[x,y+.25,z],[x,y+.25,z+.166],.018);
    rod(m,[x,y+.25,z+.166],[x,y+.2,z+.166],.016);
  }
  shadow(3.84,.507,3.61,1.22);
  box(tile,3.855,1.297,.14,2.414,.846,.035);
  box(white,3.855,.47,.404,2.414,.828,.553);
  for(let i=0;i<4;i++){
    const x=2.955+i*.6;
    for(let j=0;j<3;j++){
      box(white,x,.219+j*.264,.708,.59,.255,.05,.008);
      handle(x,.29+j*.264,.755);
    }
    box(white,x,2.104,.333,.594,.94,.403,.009);
  }
  box(white,4.273,.912,.44,1.594,.059,.64);
  box(white,2.766,.912,.44,.252,.059,.64);
  for(const z of [.194,.686])box(white,3.184,.912,z,.584,.059,.148);
  box(glow,3.85,1.626,.49,2.36,.018,.028);
  box(black,4.455,1.864,.552,.57,.393,.052,.014);
  box(screen,4.398,1.864,.584,.414,.32,.022);
  for(const y of [1.804,1.935])disc(steel,4.658,y,.591,.032,.025).rotation.x=pi/2;
  basin(steel,3.184,.952,.44,.623,.395,.065,.037);
  tap(3.18,.946,.21);
  box(screen,4.478,.956,.456,.397,.028,.534,.011);
  for(const z of [.335,.565])disc(leather,4.478,.974,z,.101,.006);
  box(oak,4.288,.598,2.317,1.607,1.196,.091);
  box(oak,4.288,1.016,2.554,1.638,.07,.533,.013);
  box(oak,5.068,.495,2.55,.064,.99,.518);
  for(const x of [3.91,4.67])chair(x,3.012,pi,true);

  // Open bowls with a rounded rim and sloping inner walls.
  function basin(m,x,y,z,w,d,depth,rim){
    const points=[],faces=[],n=64;
    const rings=[[0,-depth],[.008,0],[rim*.88,0],[rim,-.015],[rim+.022,-depth+.025]];
    for(const [j,[inset,h]] of rings.entries()){
      for(let i=0;i<n;i++){
        const f=v=>Math.sign(v)*Math.pow(Math.abs(v),.32);
        points.push((w/2-inset)*f(Math.cos(i*2*pi/n)),h,(d/2-inset)*f(Math.sin(i*2*pi/n)));
        const k=j*n+i,l=j*n+(i+1)%n;
        if(j)faces.push(k-n,k,l,l,l-n,k-n);
        if(j===4)faces.push(5*n,l,k);
      }
    }
    points.push(0,-depth+.019,0);
    const geo=new THREE.BufferGeometry();
    geo.setAttribute('position',new THREE.Float32BufferAttribute(points,3));
    geo.setAttribute('uv',new THREE.Float32BufferAttribute(new Float32Array(points.length/3*2),2));
    geo.setIndex(faces);geo.computeVertexNormals();
    mesh(geo,m,x,y,z);
    disc(steel,x,y-depth+.029,z,.024,.009);
  }
  function vanity(x,z){
    shadow(x,z+.3,1.3,1);
    box(white,x,.487,z+.235,.737,.506,.46,.012);
    box(black,x,.751,z+.254,.764,.047,.502,.01);
    for(const y of [.377,.615])handle(x,y,z+.48);
    basin(white,x,.913,z+.28,.571,.361,.139,.028);
    tap(x,.785,z+.065,black);
    disc(black,x,1.587,z+.046,.367,.064).rotation.x=pi/2;
    disc(mirror,x,1.587,z+.082,.343,.014).rotation.x=pi/2;
  }
  function toilet(x,z){
    shadow(x,z-.26,.8,1.04);
    box(white,x,.26,z-.27,.396,.324,.55,.143);
    box(white,x,.443,z-.307,.408,.059,.565,.028);
    box(steel,x,.977,z-.012,.216,.147,.024);
    for(const s of [-1,1])disc(black,x+s*.047,.977,z-.032,.029,.022).rotation.x=pi/2;
  }
  vanity(1.47,.15);
  toilet(1.716,2.15);
  box(white,2.188,.431,.461,.609,.854,.607,.022);
  for(const [m,r,z] of [[steel,.226,.781],[black,.186,.797],[leather,.141,.812]])
    disc(m,2.188,.389,z,r,.034).rotation.x=pi/2;
  box(black,2.32,.759,.771,.208,.069,.021);
  disc(steel,2.091,.759,.79,.05,.05).rotation.x=pi/2;
  box(tile,.593,.039,1.15,.896,.071,2.002);
  box(glass,1.04,1.139,.767,.021,2.158,1.227);
  box(black,1.04,2.222,.767,.023,.024,1.227);
  rod(black,[.218,.873,.766],[.218,2.31,.766],.019);
  rod(black,[.218,2.31,.766],[.616,2.31,.766],.019);
  disc(black,.616,2.267,.766,.143,.044);
  box(black,.211,.968,.766,.103,.057,.345,.024);
  box(steel,.286,.079,1.15,.078,.008,1.81);
  for(const x of [.361,.845])disc(black,x,1.446,2.095,.019,1.19);
  for(let i=0;i<9;i++)rod(black,[.361,.923+i*.13,2.095],[.845,.923+i*.13,2.095],.014);
  vanity(7.668,.15);
  toilet(7.984,2.15);
  box(tile,9.039,.111,1.16,.819,.219,1.974);
  box(tile,8.64,.261,1.16,.035,.515,1.974);
  basin(white,9.039,.556,1.16,.836,1.99,.354,.085);
  box(glass,8.666,1.34,.604,.019,1.526,.897);
  tap(9.066,.612,.202,black);
  box(black,9.066,.779,.18,.251,.051,.07);
  parent=ceiling;
  box(white,4.8,2.892,3.3,9.6,.08,6.6).castShadow=false;
  for(const [x,z] of [[1.45,4.19],[3.57,4.19],[1.45,5.64],[3.57,5.64],[6.51,4],[8.46,4],[7.38,5.86],[1.34,1.3],[8.2,1.29],[3.78,1.54],[6,1.6]])
    disc(glow,x,2.823,z,.177,.052);
  parent=scene;

  // Batch static opaque surfaces with the same finish.
  function batch(root){
    root.updateMatrixWorld(true);
    const buckets=new Map();
    root.traverse(o=>{
      if(doors.some(d=>d.node===o.parent)||!o.isMesh||walls.includes(o)||o.material.transparent||o.parent===ceiling||upper===o.parent&&root===scene)return;
      if(root===scene&&upper.getObjectById(o.id))return;
      const list=buckets.get(o.material)||[];
      list.push(o);buckets.set(o.material,list);
    });
    for(const [m,list] of buckets){
      if(list.length<2)continue;
      const merged=new THREE.BufferGeometry(),indices=[];
      let offset=0;
      const attrs={position:[],normal:[],uv:[]};
      for(const o of list){
        const g=o.geometry.clone().applyMatrix4(o.matrixWorld);
        for(const k in attrs)attrs[k].push(...g.attributes[k].array);
        for(const i of g.index.array)indices.push(i+offset);
        offset+=g.attributes.position.count;
        o.removeFromParent();g.dispose();
      }
      merged.setIndex(indices);
      for(const k in attrs)merged.setAttribute(k,new THREE.Float32BufferAttribute(attrs[k],k==='uv'?2:3));
      parent=root;mesh(merged,m,0,0,0);
    }
    parent=scene;
  }
  batch(scene);batch(upper);
  const sky=new THREE.HemisphereLight(),sun=new THREE.DirectionalLight();
  sun.position.set(1,10,9);sun.target.position.set(4.8,0,3.3);
  sun.castShadow=true;
  Object.assign(sun.shadow.camera,{left:-6,right:6,top:6,bottom:-6,near:.2,far:23});
  sun.shadow.mapSize.set(2048,2048);
  sun.shadow.normalBias=.014;sun.shadow.bias=-.0002;
  scene.add(sky,sun,sun.target);
  const lights=[[3.89,1.52,.697],[2.5,2.46,4.65],[7.65,2.51,4.46],[1.45,2.46,1.25],[8.35,2.46,1.27],[5.87,2.51,1.57]].map(a=>{
    const l=new THREE.PointLight(0xffd19b,1,4,1.8);
    l.position.set(...a);scene.add(l);return l;
  });
  const backdrop=new THREE.Mesh(new THREE.SphereGeometry(32,40,24),new THREE.ShaderMaterial({
    side:THREE.BackSide,depthWrite:false,uniforms:{night:{value:0}},
    vertexShader:'varying vec3 dir; void main(){dir=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    fragmentShader:`varying vec3 dir;uniform float night;
    void main(){
      float y=normalize(dir).y;
      vec3 col=mix(vec3(.94,.94,.91),vec3(.39,.65,.86),smoothstep(.0,.48,y));
      col=mix(col,vec3(.34,.48,.56),1.-smoothstep(-.21,-.022,y));
      gl_FragColor=vec4(mix(col,vec3(.037,.062,.14)+.13*exp(-abs(y)*8.),night),1.);
      #include <tonemapping_fragment>
      #include <colorspace_fragment>
    }`
  }));
  scene.add(backdrop);
  function setLighting(mode){
    const evening=mode==='evening';
    backdrop.material.uniforms.night.value=+evening;
    sky.color.set(evening?0xffdec6:0xfffaff);
    sky.groundColor.set(evening?0xc99d86:0xe1cdb8);
    sky.intensity=evening?1.06:2.05;
    sun.color.set(evening?0xaac6ff:0xfff2db);
    sun.intensity=evening?.47:1.75;
    lights.forEach((l,i)=>l.intensity=i===0?(evening?1:.53):(evening?3.5:.92));
    renderer.shadowMap.needsUpdate=true;
    dirty=true;
  }

  const rooms={
    living:['Гостиная',[.96,1.58,3.98],[3.64,1.03,4.96],79,[2.65,4.94]],
    bedroom:['Спальня',[5.64,1.54,3.67],[8.34,1,4.87],76,[7.64,4.79]],
    kitchen:['Кухня',[5.58,1.59,2.13],[3.77,1.16,.79],82,[3.87,1.45]],
    bath_shower:['Душевая',[2.436,1.57,1.956],[1.08,1.18,.625],89,[1.34,1.21]],
    bath_tub:['Ванная',[7.18,1.59,1.91],[8.68,1.06,.725],88,[8.29,1.21]],
    hall:['Прихожая',[5.47,1.57,3.14],[6.28,1.23,.658],72,[6.06,1.42]]
  };
  let key='overview',flight,dirty=true,labels=false,disposed=false,inside=false;
  const pins=Object.entries(rooms).map(([id,[name,,,,[x,z]]])=>{
    const button=document.createElement('button');
    button.type='button';button.textContent=name;
    button.className='room-pin';button.style.display='none';
    button.onclick=()=>setView(id);container.append(button);
    return {button,point:V(x,.98,z)};
  });
  function cut(interior){
    inside=interior;
    for(const d of doors)d.node.visible=interior && d.id!==key;
    upper.visible=ceiling.visible=backdrop.visible=interior;
    for(const o of walls){
      const h=interior?2.85:key==='plan'?.15:.52;
      o.scale.y=h/2.85;o.position.y=h/2;
    }
    renderer.shadowMap.needsUpdate=true;
  }
  function frame(snap=false){
    const room=rooms[key],plan=key==='plan';
    const target=room?V(...room[2]):V(4.8,.52,plan?3.3:3.58);
    const fov=room?Math.min(105,room[3]+Math.max(0,1-camera.aspect)*38):plan?7:34;
    const direction=plan?V(0,1,.0001):V(3.1,10,6.1).normalize();
    const distance=(plan?Math.max(3.8,5.4/camera.aspect):Math.max(5.55,6.42/camera.aspect))/Math.tan(fov*pi/360)+(plan?0:1.75);
    const eye=room?V(...room[1]):target.clone().addScaledVector(direction,distance);
    camera.far=Math.max(100,distance*3);
    orbit.maxDistance=Math.max(30,distance*2);
    orbit.minDistance=room?.032:.21;
    orbit.maxPolarAngle=room?pi*.86:pi*.494;
    orbit.minPolarAngle=room?.18:0;
    orbit.enablePan=!room;
    if(orbit.autoRotate){
      orbit.autoRotate=false;
      callbacks.onAutoRotateChange?.(false);
    }
    orbit.enabled=false;
    flight={start:performance.now(),from:camera.position.clone(),focus:orbit.target.clone(),lens:camera.fov,eye,target,fov,room};
    if(snap)move(1);
    dirty=true;
  }
  function move(t){
    const f=flight,k=t*t*(3-2*t);
    const lift=f.from.y<2.85 && f.room && f.eye.distanceTo(f.from)>1 ? 3.8*Math.sin(pi*k) : 0;
    const interior=(!!f.room||inside)&&(f.from.y+(f.eye.y-f.from.y)*k+lift<2.84);
    if(interior!==inside||t===1)cut(interior);
    camera.position.lerpVectors(f.from,f.eye,k);camera.position.y+=lift;
    orbit.target.lerpVectors(f.focus,f.target,k);
    camera.fov=THREE.MathUtils.lerp(f.lens,f.fov,k);
    camera.updateProjectionMatrix();camera.lookAt(orbit.target);
    if(t===1){
      // Pivot close to the eye so dragging indoors cannot orbit through walls.
      if(f.room){
        orbit.target.copy(camera.position).addScaledVector(f.target.clone().sub(camera.position).normalize(),.055);
        orbit.maxDistance=.13;
      }
      flight=null;orbit.enabled=true;orbit.update();
    }
  }
  function setView(id){
    if(disposed||(!Object.hasOwn(rooms,id)&&id!=='overview'&&id!=='plan'))return;
    key=id;frame();callbacks.onRoomChange?.(id);
  }
  function resize(){
    const w=Math.max(container.clientWidth,1),h=Math.max(container.clientHeight,1);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio||1,2));
    renderer.setSize(w,h,false);camera.aspect=w/h;
    frame(true);
  }
  const observer=new ResizeObserver(resize);
  observer.observe(container);
  orbit.addEventListener('change',()=>dirty=true);
  setLighting('day');resize();
  let last=performance.now();
  renderer.setAnimationLoop(now=>{
    const dt=Math.min(.08,(now-last)/1000);last=now;
    if(flight){move(THREE.MathUtils.clamp((now-flight.start)/1000,0,1));dirty=true;}
    else orbit.update(dt);
    if(!dirty)return;
    backdrop.position.copy(camera.position);
    renderer.render(scene,camera);
    for(const {button,point} of pins){
      const p=point.clone().project(camera);
      const show=labels&&!inside&&!flight&&Math.abs(p.x)<1&&Math.abs(p.y)<1&&Math.abs(p.z)<1;
      button.style.display=show?'block':'none';
      if(show)button.style.transform='translate('+((p.x+1)*canvas.clientWidth/2)+'px,'+((1-p.y)*canvas.clientHeight/2)+'px) translate(-50%,-50%)';
    }
    dirty=false;
  });
  return {
    setView,setLighting,
    resetView:()=>setView('overview'),
    toggleAutoRotate(){return orbit.autoRotate=!orbit.autoRotate;},
    get labelsVisible(){return labels;},
    toggleLabels(){dirty=true;return labels=!labels;},
    dispose(){
      if(disposed)return;
      disposed=true;observer.disconnect();renderer.setAnimationLoop(null);orbit.dispose();
      pins.forEach(p=>p.button.remove());
      for(const set of [geometries,materials,textures])for(const asset of set)asset.dispose();
      backdrop.material.dispose();backdrop.geometry.dispose();sun.shadow.dispose();
      renderer.dispose();canvas.remove();container.style.position=oldPosition;
    }
  };
}
