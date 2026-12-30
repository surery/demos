import * as THREE from './vendor/three.module.min.js';
import { OrbitControls } from './vendor/OrbitControls.js';

export function initDocklands3D(container, callbacks = {}) {
  const renderer = new THREE.WebGLRenderer({antialias:true, alpha:true});
  const canvas = renderer.domElement;
  if (getComputedStyle(container).position === 'static') container.style.position = 'relative';
  canvas.style.cssText = 'display:block;width:100%;height:100%';
  container.append(canvas);
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFShadowMap;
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
    parent=g;fn();parent=prev;return g;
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
  function handle(x,y,z,length=.27){
    box(black,x,y,z,length,.023,.042);
  }
  function chair(x,z,angle=0,bar=false){
    group(x,z,angle,()=>{
      const h=bar?.74:.46,m=cream;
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
  function batch(root){
    root.updateMatrixWorld(true);
    const buckets=new Map();
    root.traverse(o=>{
      if(!o.isMesh||o.material.transparent||!o.geometry.index)return;
      for(let p=o;p;p=p.parent)if(p.userData.live)return;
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
  const live=o=>{o.userData.live=true;return o};
  live(upper);live(ceiling);
  const updates=[],doors=[],windows=[],signs=[-1,1];
  function action(node,name,verbs,update,on=false){
    const state={name,verbs,on,value:+on};
    live(node).userData.action=state;
    updates.push((dt,t)=>{
      state.value=THREE.MathUtils.damp(state.value,+state.on,5,dt);
      update(state.value,t,state.on,dt);
    });
    return state;
  }
  function point(x,y,z,color=0xffd19b,range=3){
    const l=new THREE.PointLight(color,0,range,1.6);
    l.position.set(x,y,z);parent.add(l);return l;
  }
  const sky=new THREE.HemisphereLight(0xfffaff,0xdac6af,2);
  const sun=new THREE.DirectionalLight(0xffefd7,2);
  sun.position.set(-4,10,-6);
  sun.castShadow=true;
  Object.assign(sun.shadow.camera,{left:-7,right:7,top:7,bottom:-7,near:.2,far:24});
  sun.shadow.mapSize.set(2048,2048);
  sun.shadow.normalBias=.018;sun.shadow.bias=-.0003;
  scene.add(sky,sun);
  let night=false,dusk=0,walk=false;
  const ambient=[[-2,-2],[2,-3],[2,1],[-3,2.4],[-.5,2.4]].map(([x,z])=>point(x,2.55,z,0xffdbac,4));
  function block(x,z,w,d){walls.push({x,z,w,d})}
  function partition(x,z,w,d,m=wall,cut=true){
    block(x,z,w,d);
    const h=cut ? .38 : 2.85;
    box(m,x,h/2,z,w,h,d);
    if(cut){
      parent=upper;box(m,x,1.615,z,w,2.47,d);parent=scene;
    }
  }
  function door(name,x,z,angle,dir,entry=false){
    group(x,z,angle,()=>{
      for(const s of signs)box(entry?black:white,s*.46,1.1,0,.045,2.2,.15);
      box(entry?black:white,0,2.2,0,.97,.06,.15);
      live(box(wall,0,2.54,0,.97,.62,.11)).userData.lintel=true;
      const leaf=group(-.43,0,0,()=>{
        box(entry?black:white,.43,1.08,0,.86,2.16,.045,.009);
        for(const s of signs){
          disc(entry?steel:black,.77,1,s*.04,.036,.04).rotation.x=pi/2;
          box(entry?steel:black,.71,1,s*.07,.16,.022,.03);
        }
      });
      const state=action(leaf,name,['Открыть','Закрыть'],v=>leaf.rotation.y=dir*v*pi*.5);
      doors.push({state,x,z,angle,leaf});
    });
  }
  live(box(floor,0,-.09,-.6,8.52,.18,8.12)).userData.floor=true;
  for(const [x,w] of [[-3,2.4],[-.5,2.6]])
    live(box(tile,x,.005,2.5,w,.01,1.8)).userData.floor=true;
  partition(4.2,-.6,.12,8.12,wall,false);
  partition(-4.2,-4.4,.12,.4,wall,false);
  partition(-4.2,-.2,.12,3.6,wall,false);
  partition(-4.2,2.5,.12,1.8,tile,false);
  partition(0,-2.57,.12,4.06,wall,false);
  partition(0,.51,.12,.18);
  door('Кухня и гостиная',0,-.06,-pi/2,-1);
  partition(-4.04,.6,.32,.12);
  partition(-1.46,.6,2.92,.12);
  partition(1.29,.6,2.58,.12);
  door('Гостиная',-3.4,.6,pi,-1);
  partition(-3.64,1.6,1.12,.12,tile);
  partition(-1.42,1.6,1.32,.12,tile);
  partition(.5,1.6,.6,.12,tile);
  door('Душевая',-2.6,1.6,0,-1);
  door('Ванная',-.28,1.6,0,-1);
  for(const x of [-1.8,.8])partition(x,2.5,.12,1.8,tile);
  partition(-1.7,3.4,5,.12,tile);
  partition(1.38,3.4,1.16,.12);
  partition(3.56,3.4,1.28,.12);
  door('Входная дверь',2.44,3.4,0,-1,true);
  // Recess beyond the entrance keeps the open doorway inside the model.
  parent=ceiling;
  box(stone,2.44,-.055,4.14,1.48,.11,1.44);
  box(wall,2.44,1.425,4.85,1.48,2.85,.1);
  box(white,2.44,2.88,4.14,1.48,.08,1.44);
  for(const x of [1.73,3.15])box(wall,x,1.425,4.14,.08,2.85,1.44);
  box(white,0,2.9,-.6,8.5,.1,8.1).castShadow=false;
  for(const [x,z,r] of [[-2,-3.3,.39],[-2,-1,.39],[-3,2.4,.12],[-.5,2.4,.12],[2,2,.11],[-2,1,.1],[.3,1,.1],[3,0,.1]])
    disc(glow,x,2.8,z,r,.07);
  parent=scene;
  // Pleated fabric with a slightly gathered middle.
  function drape(m,x,z,width,h=2.78){
    const g=new THREE.PlaneGeometry(1,h,96,12),p=g.attributes.position;
    for(let i=0;i<p.count;i++){
      const u=p.getX(i)+.5,v=p.getY(i)/h;
      p.setXYZ(i,u*(.95+.2*v*v),p.getY(i),.04*Math.sin(u*48*pi)+.012*Math.cos(u*14*pi+v));
    }
    g.computeVertexNormals();m.side=THREE.DoubleSide;
    const o=mesh(g,m,x,2.81-h/2,z);o.scale.x=width;return o;
  }
  const outlook=mat(0xffffff,{map:texture((c,s)=>{
    const g=c.createLinearGradient(0,0,0,s);
    g.addColorStop(0,'#83b1d6');g.addColorStop(.65,'#fff6e8');g.addColorStop(1,'#879baa');
    c.fillStyle=g;c.fillRect(0,0,s,s);
    for(let i=0;i<s;i+=39){
      const y=260+rand()*152;c.fillStyle='#74879b';c.fillRect(i,y,38,s);
      for(let j=y+5;j<s;j+=12)for(let k=4;k<36;k+=8){
        c.fillStyle=rand()<.22?'#ffdead':'#405262';c.fillRect(i+k,j,5,7);
      }
    }
  })});
  outlook.emissiveMap=outlook.map;outlook.emissive.set(0xffffff);
  function bay(name,x,z,w,a){
    group(x,z,a,()=>{
      box(outlook,0,1.425,-.075,w,2.85,.02).castShadow=false;
      for(let i=0;i<=3;i++)box(black,w*(i/3-.5),1.42,0,.068,2.84,.095);
      for(const y of [.055,2.69])box(black,0,y,0,w,.11,.11);
      box(stone,0,.009,.29,w*.79,.016,.17);
      for(let i=0;i<9;i++)box(black,0,.019,.22+i*.017,w*.79,.005,.006);
      box(white,0,2.78,.11,w,.14,.24);
      const light=point(0,2,.55,0xd9eeff,5);
      const panels=signs.map(s=>drape(curtain,s*w*.5,.16,-s*w*.15));
      const state=action(panels[0],name,['Раздвинуть','Задвинуть'],v=>{
        panels.forEach((o,i)=>o.scale.x=-signs[i]*w*(.53-.4*v));
        light.intensity=(1-dusk)*v*3;
      },true);
      live(panels[1]).userData.action=state;windows.push(state);
    });
  }
  bay('Шторы · гостиная',-2.1,-4.6,3.15,0);
  bay('Шторы · запад',-4.2,-3.1,2.2,pi/2);
  bay('Шторы · спальня',2.1,-4.6,2.12,0);
  for(const [x,w] of [[-3.9375,.525],[-.2625,.525],[.52,1.04],[3.68,1.04]])partition(x,-4.6,w,.12,wall,false);
  const switchVerbs=['Включить','Выключить'];
  function tv(x,z,a){
    group(x,z,a,()=>{
      const map=texture(()=>{},256),c=map.image.getContext('2d');
      const display=mat(0x080a10,{emissive:0xffffff,emissiveMap:map});
      const l=point(0,1.42,.35,0x86bdff);
      const unit=group(0,0,0,()=>{
        box(black,0,1.48,0,1.42,.815,.055,.02);
        box(display,0,1.48,.031,1.39,.78,.008);
      });
      action(unit,'Телевизор',switchVerbs,(v,t)=>{
        display.emissiveIntensity=v*1.6;l.intensity=v*1.4;
        if(v<.005)return;
        const g=c.createLinearGradient(0,0,0,220);
        g.addColorStop(0,'#164798');g.addColorStop(1,'#ffb989');
        c.fillStyle=g;c.fillRect(0,0,256,256);
        c.fillStyle='#ffecc2';c.beginPath();c.ellipse(175,99+9*Math.sin(t*.3),19,34,0,0,2*pi);c.fill();
        for(let i=0;i<6;i++){
          c.fillStyle='hsl('+(211+i*3)+' 54% '+(48-i*6)+'%)';
          c.beginPath();c.moveTo(0,256);
          for(let j=0;j<=256;j+=2)c.lineTo(j,146+17*i+18*Math.sin(j*.031+i*4+t*.38)+6*Math.cos(j*.06+t));
          c.lineTo(256,256);c.fill();
        }
        map.needsUpdate=true;
      });
    });
  }
  function dome(m,x,y,z,r){
    mesh(new THREE.SphereGeometry(r,36,16,0,2*pi,0,pi/2),m,x,y,z);
  }
  function lamp(x,y,z,desk){
    const l=point(x,y-.11,z);
    const bulb=mat(0xffecc9,{emissive:0xffcb81});
    const unit=group(x,z,0,()=>{
      if(desk)rod(black,[0,y+.12,.17],[0,y+.12,0],.024);
      else {disc(black,0,.53,0,.105,.023);disc(black,0,.765,0,.012,.46)}
      dome(black,0,y,0,.155);disc(bulb,0,y-.006,0,.145,.013);
    });
    action(unit,desk?'Бра':'Лампа',switchVerbs,v=>{l.intensity=2.3*v;bulb.emissiveIntensity=v*3},true);
  }
  function backsplash(x,z,w,a){
    group(x,z,a,()=>{
      for(let j=0;j<5;j++)for(let i=0;i<w+(j%2)*.125-.001;i+=.25){
        const left=Math.max(0,i-(j%2)*.125),right=Math.min(w,i+.25-(j%2)*.125);
        box(white,(left+right-w)/2,.96+j*.11,0,right-left-.003,.107,.026,.009);
      }
    });
  }
  function consoleUnit(x,z,a,w){
    group(x,z,a,()=>{
      shadow(0,0,w*1.4,.95);
      for(const y of [.09,.57])box(white,0,y,0,w,.045,.45);
      for(const i of [-.49,-.18,.18,.49])box(white,w*i,.33,0,.035,.47,.44);
      box(white,0,.32,0,w*.35,.03,.43);
      for(const s of signs)for(const y of [.225,.44]){
        box(white,s*w*.335,y,.215,w*.303,.208,.035,.006);handle(s*w*.335,y,.25);
      }
    });
  }
  tv(-4.095,-1.03,pi/2);consoleUnit(-3.9,-1,pi/2,1.84);
  tv(.105,-2.86,-pi/2);consoleUnit(.3,-2.87,-pi/2,2.52);
  box(oak,-.095,.575,-2.47,.07,1.15,3.8);
  box(black,-.14,.73,-.84,.025,.11,.32);
  shadow(-.67,-2.45,1.85,3.5);
  box(leather,-.68,.22,-2.45,1.02,.31,2.48,.09);
  for(const s of signs)box(leather,-.66,.47,-2.45+s*1.21,1,.48,.16,.075);
  for(let i=0;i<6;i++){
    const z=-3.39+i*.376;
    box(leather,-.8,.43,z,.8,.19,.375,.061);
    for(const j of [0,1])box(leather,-.38+j*.065,.87-j*.25,z,.32,.28,.376,.074).rotation.z=-.23;
  }
  const smoke=mat(0x544943,{transparent:true,opacity:.68,roughness:.12});
  for(const [x,z,r,h,m] of [[-1.85,-2.45,.42,.45,smoke],[-1.95,-1.87,.32,.34,oak]]){
    shadow(x,z,1.24,1.46);disc(m,x,h,z,r,.038,r*1.4);
    for(const s of signs)for(const j of signs)rod(black,[x+s*r*.62,0,z+j*r*.83],[x+s*r*.48,h,z+j*r*.68],.014);
  }
  chair(-3.26,-.46,-1.95);
  box(oak,-1.91,.775,.25,1.94,.075,.56,.014);
  backsplash(-1.91,.51,1.94,0);chair(-1.94,-.32);
  box(black,-1.32,.875,.48,.39,.09,.04);lamp(-1.94,1.66,.35,true);
  box(oak,4.104,.61,-2.92,.07,1.22,3.27);
  shadow(3,-2.93,3.25,2.86);
  box(cream,3,.23,-2.93,2.12,.39,1.71,.075);
  box(linen,3,.5,-2.93,2.09,.27,1.69,.105);
  box(linen,2.71,.63,-2.93,1.62,.21,1.83,.1);
  box(throwMat,2.27,.735,-2.93,.55,.084,1.86,.04);
  for(const s of signs){
    box(linen,3.76,.78,-2.93+s*.4,.47,.24,.76,.116).rotation.z=.28;
    box(cream,3.48,.85,-2.93+s*.38,.32,.19,.62,.094).rotation.z=.44;
  }
  box(oak,3.8,.26,-1.78,.53,.51,.47,.018);
  for(const y of [.17,.39])box(black,3.53,y,-1.78,.035,.02,.135);
  lamp(3.79,.96,-1.78,false);
  for(let i=0;i<3;i++){
    const x=1.38+i*.57,y=2.53+.07*(i%2);
    disc(black,x,(y+2.85)/2,-2.94,.008,2.85-y);
    for(const [m,dy] of [[black,0],[glow,-.024]])
      mesh(new THREE.TorusGeometry(.30,.017,8,56),m,x,y+dy,-2.94).rotation.x=pi/2;
  }
  box(oak,2.36,.51,-1.2,2.13,1.02,.105);
  box(oak,2.36,1.025,-1.2,2.19,.05,.46,.012);
  block(2.36,-1.2,2.19,.46);
  for(const x of [1.71,2.36,3.01]){
    disc(black,x,2.54,-1.2,.009,.61);
    dome(black,x,2.09,-1.2,.202);disc(glow,x,2.085,-1.2,.19,.02);
  }
  for(const x of [1.91,2.79])chair(x,-.62,pi,true);
  wardrobe(3.84,2.45,-pi/2,1.67);
  box(oak,1.13,.45,2.78,.53,.075,1.05);
  box(oak,.89,1.41,2.78,.06,2.8,1.05);
  for(const z of [2.44,2.78,3.12]){
    box(black,.96,1.63,z,.11,.028,.034);box(black,1.01,1.68,z,.026,.116,.032);
  }
  box(mirror,1.75,1.29,.681,1.22,2.46,.035);
  for(const rect of [[3,-2.93,2.12,1.72],[-.65,-2.45,1,2.54],[-3.9,-1,.45,1.84],[.3,-2.87,.45,2.52],[3.84,2.45,.57,1.67],[1.13,2.78,.53,1.05],[-1.91,.25,1.94,.56],[3.84,-.31,.61,1.76]])block(...rect);
  const water=mat(0x89d7f3,{transparent:true,opacity:.61,roughness:.08,depthWrite:false});
  function stream(x,y,z,bottom,count=1){
    const drops=group(x,z,0,()=>{
      for(let i=0;i<count;i++){
        const a=i*2.4,r=.113*Math.sqrt(i/count);
        disc(water,r*Math.cos(a),.5,r*Math.sin(a),count===1?.011:.0026,1);
      }
    });
    live(drops);
    const ripple=live(mesh(new THREE.TorusGeometry(1,.044,6,40),water,x,bottom,z));
    ripple.rotation.x=pi/2;
    return (v,t,level=bottom)=>{
      drops.visible=ripple.visible=v>.02;
      drops.position.y=level;drops.scale.y=y-level;
      drops.scale.x=drops.scale.z=v*(1+.07*Math.sin(t*35));
      ripple.position.y=level+.003;ripple.scale.setScalar((t*1.7%1)*.119*v);
    };
  }
  function tap(x,y,z,m=black){
    const unit=group(x,z,0,()=>{
      disc(m,0,y+.141,.185,.021,.34);
      rod(m,[0,y+.29,.185],[0,y+.29,0],.02);
      disc(m,0,y+.266,0,.022,.061);
      box(m,0,y+.314,.13,.033,.016,.138);
    });
    const flow=stream(x,y+.245,z,y-.084);
    const target=box(mat(0xffffff,{transparent:true,opacity:0,depthWrite:false}),x,y+.16,z+.084,.18,.36,.33);
    unit.add(target);target.position.set(0,y+.16,.084);
    action(unit,'Смеситель',switchVerbs,(v,t)=>flow(v,t));
  }
  group(3.83,-.32,pi/2,()=>{
    box(white,0,.44,0,1.71,.86,.56);
    const beige=mat(0xcabba9);
    for(const x of [-.56,0,.56]){
      box(beige,x,2.095,0,.554,1.14,.47,.008);
      box(black,x+.21,1.72,-.253,.017,.24,.036);
      for(const y of [.24,.64]){
        box(white,x,y,-.294,.554,.393,.038,.007);handle(x,y+.1,-.329);
      }
    }
    backsplash(0,.289,1.7,pi);
    box(glow,0,1.504,.09,1.65,.016,.042);
    point(0,1.43,-.09).intensity=.52;
    box(white,-.275,.89,0,1.17,.055,.61);
    for(const s of signs)box(white,.585,.89,s*.263,.55,.055,.084);
    basin(steel,.585,.924,0,.55,.446,.128,.024);tap(.585,.924,0,steel);
    box(black,-.17,.926,0,.33,.017,.525,.008);
    for(const z of [-.126,.126])mesh(new THREE.TorusGeometry(.098,.003,6,44),stone,-.17,.936,z).rotation.x=pi/2;
  });
  function bathroom(left,tub){
    const x=left+.49,van=left+1.29,washer=left+1.97,right=tub?.8:-1.8;
    const base=tub?.56:.074;
    if(tub){
      basin(white,x,base,2.5,.81,1.66,.53,.056);
      box(white,x,.052,2.5,.75,.084,1.55,.032);
      rod(black,[left+.92,2.41,1.66],[left+.92,2.41,3.34],.016);
      group(left+.92,3.31,pi/2,()=>{
        const fabric=drape(finish('#48494b','fabric',1),0,0,.37,1.97);
        fabric.position.y=1.41;
        action(fabric,'Шторка ванны',['Задвинуть','Раздвинуть'],v=>fabric.scale.x=.37+1.25*v);
      });
    }else{
      box(stone,x,.04,2.83,.85,.063,.95);
      box(glass,x,1.14,2.34,.83,2.21,.016);
      box(glass,x+.42,1.16,3.01,.016,2.19,.65);
      box(black,x,2.25,2.34,.86,.022,.024);
      block(x,2.34,.83,.016);
    }
    const rain=group(x,3.06,0,()=>{
      rod(black,[0,.89,.219],[0,2.21,.219],.018);
      rod(black,[0,2.21,.219],[0,2.21,0],.018);
      disc(black,0,2.18,0,.131,.035);
      handle(0,.91,.205,.28);
      rod(black,[0,.91,.198],[0,.91,0],.018);
      disc(black,0,.89,0,.02,.055);
    });
    const control=box(mat(0xffffff,{transparent:true,opacity:0,depthWrite:false}),0,.93,.12,.33,.23,.26);
    rain.add(control);
    const shower=stream(x,2.16,3.06,.08,34),spout=tub&&stream(x,.87,3.06,.08);
    const pool=tub&&live(box(water,x,.08,2.5,.648,.031,1.49,.014));
    const mist=mat(0xffffff,{transparent:true,opacity:0,map:shade.map,depthWrite:false,side:THREE.DoubleSide});
    const clouds=Array.from({length:6},()=>live(mesh(new THREE.PlaneGeometry(.61,.65),mist,x,1,2.87)));
    let fill=0;
    action(rain,tub?'Душ и наполнение ванны':'Тропический душ',switchVerbs,(v,t,on,dt)=>{
      fill=THREE.MathUtils.clamp(fill+(on?1:-1)*dt/9,0,1);
      const level=.08+(tub?fill*.38:0);
      if(tub){pool.visible=fill>0;pool.position.y=level-.016;spout(v,t,level)}
      shower(v,t,level);mist.opacity=v*.097;
      clouds.forEach((o,i)=>{
        o.position.y=.36+((t*.27+i/6)%1)*1.48;
        o.position.x=x+.136*Math.sin(t+i);o.rotation.y=i;
      });
    });
    box(white,van,.495,3.067,.686,.45,.51,.013);
    for(const y of [.39,.605]){
      box(white,van,y,2.8,.677,.207,.028,.007);handle(van,y,2.77,.19);
    }
    box(stone,van,.739,3.06,.716,.045,.54);
    basin(white,van,.901,3.008,.55,.375,.145,.029);tap(van,.901,3.008);
    for(const [m,z,r] of [[black,3.302,.355],[mirror,3.277,.334]])
      disc(m,van,1.585,z,r,.034).rotation.x=pi/2;
    box(white,washer,.447,3.027,.596,.86,.588,.024);
    for(const [m,z,r] of [[steel,2.726,.212],[black,2.701,.184],[screen,2.684,.148]])
      disc(m,washer,.414,z,r,.036).rotation.x=pi/2;
    box(screen,washer+.149,.766,2.724,.205,.085,.025);
    disc(steel,washer-.045,.763,2.718,.043,.039).rotation.x=pi/2;
    group(right-.067,2.06,0,()=>{
      box(black,-.014,.99,0,.025,.157,.242);
      disc(white,-.259,.302,0,.275,.246,.186);
      disc(screen,-.273,.426,0,.198,.008,.127);
      const lid=group(-.054,0,0,()=>box(white,-.218,0,0,.47,.042,.381,.021));
      lid.position.y=.461;
      action(lid,'Крышка унитаза',['Поднять','Опустить'],v=>lid.rotation.z=-1.52*v);
      if(tub){
        rod(black,[-.06,.67,.308],[-.103,.88,.308],.02);
        const curve=new THREE.CatmullRomCurve3([V(-.06,.68,.308),V(-.13,.205,.391),V(-.045,.59,.502)]);
        mesh(new THREE.TubeGeometry(curve,24,.009,6),black,0,0,0);
      }
    });
    block(van+.32,3.06,1.35,.55);
    block(right-.33,2.06,.54,.39);
    if(tub)block(x,2.5,.81,1.66);
  }
  bathroom(-4.2,false);bathroom(-1.8,true);
  const lintels=[];
  scene.traverse(o=>{if(o.userData.lintel)lintels.push(o)});
  batch(scene);
  const ray=new THREE.Raycaster(),pointer=new THREE.Vector2();
  const hud=container.querySelector('.viewer-hint');
  const controls=document.createElement('div'),pad=document.createElement('div');
  controls.className='tour-mode';pad.className='tour-pad';
  container.append(controls,pad);
  function button(root,label,fn){
    const b=document.createElement('button');b.type='button';b.textContent=label;
    b.className='ctrl-btn';b.onclick=fn;root.append(b);return b;
  }
  const overview=button(controls,'Обзор 3D',()=>setView('overview'));
  const inside=button(controls,'Прогулка внутри',()=>{mode(true);container.scrollIntoView({block:'center',behavior:'smooth'})});
  const views={
    overview:[0,-.6,.33,1.01,8.45],living:[-2.1,-2,.33,.99,5.25],
    bedroom:[2.1,-2.86,-.38,1.09,4.35],kitchen:[2.27,-.55,-.77,1.09,3.8],
    bath_shower:[-3,2.49,.06,1.29,2.76],bath_tub:[-.5,2.5,.06,1.29,2.92],
    plan:[0,-.6,0,1.569,8.45]
  };
  let current='overview',flight=null,goal=null,drag=null,hover=null,yaw=0,pitch=0,labels=false;
  const keys=new Set(),velocity=V(0,0,0);
  const pins=Object.entries({living:'Гостиная',bedroom:'Спальня',kitchen:'Кухня',bath_shower:'Душевая',bath_tub:'Ванная'}).map(([id,title])=>{
    const b=button(container,title,()=>setView(id));b.className='room-pin';
    const [x,z]=views[id];return [b,V(x,1,z)];
  });
  function stop(){
    keys.clear();goal=null;velocity.set(0,0,0);drag=null;
  }
  function mode(value){
    stop();walk=value;flight=null;hover=null;
    orbit.enabled=!walk;orbit.autoRotate=false;callbacks.onAutoRotateChange?.(false);
    upper.visible=ceiling.visible=walk;lintels.forEach(o=>o.visible=walk);
    overview.classList.toggle('is-active',!walk);inside.classList.toggle('is-active',walk);
    pad.hidden=!walk;camera.fov=walk?76:42;camera.updateProjectionMatrix();
    if(walk){
      camera.position.set(-2.39,1.62,-.54);yaw=0;pitch=-.13;
      canvas.focus({preventScroll:true});callbacks.onRoomChange?.('');
    }
    renderer.shadowMap.needsUpdate=true;
  }
  function setView(id,snap=false){
    mode(false);current=id;callbacks.onRoomChange?.(id);
    const [x,z,a,e,w]=views[id],target=V(x,id==='plan'?0:.54,z);
    const dist=w*.54/Math.tan(pi*42/360)*Math.max(1,1/camera.aspect)*(id==='overview'?1.43:id==='plan'?1.12:1.25);
    const end=V(Math.sin(a)*Math.cos(e),Math.sin(e),Math.cos(a)*Math.cos(e)).multiplyScalar(dist).add(target);
    orbit.minDistance=1.25;orbit.maxDistance=Math.max(26,dist*1.2);
    orbit.enableDamping=false;orbit.update();orbit.enableDamping=true;
    if(snap){orbit.target.copy(target);camera.position.copy(end);orbit.update()}
    else flight={target,end};
  }
  function resize(){
    const w=container.clientWidth,h=container.clientHeight;
    if(!w||!h)return;
    camera.aspect=w/h;camera.updateProjectionMatrix();
    renderer.setPixelRatio(Math.min(1.6,devicePixelRatio));renderer.setSize(w,h,false);
    if(!walk)setView(current,true);
  }
  const observer=new ResizeObserver(resize);observer.observe(container);resize();
  canvas.tabIndex=0;
  const direction={KeyW:[0,1],KeyS:[0,-1],KeyA:[-1,0],KeyD:[1,0],
    ArrowUp:[0,1],ArrowDown:[0,-1],ArrowLeft:[-1,0],ArrowRight:[1,0]};
  for(const [code,label] of [['KeyW','↑'],['KeyA','←'],['KeyS','↓'],['KeyD','→']]){
    const b=button(pad,label,null);
    b.onpointerdown=e=>{
      e.preventDefault();b.setPointerCapture(e.pointerId);keys.add(code);goal=null;
      canvas.focus({preventScroll:true});
    };
    b.onlostpointercapture=()=>keys.delete(code);
    b.onclick=()=>canvas.focus({preventScroll:true});
  }
  canvas.onkeydown=e=>{
    if(walk&&direction[e.code]){e.preventDefault();keys.add(e.code);goal=null}
  };
  canvas.onkeyup=e=>keys.delete(e.code);
  document.querySelectorAll('.light-switch button').forEach(b=>b.addEventListener('click',()=>{
    if(walk)canvas.focus({preventScroll:true});
  }));
  canvas.onblur=stop;
  function free(x,z,ignoreSwing=false){
    if(Math.abs(x)>3.99||z< -4.37||z>4.61||(z>3.2&&(x<2.12||x>2.76)))return false;
    if(walls.some(r=>Math.abs(x-r.x)<r.w/2+.14&&Math.abs(z-r.z)<r.d/2+.14))return false;
    return !doors.some(d=>{
      const dx=x-d.x,dz=z-d.z,c=Math.cos(d.angle),s=Math.sin(d.angle);
      const u=dx*c-dz*s,v=dz*c+dx*s;
      if(d.state.value<.82&&Math.abs(u)<.575&&Math.abs(v)<.17)return true;
      if(ignoreSwing)return false;
      const a=d.leaf.rotation.y;
      return Math.abs((u+.43)*Math.sin(a)+v*Math.cos(a))<.145&&
        Math.abs((u+.43)*Math.cos(a)-v*Math.sin(a)-.43)<.55;
    });
  }
  function move(dt){
    const p=camera.position,input=V(0,0,0);
    for(const code of keys){
      const [x,z]=direction[code];input.x+=x;input.z-=z;
    }
    input.applyAxisAngle(V(0,1,0),yaw);
    if(goal)input.subVectors(goal,p);
    const speed=goal?Math.min(1.63,input.length()*5):1.63;
    velocity.lerp(input.normalize().multiplyScalar(speed),1-Math.exp(-dt*13));
    const dx=velocity.x*dt,dz=velocity.z*dt;
    // A swinging leaf may briefly overlap the viewer. Allow a step out.
    const trapped=!free(p.x,p.z);
    const okX=free(p.x+dx,p.z,trapped);
    if(okX)p.x+=dx;
    const okZ=free(p.x,p.z+dz,trapped);
    if(okZ)p.z+=dz;
    if(goal&&(!okX||!okZ||goal.distanceTo(p)<.04))goal=null;
    camera.rotation.set(pitch,yaw,0,'YXZ');
  }
  function hit(e){
    const r=canvas.getBoundingClientRect();
    pointer.set((e.clientX-r.left)/r.width*2-1,1-(e.clientY-r.top)/r.height*2);
    ray.setFromCamera(pointer,camera);
    for(const h of ray.intersectObjects(scene.children,true)){
      let state,visible=true;
      for(let o=h.object;o;o=o.parent){
        if(!o.visible)visible=false;
        state ||= o.userData.action;
      }
      if(!visible)continue;
      if(state)return {state};
      if(h.object.userData.floor&&walk)return {point:h.point};
      if(!h.object.material.transparent)break;
    }
  }
  canvas.addEventListener('pointerdown',e=>{
    flight=null;canvas.focus({preventScroll:true});
    drag={x:e.clientX,y:e.clientY,yaw,pitch,moved:false};
    if(walk)canvas.setPointerCapture(e.pointerId);
  });
  canvas.onwheel=()=>flight=null;
  canvas.onpointermove=e=>{
    hover=e;if(!drag)return;
    const dx=e.clientX-drag.x,dy=e.clientY-drag.y;
    if(Math.hypot(dx,dy)>5)drag.moved=true;
    if(walk&&drag.moved){
      yaw=drag.yaw-dx*.005;pitch=THREE.MathUtils.clamp(drag.pitch-dy*.005,-1.45,1.45);
    }
  };
  canvas.onpointerleave=()=>hover=null;
  canvas.onpointercancel=()=>drag=null;
  canvas.addEventListener('pointerup',e=>{
    const tap=drag&&!drag.moved;drag=null;if(!tap)return;
    hover=e;
    const h=hit(e);
    if(h?.state){
      const door=doors.find(d=>d.state===h.state);
      if(door&&walk&&Math.hypot(camera.position.x-door.x,camera.position.z-door.z)<.29)return;
      h.state.on=!h.state.on;
    }
    else if(h?.point)goal=h.point.setY(1.62);
  });
  const visibility=new IntersectionObserver(([entry])=>active=entry.isIntersecting);
  let active=true,previous=0,lastHUD=0;
  visibility.observe(container);
  function frame(ms){
    requestAnimationFrame(frame);
    if(!active)return;
    const t=ms/1000,dt=Math.min(.05,t-previous);previous=t;
    if(walk)move(dt);
    else{
      if(flight){
        const f=1-Math.exp(-dt*7);
        camera.position.lerp(flight.end,f);orbit.target.lerp(flight.target,f);
        if(camera.position.distanceTo(flight.end)<.003)flight=null;
      }
      orbit.update();
    }
    dusk=THREE.MathUtils.damp(dusk,+night,4,dt);
    for(const update of updates)update(dt,t);
    const daylight=(1-dusk)*windows.reduce((sum,w)=>sum+w.value,0)/3;
    sky.intensity=.93+daylight*1.13;
    sun.intensity=.25+daylight*1.85;
    outlook.emissiveIntensity=.08+1.23*(1-dusk);
    outlook.color.setScalar(.05+.4*(1-dusk));
    ambient.forEach(l=>l.intensity=.69+3.45*dusk);
    if([...windows,...doors.map(d=>d.state)].some(s=>Math.abs(s.value-Number(s.on))>.005))
      renderer.shadowMap.needsUpdate=true;
    renderer.render(scene,camera);
    for(const [b,pos] of pins){
      b.hidden=!labels||walk;
      if(!b.hidden){
        const v=pos.clone().project(camera);
        b.style.transform='translate(-50%,-50%) translate('+(v.x+1)*container.clientWidth/2+'px,'+(1-v.y)*container.clientHeight/2+'px)';
      }
    }
    if(ms-lastHUD>90){
      const bar=document.querySelector('.mobile-bar');
      const overlap=bar?.offsetHeight ? Math.max(0,container.getBoundingClientRect().bottom-bar.getBoundingClientRect().top) : 0;
      container.style.setProperty('--tour-inset',Math.min(96,overlap)+'px');
      lastHUD=ms;
      const h=hover&&!drag?hit(hover):null,s=h?.state;
      canvas.style.cursor=h?'pointer':drag?'grabbing':'grab';
      hud.textContent=s?s.name+' · '+s.verbs[+s.on]:h?.point?'Перейти сюда':walk?'WASD / стрелки · Тяните для осмотра · Нажмите на пол для шага':'Тяните для вращения · Колесо для масштаба · Нажимайте на предметы';
    }
  }
  requestAnimationFrame(frame);
  return {
    setView,resetView:()=>setView('overview'),
    setLighting:value=>night=value==='evening',
    get labelsVisible(){return labels},
    toggleLabels(){if(walk)setView('overview');return labels=!labels},
    toggleAutoRotate(){if(walk)setView('overview');return orbit.autoRotate=!orbit.autoRotate}
  };
}
