import * as THREE from './vendor/three.module.js';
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
    paint(c.getContext('2d',{willReadFrequently:true}),size);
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
      if(type==='plaster'||type==='marble'){
        for(let i=0;i<1800;i++){
          const x=s*rand(),y=s*rand(),r=5+rand()*65;
          const g=c.createRadialGradient(x,y,0,x,y,r);
          g.addColorStop(0,rand()<.5?'#ffffff06':'#20201606');g.addColorStop(1,'#ffffff00');
          c.fillStyle=g;c.fillRect(x-r,y-r,2*r,2*r);
        }
        if(type==='marble')for(let j=0;j<90;j++){
          c.beginPath();c.strokeStyle='#fffefc55';c.lineWidth=.2+rand();
          let y=rand()*800-340;
          for(let x=0;x<s;x+=3)c.lineTo(x,y+=1.8+6*(rand()-.5)+Math.sin(x*.038)*2);
          c.stroke();
        }
      }
      if(type==='board'||type==='oak'){c.translate(s,0);c.rotate(pi/2)}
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
    const n=map.image.width,data=map.image.getContext('2d').getImageData(0,0,n,n).data;
    function relief(normal){
      const t=texture(c=>{
        const out=c.createImageData(n,n),a=out.data;
        const height=(x,y)=>data[4*((y+n)%n*n+(x+n)%n)];
        for(let y=0,k=0;y<n;y++)for(let x=0;x<n;x++,k+=4){
          const h=height(x,y);
          a[k]=normal?128+(h-height(x+1,y))*.42:255;
          a[k+1]=normal?128+(height(x,y+1)-h)*.42:255-h*.24;
          a[k+2]=a[k+3]=255;
        }
        c.putImageData(out,0,0);
      },n);
      t.colorSpace=THREE.NoColorSpace;return t;
    }
    const m=mat(0xffffff,{map,normalMap:relief(true),roughnessMap:relief(false),
      roughness:({tile:.34,board:.61,marble:.27,leather:.32})[type]||.92});
    m.period=period;
    return m;
  }
  const floor=finish('#d8bc97','board',2.4),oak=finish('#c7a274','oak',1.25);
  const wall=finish('#a9aba9','plaster',1.6),tile=finish('#faf9f6','tile',1.2);
  const linen=finish('#fffdf9','fabric',.65),throwMat=finish('#999996','fabric',.5);
  const white=mat(0xfaf8f3),black=mat(0x1a1c1f),leather=finish('#232225','leather',.32);
  const cream=finish('#dbcab3','fabric',.65),curtain=finish('#827f7c','fabric',1);
  const steel=mat(0xabb4b9,{metalness:.32,roughness:.25}),stone=finish('#888789','plaster',.8);
  const glass=mat(0x97c6d2,{transparent:true,opacity:.2,depthWrite:false,side:THREE.DoubleSide});
  const screen=mat(0x10151c,{roughness:.18}),mirror=mat(0xb7c7cf,{roughness:.12});
  const glow=mat(0xfff0ce,{emissive:0xffe6bc,emissiveIntensity:2});
  const ceiling=new THREE.Group();
  scene.add(ceiling);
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
      box(white,0,1.43,0,width,2.86,.55);
      for(const s of [-1,1]){
        box(white,s*width/4,1.44,.293,width/2-.009,2.8,.04,.008);
        box(black,s*.047,1.34,.338,.024,2.48,.038);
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
  live(ceiling);
  const updates=[],doors=[],windows=[],signs=[-1,1];
  function action(node,name,verbs,update,on=false){
    const state={node,name,verbs,on,value:+on};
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
  const ambient=[[-2,-2],[2,-3],[2,1],[-3.4,2.6],[2.8,2.65],[-1.2,2.2]].map(([x,z])=>point(x,2.55,z,0xffdbac,4));
  function block(x,z,w,d){walls.push({x,z,w,d})}
  const cutaways=[];
  function partition(x,z,w,d,m=wall,cut=true){
    block(x,z,w,d);
    const h=cut ? .38 : 2.88;
    box(m,x,h/2,z,w,h,d);
    if(cut){
      const part=live(box(m,x,1.63,z,w,2.5,d));
      cutaways.push({part,x,z,w,d});
    }
  }
  function door(name,x,z,angle,dir,entry=false){
    group(x,z,angle,()=>{
      for(const s of signs)box(entry?black:doorGrey,s*.46,1.1,0,.045,2.2,.15);
      box(entry?black:doorGrey,0,2.2,0,.97,.06,.15);
      live(box(wall,0,2.55,0,.97,.66,.11)).userData.lintel=true;
      const leaf=group(-.43,0,0,()=>{
        box(entry?black:doorGrey,.43,1.08,0,.86,2.16,.045,.009);
        for(const s of signs){
          disc(entry?steel:black,.77,1,s*.04,.036,.04).rotation.x=pi/2;
          box(entry?steel:black,.71,1,s*.07,.16,.022,.03);
        }
      });
      const state=action(leaf,name,['Открыть','Закрыть'],v=>leaf.rotation.y=dir*v*pi*.5);
      doors.push({state,x,z,angle,leaf});
    });
  }
  const doorGrey=mat(0x90918d),marble=finish('#898885','marble',.9);
  live(box(floor,0,-.09,-.3,8.92,.18,8.32)).userData.floor=true;
  for(const [x,z,w,d] of [[-3.4,2.8,2,2],[2.8,2.7,3.2,2.2]])
    live(box(tile,x,.005,z,w,.01,d)).userData.floor=true;
  partition(-4.4,-4.1,.12,.6);
  partition(-4.4,.1,.12,3.4);
  partition(-4.4,2.8,.12,2,tile);
  partition(4.4,-1.4,.12,6);
  partition(4.4,2.7,.12,2.2,tile);
  partition(.2,-2.315,.12,4.17);
  partition(.2,.8,.12,.14);
  door('Спальня и кухня',.2,.25,-pi/2,-1);
  partition(-3.965,.8,.87,.12);
  partition(-1.185,.8,2.77,.12);
  door('Гостиная',-3.05,.8,0,1);
  partition(-3.995,1.8,.81,.12,tile);
  partition(-2.515,1.8,.23,.12,tile);
  door('Душевая',-3.11,1.8,0,1);
  partition(-2.4,2.8,.12,2);
  partition(2.3,1.6,4.2,.12);
  live(box(tile,2.8,1.44,1.668,3.08,2.88,.014)).userData.lintel=true;
  partition(1.2,1.7,.12,.2);
  partition(1.2,3.28,.12,1.04);
  door('Ванная',1.2,2.28,-pi/2,-1);
  partition(-3.4,3.8,2,.12,tile);
  partition(-.6,3.8,3.6,.12);
  partition(2.8,3.8,3.2,.12,tile);
  box(black,-1.7,1.12,3.704,1,2.24,.08,.012);
  handle(-1.34,1,3.638,.17);disc(steel,-1.7,1.56,3.65,.016,.03).rotation.x=pi/2;
  box(throwMat,-1.7,.009,3.25,.91,.016,.62);
  for(let i=-4;i<=4;i++)box(black,-1.7+i*.092,.018,3.25,.009,.002,.57).rotation.y=.12;
  parent=ceiling;
  box(white,0,2.93,-.3,8.92,.1,8.32).castShadow=false;
  for(const x of [1.85,2.8,3.75,-3.85,-2.95,-1.75,-.7])
    for(const z of x>0?[2.1,3.28]:x< -2?[2.4,3.3]:[1.4])
      disc(glow,x,2.865,z,.056,.025);
  box(white,-.9,2.862,2.56,.62,.03,.62);disc(white,-1.54,2.84,2.56,.09,.07);
  for(const z of [-3.6,-.65])for(let i=0;i<10;i++)box(steel,-2,2.868,z+i*.014,.74,.018,.007);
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
  // The river horizon stays at eye level as the visitor approaches the glazing.
  function panorama(evening){
    const map=texture((c,s)=>{
      const sky=c.createLinearGradient(0,0,0,530);
      sky.addColorStop(0,evening?'#08122c':'#5595c8');
      sky.addColorStop(.8,evening?'#394765':'#b4d2e7');
      sky.addColorStop(1,evening?'#e09565':'#f3e7d8');
      c.fillStyle=sky;c.fillRect(0,0,s,s);
      for(let j=0;j<3;j++){
        for(let x=0;x<s;){
          const w=12+Math.floor(rand()*54),h=10+Math.floor(rand()*(76-j*22)),y=535-h;
          c.fillStyle=(evening?['#49495b','#293247','#131d2b']:['#a6b0bd','#8995a0','#747b81'])[j];
          c.fillRect(x,y,w,h);c.fillRect(x+5,y-3,w*.42,4);
          c.fillStyle='#19223552';c.fillRect(x,y,w*.2,h);
          for(let a=x+3;a<x+w-3;a+=5)for(let b=y+4;b<533;b+=6){
            c.fillStyle=evening&&rand()<.37?'#ffd391':rand()<.34?'#dce4ec44':'#1f304755';
            c.fillRect(a,b,2,3);
          }
          x+=w+1;
        }
      }
      const river=c.createLinearGradient(0,535,0,s);
      river.addColorStop(0,evening?'#39455a':'#9db5c2');river.addColorStop(1,evening?'#0c1829':'#547484');
      c.fillStyle=river;c.fillRect(0,535,s,s-535);
      for(let i=0;i<18000;i++){
        c.fillStyle=rand()<.4?'#ffe9c632':'#13243621';
        c.fillRect(rand()*s,536+rand()*488,rand()*17,rand()*1.7);
      }
      if(evening)for(let x=6;x<s;x+=41)for(let i=0;i<94;i++){
        c.fillStyle='#ffcb8377';c.fillRect(x+rand()*9,536+rand()**3*95,rand()*6,1);
      }
    },1024);
    return mat(0x000000,{emissive:0xffffff,emissiveMap:map,side:THREE.BackSide});
  }
  const daySky=panorama(false),nightSky=panorama(true);
  const horizon=live(mesh(new THREE.CylinderGeometry(33,33,45,96,1,true),daySky,0,2.61,0));
  horizon.geometry.attributes.uv.array.forEach((v,i,a)=>{if(i%2===0)a[i]=v*5});
  horizon.castShadow=horizon.receiveShadow=false;
  const panes=[];
  function bay(name,x,z,w,a){
    group(x,z,a,()=>{
      const pane=live(box(glass,0,1.393,0,w,2.68,.016));
      panes.push(pane);
      const sections=w>3?3:2;
      for(let i=0;i<=sections;i++)box(black,w*(i/sections-.5),1.42,0,.068,2.84,.095);
      for(const y of [.055,2.69])box(black,0,y,0,w,.11,.11);
      box(stone,0,.009,.29,w*.79,.016,.17);
      for(let i=0;i<9;i++)box(black,0,.019,.22+i*.017,w*.79,.005,.006);
      box(black,0,2.825,.16,w,.035,.06);
      const light=point(0,2,.55,0xd9eeff,5);
      const panels=signs.map(s=>drape(curtain,s*w*.5,.16,-s*w*.15));
      const state=action(panels[0],name,['Раздвинуть','Задвинуть'],v=>{
        panels.forEach((o,i)=>o.scale.x=-signs[i]*w*(.53-.4*v));
        light.intensity=(1-dusk)*v*3;
      },true);
      live(panels[1]).userData.action=state;windows.push(state);
    });
  }
  bay('Шторы · гостиная',-1.95,-4.4,3.3,0);
  bay('Шторы · запад',-4.4,-2.7,2.2,pi/2);
  bay('Шторы · спальня',2.35,-4.4,1.7,0);
  for(const [x,w] of [[-4,.8],[.6,1.8],[3.8,1.2]])partition(x,-4.4,w,.12);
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
      if(x>0)unit.scale.x=unit.scale.y=.86,unit.position.y=.2;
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
  function backsplash(x,z,w,a,full=false){
    group(x,z,a,()=>{
      for(let j=full?-8:0;j<(full?3:6);j++)for(let i=0;i<w+(j%2)*.125-.001;i+=.25){
        const left=Math.max(0,i-(j%2)*.125),right=Math.min(w,i+.25-(j%2)*.125);
        box(subway,(left+right-w)/2,.96+j*.11,0,right-left-.003,.107,.026,.009);
      }
    });
  }
  function drawers(m,x,z,w,h,n){
    box(m,x,h/2,z,w,h,.44,.009);
    for(let i=0;i<n;i++){
      const y=(i+.5)*h/n;
      box(m,x,y,z+.23,w-.008,h/n-.006,.03,.006);handle(x,y+.045,z+.26,w*.42);
    }
  }
  function desk(x,z,w,studio){
    group(x,z,pi/2,()=>{
      box(white,0,.756,0,w,.045,.53,.009);
      drawers(white,w/2-.23,0,.46,.733,3);
      if(studio)drawers(white,-w/2+.24,0,.48,.733,3);
      else {
        box(white,-w/2+.02,.37,0,.04,.74,.5);
        const path=[[-.48,.78,0],[-.51,1.15,0],[-.36,1.21,.08],[-.29,1.15,.12]].map(p=>V(...p));
        mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(path),24,.012,8),black,0,0,0);
        disc(black,-.48,.79,0,.079,.02);dome(black,-.29,1.13,.12,.08);
      }
      const b=-w/2-.245;
      for(const y of [.05,.4])box(white,b,y,0,.49,.038,.49);
      for(const i of signs)box(white,b+i*.23,.22,0,.028,.36,.49);
      shadow(0,0,w*1.35,.95);
    });
    chair(x+.56,z+.07,-pi/2);
    block(x,z+.24,.54,w+.48);
  }
  tv(-4.29,-.48,pi/2);desk(-4.065,-.64,1.61,false);
  tv(.302,-2.36,pi/2);desk(.535,-2.36,2.52,true);
  drawers(white,-4,-4.08,.61,.88,3);
  disc(white,-4,.98,-4.08,.094,.2);
  const green=mat(0x576a36);
  for(let i=0;i<13;i++){
    const leaf=mesh(new THREE.SphereGeometry(1,10,8),green,-4+.055*Math.sin(i),1.18,-4.08+.05*Math.cos(i));
    leaf.scale.set(.026,.12+rand()*.1,.012);leaf.rotation.set(Math.sin(i)*.53,i,Math.cos(i)*.45);
  }
  function sockets(x,y,z,a=0){
    group(x,z,a,()=>{
      box(black,0,y,0,.27,.088,.022,.006);
      for(const i of [-1,0,1])disc(screen,i*.083,y,.013,.031,.009).rotation.x=pi/2;
    });
  }
  box(oak,.105,.575,-2.35,.07,1.15,2.7);
  for(const z of [-3.53,-1.17])sockets(.054,.86,z,-pi/2);
  shadow(-.46,-2.35,1.86,3.55);
  box(leather,-.46,.21,-2.35,1,.29,2.34,.08);
  for(const i of signs)box(leather,-.46,.43,-2.35+i*1.1,1.02,.52,.19,.09);
  for(let i=0;i<6;i++){
    const z=-3.18+i*.332;
    for(const j of [0,1]){
      box(leather,-.766+j*.337,.437,z,.345,.207,.335,.064);
      box(leather,-.18+j*.066,.65+j*.25,z,.285,.28,.334,.073).rotation.z=-.24;
    }
  }
  for(const [x,z,r,h,m] of [[-1.63,-2.47,.38,.45,oak],[-1.81,-1.92,.31,.32,marble]]){
    shadow(x,z,1.2,1.45);disc(m,x,h,z,r,.038,r*1.42);
    for(const i of signs)for(const j of signs)rod(black,[x+i*r*.62,0,z+j*r*.83],[x+i*r*.48,h,z+j*r*.68],.013);
  }
  disc(mat(0xb98c4e,{metalness:.48}),-1.63,.48,-2.47,.068,.017);
  disc(glass,-1.63,.55,-2.47,.061,.13);disc(white,-1.63,.52,-2.47,.042,.076);
  const subway=mat(0xf6f6f4,{roughness:.26});
  box(oak,-1.23,.777,.474,2.2,.066,.52,.012);
  backsplash(-1.22,.72,2.39,0,true);chair(-1.44,.012);
  sockets(-.37,.96,.688,pi);
  for(const x of [-1.34,-1.1])lamp(x,1.65,.55,true);
  box(throwMat,-.61,.815,.45,.37,.009,.29);disc(black,-.61,.873,.45,.044,.11);
  for(let i=-2;i<=2;i++)rod(oak,[-.61,.92,.45],[-.61+i*.035,1.12,.45+.05*Math.cos(i)],.003);
  function niche(x,z,w){
    box(oak,x,1.24,z,w,2.48,.045);box(oak,x,.41,z-.2,w,.065,.43);
    for(const i of [-1,0,1])box(black,x+i*w*.31,1.67,z-.07,.023,.09,.11);
    block(x,z-.2,w,.43);
  }
  niche(-3.94,.704,.73);niche(-.64,3.69,.92);
  box(oak,4.305,1.44,-2.3,.063,2.88,4);
  sockets(4.25,.84,-3.49,-pi/2);
  shadow(3.21,-2.18,3.3,2.88);
  box(cream,3.23,.22,-2.18,2.05,.39,1.8,.075);
  box(linen,3.23,.48,-2.18,2.05,.26,1.8,.104);
  // The covers bend over the mattress edge, with more tension along the fold.
  function cover(m,x,width,lift){
    const g=new THREE.PlaneGeometry(width,2.44,52,84),p=g.attributes.position;
    for(let i=0;i<p.count;i++){
      const u=p.getX(i),v=p.getY(i),edge=Math.max(0,Math.abs(v)-.85);
      const q=x+u-2.976;
      const crease=Math.sin(41*q+3*Math.sin(6*v))+Math.sin(17*q+13*v);
      const side=.095*(1-Math.exp(-edge*11));
      const height=.718+lift-.93*(edge-side)+(.005+edge*.026)*crease
        +.009*Math.cos(8*v+2*q)-.015*q*q;
      p.setXYZ(i,u,height,Math.sign(v)*(Math.min(.85,Math.abs(v))+side+edge*(.018*crease+lift*2.7)));
    }
    g.computeVertexNormals();m.side=THREE.DoubleSide;
    mesh(g,m,x,0,-2.18);
  }
  box(linen,2.984,.617,-2.18,1.64,.148,1.78,.073);
  cover(linen,2.976,1.65,0);cover(throwMat,2.55,.56,.024);
  box(linen,3.376,.732,-2.18,.19,.044,1.817,.021);
  function pillow(x,y,z,w,h,d,angle){
    const g=new THREE.SphereGeometry(1,48,32),p=g.attributes.position;
    const curve=n=>Math.sign(n)*Math.abs(n)**.57;
    for(let i=0;i<p.count;i++){
      const u=curve(p.getX(i)),v=curve(p.getY(i)),a=curve(p.getZ(i));
      const wrinkle=.01*Math.cos(28*u+4*a)*a**6+.005*Math.sin(22*a)*u**6;
      p.setXYZ(i,u*w*.5,v*h*.5+wrinkle,a*d*.5);
    }
    g.computeVertexNormals();mesh(g,linen,x,y,z).rotation.z=angle;
  }
  for(const i of signs){
    pillow(3.925,.792,-2.18+i*.43,.5,.26,.84,.34);
    pillow(3.63,.843,-2.18+i*.42,.4,.205,.74,.51);
  }
  group(4,-3.49,-pi/2,()=>drawers(oak,0,0,.55,.52,2));
  lamp(4,.98,-3.49,false);
  function lights(x,z,style){
    const bulb=mat(0xffefd7,{emissive:0xffe4bc}),l=point(x,2.04,z,0xffd5a5,3.8);
    const unit=group(x,z,0,()=>{
      if(style==='Бар'){
        for(const i of [-.7,0,.7]){
          disc(black,i,2.57,0,.007,.62);dome(black,i,2.13,0,.158);disc(bulb,i,2.126,0,.151,.014);
        }
      }else for(const [a,b,r,y] of [[-.48,0,.23,2.58],[0,0,.322,2.52],[.51,.02,.23,2.6],[.26,.36,.156,2.56]]){
        const m=x<0?white:black;
        rod(m,[a,y,b-r],[a,2.88,b-r],.009);
        for(const dy of [0,-.026])mesh(new THREE.TorusGeometry(r,.018,8,56),dy?bulb:m,a,y+dy,b).rotation.x=pi/2;
      }
    });
    action(unit,style,switchVerbs,v=>{bulb.emissiveIntensity=v*3;l.intensity=v*(1.9+dusk*3)},true);
  }
  lights(-2.2,-2.06,'Люстра гостиной');lights(2.26,-2.28,'Люстра спальни');lights(3.16,0,'Бар');
  box(oak,3.17,.575,-.29,2.34,1.15,.095);
  box(oak,3.17,1.125,.023,2.34,.05,.548,.01);
  for(const x of [2.59,3.59])chair(x,.427,pi,true);
  wardrobe(.51,3.405,pi,1.19);
  box(mirror,-.106,1.37,3.39,.036,2.45,.53);
  box(white,-.57,.225,1.085,1.04,.45,.44,.024);
  for(const rect of [[3.23,-2.18,2.05,1.86],[-.46,-2.35,1,2.36],[-1.68,-2.29,.71,1.21],[3.17,0,2.34,.6],[2.76,1.245,3.14,.6],[-1.23,.474,2.2,.52],[.51,3.405,1.19,.62],[-.57,1.085,1.04,.45],[4,-3.49,.52,.54],[-4,-4.08,.61,.5]])block(...rect);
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
      if(count>1)drops.rotation.y=.07*Math.sin(t*7);
      drops.position.y=level;drops.scale.y=y-level;
      drops.scale.x=drops.scale.z=v*(1+.07*Math.sin(t*35));
      ripple.position.y=level+.003;ripple.scale.setScalar((t*1.7%1)*.119*v);
    };
  }
  function tap(x,y,z,m=black){
    const unit=group(x,z,0,()=>{
      if(m===steel){
        const arc=[V(0,y,.24),V(0,y+.29,.24),V(0,y+.38,.12),V(0,y+.33,.012),V(0,y+.245,0)];
        mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(arc),32,.016,10),steel,0,0,0);
        rod(steel,[0,y+.09,.24],[.09,y+.14,.24],.01);
        return;
      }
      disc(m,0,y+.141,.185,.021,.34);
      rod(m,[0,y+.29,.185],[0,y+.29,0],.02);
      disc(m,0,y+.266,0,.022,.061);
      box(m,0,y+.314,.13,.033,.016,.138);
    });
    const flow=stream(x,y+.245,z,y-(m===steel?.089:.115));
    const target=box(mat(0xffffff,{transparent:true,opacity:0,depthWrite:false}),x,y+.16,z+.084,.18,.36,.33);
    target.castShadow=false;unit.add(target);target.position.set(0,y+.16,.084);
    action(unit,'Смеситель',switchVerbs,(v,t)=>flow(v,t));
  }
  const kitchen=group(2.44,1.235,0,()=>{
    backsplash(0,.285,2.4,pi);
    for(const x of [-.9,-.3,.3,.9]){
      box(white,x,2.185,.08,.597,1.28,.39,.006);
      box(white,x,.406,0,.599,.814,.54);
      for(const y of [.253,.65]){
        box(white,x,y,-.286,.595,.39,.035,.006);handle(x,y+.105,-.32);
      }
    }
    box(glow,0,1.54,-.093,2.34,.016,.03);point(0,1.43,-.14).intensity=.51;
    box(white,.33,.883,0,1.76,.062,.61,.008);
    box(white,-1.15,.883,0,.12,.062,.61,.008);
    for(const side of signs)box(white,-.82,.883,side*.262,.54,.062,.086,.005);
    basin(steel,-.82,.929,0,.535,.44,.12,.028);

    tap(-.82,.925,0,steel);
    box(screen,.08,.931,0,.37,.025,.51,.008);
    for(const z of [-.12,.12])mesh(new THREE.TorusGeometry(.098,.003,6,44),steel,.08,.945,z).rotation.x=pi/2;
    disc(screen,.82,1.053,0,.094,.265);
    disc(black,.82,1.195,0,.099,.022);
    mesh(new THREE.TorusGeometry(.078,.013,8,32),black,.915,1.058,0);
    rod(black,[.77,1.09,0],[.68,1.17,0],.033);
    box(white,1.55,1.415,0,.675,2.83,.61,.014);box(black,1.32,1.35,-.33,.024,.98,.05);
  });
  live(kitchen);
  function bathroom(tub){
    const x=tub?3.9:-3.97,van=tub?2.75:-3.34,washer=tub?2.08:-2.76;
    const base=tub?.56:.074;
    if(tub){
      basin(white,x,base,2.438,.81,1.758,.53,.056);
      box(white,x,.052,2.438,.75,.084,1.55,.032);
      rod(black,[3.45,2.41,1.52],[3.45,2.41,3.34],.016);
      rod(black,[3.45,2.41,1.52],[4.34,2.41,1.52],.016);
      rod(black,[3.45,2.41,1.52],[3.45,2.88,1.52],.01);
      group(3.45,3.31,pi/2,()=>{
        const fabric=drape(finish('#414145','fabric',1),0,0,.37,1.97);
        fabric.position.y=1.41;
        action(fabric,'Шторка ванны',['Задвинуть','Раздвинуть'],v=>fabric.scale.x=.37+1.45*v);
      });
    }else{
      box(tile,x,.04,2.84,.706,.063,.95);
      box(glass,x+.35,1.14,2.9,.016,2.21,.86);
      for(const y of [.075,2.25])box(black,x+.35,y,2.9,.024,.022,.86);
      for(let j=0;j<6;j++)rod(black,[-4.32,1.39,3.04+j*.04],[-4.11,1.39,3.04+j*.04],.005);
      for(let j=0;j<8;j++)box(black,-2.523,.78+j*.111,2.13,.034,.025,.568);
      for(const z of [1.87,2.39])disc(black,-2.52,1.17,z,.017,.94);
      box(linen,-2.563,1.118,2.13,.045,.58,.34,.02);
    }
    mesh(new THREE.TorusGeometry(.266,.006,8,64),glow,van,1.585,3.253);
    const rain=group(x,3.06,0,()=>{
      rod(black,[0,.89,.219],[0,2.21,.219],.018);
      rod(black,[0,2.21,.219],[0,2.21,0],.018);
      disc(black,0,2.18,0,.131,.035);
      rod(black,[.123,1.32,.19],[.123,1.59,.18],.021);
      disc(black,.123,1.59,.156,.054,.03).rotation.x=pi/2;
      mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3([V(0,.91,.15),V(.18,.62,.1),V(.123,1.32,.19)]),32,.009,8),black,0,0,0);
      handle(0,.91,.205,.28);
      rod(black,[0,.91,.198],[0,.91,0],.018);
      disc(black,0,.89,0,.02,.055);
    });
    const control=box(mat(0xffffff,{transparent:true,opacity:0,depthWrite:false}),0,.93,.12,.33,.23,.26);
    rain.add(control);control.position.set(0,.93,.12);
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
    box(white,van,.495,3.067,.551,.45,.51,.013);
    for(const y of [.39,.605]){
      box(white,van,y,2.8,.545,.207,.028,.007);handle(van,y,2.77,.19);
    }
    box(black,van,.739,3.06,.566,.045,.54);
    basin(white,van,.901,3.008,.482,.375,.145,.029);tap(van,.901,3.008);
    for(const [m,z,r] of [[black,3.302,.276],[mirror,3.277,.256]])
      disc(m,van,1.585,z,r,.034).rotation.x=pi/2;
    box(white,washer,.447,3.027,.54,.86,.588,.024);
    for(const [m,z,r] of [[steel,2.726,.212],[black,2.701,.184],[screen,2.684,.148]])
      disc(m,washer,.414,z,r,.036).rotation.x=pi/2;
    box(screen,washer+.149,.766,2.724,.205,.085,.025);
    disc(steel,washer-.045,.763,2.718,.043,.039).rotation.x=pi/2;
    group(tub?2.14:-4.325,tub?1.34:1.77,tub?pi/2:pi,()=>{
      box(black,-.014,.99,0,.025,.157,.242);
      shadow(-.27,0,.92,.72,.015);
      disc(white,-.259,.302,0,.275,.246,.186);

      disc(mat(0xbababb),-.272,.438,0,.245,.016,.185);
      disc(screen,-.272,.448,0,.175,.006,.12);
      const lid=group(-.054,0,0,()=>box(white,-.218,0,0,.47,.042,.381,.021));
      lid.position.y=.476;
      action(lid,'Крышка унитаза',['Поднять','Опустить'],v=>lid.rotation.z=-1.52*v);
      {
        rod(black,[-.06,.67,.308],[-.103,.88,.308],.02);
        const curve=new THREE.CatmullRomCurve3([V(-.06,.68,.308),V(-.13,.205,.391),V(-.045,.59,.502)]);
        mesh(new THREE.TubeGeometry(curve,24,.009,6),black,0,0,0);
      }
    });
    block(tub?2.42:-3.05,3.45,1.18,.59);
    block(tub?2.14:-4.06,tub?2:2.17,tub?.4:.54,tub?.54:.4);
    block(x,tub?2.84:3.26,tub?.81:.72,tub?1.76:.86);
  }
  for(const tub of [false,true])group(0,.4,0,()=>bathroom(tub));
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
    overview:[0,-.3,.33,1.04,8.95],living:[-2.1,-1.8,.22,1.06,5.25],
    bedroom:[2.3,-2.35,-.25,1.09,4.35],kitchen:[2.54,.56,2.88,1.08,3.8],
    bath_shower:[-3.4,2.8,3,1.3,2.62],bath_tub:[2.8,2.7,3,1.3,3.32],
    plan:[0,-.3,0,1.569,8.95]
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
    ceiling.visible=walk;lintels.forEach(o=>o.visible=walk);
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
    if(Math.abs(x)>4.19||z< -4.17||z>3.59)return false;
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
    if(goal&&(!okX||!okZ||goal.distanceTo(p)<.04)){
      goal=null;velocity.set(0,0,0);
    }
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
      if(state)return {state,node:h.object.userData.action?h.object:state.node};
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
      goal=null;
      const door=doors.find(d=>d.state===h.state);
      if(door&&walk){
        const dx=camera.position.x-door.x,dz=camera.position.z-door.z;
        if(Math.abs(dx*Math.cos(door.angle)-dz*Math.sin(door.angle))<.59&&
           Math.abs(dz*Math.cos(door.angle)+dx*Math.sin(door.angle))<.2)return;
      }
      h.state.on=!h.state.on;
    }
    else if(h?.point)goal=h.point.setY(1.62);
  });
  const marker=mesh(new THREE.TorusGeometry(.116,.007,6,40),glow,0,.026,0);
  marker.rotation.x=pi/2;marker.visible=false;
  const tip=document.createElement('span');
  tip.style.cssText='position:absolute;pointer-events:none;background:#181919eb;color:white;border:1px solid #deb98d;padding:7px 12px;border-radius:8px;font:13px system-ui;z-index:5';
  tip.hidden=true;container.append(tip);
  const outline=new THREE.BoxHelper(scene,0xf5c78b);
  outline.visible=false;outline.raycast=()=>{};scene.add(outline);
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
    sky.intensity=.63+daylight*1.31;
    sun.intensity=.25+daylight*1.85;
    horizon.visible=walk;
    horizon.material=dusk>.5?nightSky:daySky;
    daySky.emissiveIntensity=1.22-dusk;
    nightSky.emissiveIntensity=.9;
    for(const pane of panes)pane.visible=!walk;
    ambient.forEach(l=>l.intensity=.48+3.15*dusk);
    if([...windows,...doors.map(d=>d.state)].some(s=>Math.abs(s.value-Number(s.on))>.005))
      renderer.shadowMap.needsUpdate=true;
    marker.visible=!!goal&&walk;
    if(goal)marker.position.set(goal.x,.027,goal.z);
    kitchen.visible=walk||current!=='bath_tub'||camera.position.z>1.6;
    for(const {part,x,z,w,d} of cutaways){
      const ext=Math.abs(x)===4.4||z===-4.4||z===3.8;
      const back=w>d?(z-orbit.target.z)*(camera.position.z-orbit.target.z)<0:
        (x-orbit.target.x)*(camera.position.x-orbit.target.x)<0;
      const show=walk||(current!=='plan'&&back&&(ext||!['overview','plan'].includes(current)));
      if(show!==part.visible){part.visible=show;renderer.shadowMap.needsUpdate=true}
    }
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
      tip.hidden=!s;
      outline.visible=!!s;
      if(s){
        outline.setFromObject(h.node);
        tip.textContent=s.name+' · '+s.verbs[+s.on];
        const rect=canvas.getBoundingClientRect();
        tip.style.left=Math.max(4,Math.min(rect.width-tip.offsetWidth-5,hover.clientX-rect.left+13))+'px';
        tip.style.top=Math.max(5,hover.clientY-rect.top-48)+'px';
      }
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
