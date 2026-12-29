import * as THREE from './vendor/three.module.min.js';
import { OrbitControls } from './vendor/OrbitControls.js';

export function initApartment3D({ container, onRoomSelect }) {
  if (!container) return null;

  // --- Procedural PBR Canvas Textures (zero external CDN, crisp detail) ---
  function makeHerringboneTexture() {
    const c = document.createElement('canvas');
    c.width = 512; c.height = 512;
    const ctx = c.getContext('2d');
    ctx.fillStyle = '#c8a77e';
    ctx.fillRect(0, 0, 512, 512);
    const tones = ['#cfa97e', '#c1996c', '#d5b389', '#b88f62', '#cba579'];
    const pw = 64, ph = 16;
    for (let y = -64; y < 576; y += ph) {
      for (let x = -64; x < 576; x += pw) {
        ctx.save();
        ctx.translate(x, y);
        ctx.rotate(((Math.floor(x / pw) + Math.floor(y / ph)) % 2 === 0 ? 1 : -1) * Math.PI / 4);
        ctx.fillStyle = tones[Math.abs((x * 7 + y * 13) % tones.length)];
        ctx.fillRect(0, 0, pw - 1.5, ph - 1.5);
        ctx.strokeStyle = 'rgba(70,45,20,0.22)';
        ctx.lineWidth = 1;
        ctx.strokeRect(0, 0, pw - 1.5, ph - 1.5);
        ctx.restore();
      }
    }
    const tex = new THREE.CanvasTexture(c);
    tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
    tex.repeat.set(3.5, 3.5);
    tex.colorSpace = THREE.SRGBColorSpace;
    return tex;
  }

  function makeTileTexture(baseHex, groutHex, cells = 6) {
    const c = document.createElement('canvas');
    c.width = 512; c.height = 512;
    const ctx = c.getContext('2d');
    ctx.fillStyle = baseHex;
    ctx.fillRect(0, 0, 512, 512);
    // Subtle travertine mineral veins
    for (let i = 0; i < 180; i++) {
      ctx.fillStyle = i % 2 === 0 ? 'rgba(255,255,255,0.06)' : 'rgba(90,80,68,0.05)';
      ctx.fillRect(Math.random() * 512, Math.random() * 512, 40 + Math.random() * 90, 2 + Math.random() * 4);
    }
    const step = 512 / cells;
    ctx.strokeStyle = groutHex;
    ctx.lineWidth = 3;
    for (let i = 0; i <= cells; i++) {
      ctx.beginPath(); ctx.moveTo(i * step, 0); ctx.lineTo(i * step, 512); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(0, i * step); ctx.lineTo(512, i * step); ctx.stroke();
    }
    const tex = new THREE.CanvasTexture(c);
    tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
    tex.repeat.set(2.2, 2.2);
    tex.colorSpace = THREE.SRGBColorSpace;
    return tex;
  }

  function makeConcreteTexture() {
    const c = document.createElement('canvas');
    c.width = 512; c.height = 512;
    const ctx = c.getContext('2d');
    ctx.fillStyle = '#7c7b77';
    ctx.fillRect(0, 0, 512, 512);
    for (let i = 0; i < 4000; i++) {
      const v = 95 + Math.floor(Math.random() * 45);
      ctx.fillStyle = `rgba(${v},${v},${v - 2},0.35)`;
      ctx.fillRect(Math.random() * 512, Math.random() * 512, 3, 3);
    }
    ctx.strokeStyle = 'rgba(40,40,38,0.28)';
    ctx.lineWidth = 2;
    for (let y = 128; y < 512; y += 128) {
      ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(512, y); ctx.stroke();
    }
    for (let x = 256; x < 512; x += 256) {
      ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, 512); ctx.stroke();
    }
    const tex = new THREE.CanvasTexture(c);
    tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
    tex.repeat.set(2.5, 2.5);
    tex.colorSpace = THREE.SRGBColorSpace;
    return tex;
  }

  // --- Scene, Renderer, Camera ---
  const scene = new THREE.Scene();
  scene.background = new THREE.Color(0x141312);

  const renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
  renderer.setSize(container.clientWidth, container.clientHeight);
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.12;
  container.prepend(renderer.domElement);

  const camera = new THREE.PerspectiveCamera(38, container.clientWidth / container.clientHeight, 0.1, 100);
  camera.position.set(10.5, 9.6, 10.2);

  const controls = new OrbitControls(camera, renderer.domElement);
  controls.enableDamping = true;
  controls.dampingFactor = 0.06;
  controls.minDistance = 5.5;
  controls.maxDistance = 21;
  controls.maxPolarAngle = Math.PI / 2.15;
  controls.minPolarAngle = 0.2;
  controls.target.set(0, 0.7, 0);

  // --- Lighting ---
  const hemi = new THREE.HemisphereLight(0xfff7ec, 0x2c2824, 0.85);
  scene.add(hemi);

  const sun = new THREE.DirectionalLight(0xfff1dc, 1.85);
  sun.position.set(8, 14, -7);
  sun.castShadow = true;
  sun.shadow.mapSize.set(2048, 2048);
  sun.shadow.camera.near = 2;
  sun.shadow.camera.far = 32;
  sun.shadow.camera.left = -8;
  sun.shadow.camera.right = 8;
  sun.shadow.camera.top = 8;
  sun.shadow.camera.bottom = -8;
  sun.shadow.bias = -0.0006;
  scene.add(sun);

  const fillLight = new THREE.DirectionalLight(0xdbeafe, 0.45);
  fillLight.position.set(-9, 7, 8);
  scene.add(fillLight);

  // Subtle architectural base grid under slab
  const grid = new THREE.GridHelper(22, 22, 0x35312c, 0x22201d);
  grid.position.y = -0.36;
  scene.add(grid);

  // --- Shared Materials (for instant layer switching!) ---
  const texParquet = makeHerringboneTexture();
  const texKitchenTile = makeTileTexture('#e3dcd1', '#c7bfb2', 6);
  const texBathTile = makeTileTexture('#d4cec4', '#b4ada2', 5);
  const texConcrete = makeConcreteTexture();

  const matWallFinished = new THREE.MeshStandardMaterial({ color: 0xeee8df, roughness: 0.86, metalness: 0.02 });
  const matWallRaw = new THREE.MeshStandardMaterial({ map: texConcrete, roughness: 0.95, metalness: 0.03 });
  const matWallXray = new THREE.MeshPhysicalMaterial({ color: 0x94a3b8, transparent: true, opacity: 0.2, roughness: 0.25, depthWrite: false });

  const matFloorParquet = new THREE.MeshStandardMaterial({ map: texParquet, roughness: 0.52, metalness: 0.04 });
  const matFloorKitchen = new THREE.MeshStandardMaterial({ map: texKitchenTile, roughness: 0.42, metalness: 0.05 });
  const matFloorBath = new THREE.MeshStandardMaterial({ map: texBathTile, roughness: 0.35, metalness: 0.06 });
  const matFloorRaw = new THREE.MeshStandardMaterial({ map: texConcrete, roughness: 0.96 });
  const matFloorXray = new THREE.MeshStandardMaterial({ color: 0x1d222b, roughness: 0.85 });

  const matOak = new THREE.MeshStandardMaterial({ color: 0x9f7a53, roughness: 0.6 });
  const matDarkWood = new THREE.MeshStandardMaterial({ color: 0x3c3229, roughness: 0.55 });
  const matLinen = new THREE.MeshStandardMaterial({ color: 0xeae5dc, roughness: 0.9 });
  const matAccentTerracotta = new THREE.MeshStandardMaterial({ color: 0xb85d3b, roughness: 0.72 });
  const matStone = new THREE.MeshStandardMaterial({ color: 0xd8d1c5, roughness: 0.4 });
  const matChrome = new THREE.MeshStandardMaterial({ color: 0xd4d8de, roughness: 0.2, metalness: 0.85 });
  const matBrass = new THREE.MeshStandardMaterial({ color: 0xc9a25e, roughness: 0.28, metalness: 0.82 });
  const matGlass = new THREE.MeshPhysicalMaterial({ color: 0xbae6fd, transparent: true, opacity: 0.32, roughness: 0.08, metalness: 0.1 });
  const matFrameDark = new THREE.MeshStandardMaterial({ color: 0x242220, roughness: 0.5, metalness: 0.2 });

  const root = new THREE.Group();
  scene.add(root);

  // --- Concrete Slab Base (10.0m x 6.8m) ---
  const W = 10.0, D = 6.8, H = 2.45, T = 0.18;
  const slab = new THREE.Mesh(
    new THREE.BoxGeometry(W + 0.36, 0.36, D + 0.36),
    new THREE.MeshStandardMaterial({ color: 0x2a2724, roughness: 0.9 })
  );
  slab.position.set(0, -0.18, 0);
  slab.receiveShadow = true;
  root.add(slab);

  // --- Room Floor Zones (clickable raycast targets) ---
  // Layout (X: -5..+5, Z: -3.4..+3.4):
  // Left (X: -5..0.4): Kitchen (back Z: -3.4..-0.2) + Living (front Z: -0.2..+3.4)
  // Right (X: 0.4..+5): Bedroom (back Z: -3.4..0.2) + Bathroom (front Z: 0.2..+3.4)
  const roomDefs = [
    { key: 'living', x: -2.3, z: 1.6, w: 5.4, d: 3.6, finishedMat: matFloorParquet, cam: [-6.8, 6.2, 7.6], target: [-2.1, 0.6, 1.4] },
    { key: 'kitchen', x: -2.3, z: -1.8, w: 5.4, d: 3.2, finishedMat: matFloorKitchen, cam: [-7.2, 6.4, -6.2], target: [-2.2, 0.7, -1.6] },
    { key: 'bedroom', x: 2.7, z: -1.6, w: 4.6, d: 3.6, finishedMat: matFloorParquet, cam: [7.6, 6.2, -5.8], target: [2.5, 0.6, -1.5] },
    { key: 'bath', x: 2.7, z: 1.8, w: 4.6, d: 3.2, finishedMat: matFloorBath, cam: [7.4, 6.4, 6.8], target: [2.6, 0.7, 1.6] },
  ];

  const floorMeshes = [];
  const highlightOutlines = {};

  roomDefs.forEach((r) => {
    const m = new THREE.Mesh(new THREE.BoxGeometry(r.w - 0.04, 0.06, r.d - 0.04), r.finishedMat);
    m.position.set(r.x, 0.03, r.z);
    m.receiveShadow = true;
    m.userData.roomKey = r.key;
    m.userData.finishedMat = r.finishedMat;
    root.add(m);
    floorMeshes.push(m);

    // Sleek glowing selection perimeter
    const edges = new THREE.EdgesGeometry(new THREE.BoxGeometry(r.w - 0.14, 0.09, r.d - 0.14));
    const line = new THREE.LineSegments(edges, new THREE.LineBasicMaterial({ color: 0xe0744a }));
    line.position.set(r.x, 0.06, r.z);
    line.visible = r.key === 'living';
    root.add(line);
    highlightOutlines[r.key] = line;
  });

  // --- Architectural Walls (100% identical across all 3 layers!) ---
  const wallMeshes = [];
  function addWall(x, z, w, d, h = H, y = 0) {
    const mesh = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), matWallFinished);
    mesh.position.set(x, y + h / 2, z);
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    root.add(mesh);
    wallMeshes.push(mesh);
    return mesh;
  }

  function addWindow(x, z, width, rotY = 0) {
    const grp = new THREE.Group();
    grp.position.set(x, 0, z);
    grp.rotation.y = rotY;
    // Lower sill wall
    addWall(x, z, rotY === 0 ? width : T, rotY === 0 ? T : width, 0.72, 0);
    // Upper lintel
    addWall(x, z, rotY === 0 ? width : T, rotY === 0 ? T : width, 0.35, H - 0.35);
    // Dark window frame & glass pane
    const frameH = H - 1.07;
    const glass = new THREE.Mesh(new THREE.BoxGeometry(width - 0.08, frameH - 0.08, 0.04), matGlass);
    glass.position.set(0, 0.72 + frameH / 2, 0);
    grp.add(glass);

    const mullion = new THREE.Mesh(new THREE.BoxGeometry(0.05, frameH, 0.09), matFrameDark);
    mullion.position.set(0, 0.72 + frameH / 2, 0);
    grp.add(mullion);

    const sill = new THREE.Mesh(new THREE.BoxGeometry(width + 0.04, 0.05, 0.24), matStone);
    sill.position.set(0, 0.72, 0.02);
    grp.add(sill);
    root.add(grp);
  }

  // Back wall (Z = -3.4) with 2 tall architectural windows (kitchen & bedroom)
  addWall(-4.35, -3.4, 1.3, T);
  addWindow(-2.5, -3.4, 2.4, 0);
  addWall(-0.1, -3.4, 2.4, T);
  addWindow(2.5, -3.4, 2.8, 0);
  addWall(4.45, -3.4, 1.1, T);

  // Left outer wall (X = -5.0) with living room panoramic window
  addWall(-5.0, -2.0, T, 2.8);
  addWindow(-5.0, 0.9, 2.6, Math.PI / 2);
  addWall(-5.0, 2.8, T, 1.2);

  // Low cutaway front/right plinth walls (so user sees cleanly inside!)
  addWall(-1.8, 3.4, 6.4, T, 0.42);
  addWall(3.6, 3.4, 2.8, T, 0.42);
  addWall(5.0, 0, T, 6.8, 0.42);

  // Center structural partition (X = 0.4) with doorway openings to bedroom & bath
  addWall(0.4, -2.3, 0.14, 2.2, H - 0.15);
  addWall(0.4, 0.15, 0.14, 1.1, H - 0.15);
  addWall(0.4, 2.6, 0.14, 1.6, H - 0.15);

  // Horizontal partition between bedroom & bathroom (Z = 0.2, X = 0.4..5.0)
  addWall(2.7, 0.2, 4.5, 0.14, H - 0.15);

  // Entrance door frame on front wall (X = 1.8, Z = 3.4)
  const entryDoor = new THREE.Mesh(new THREE.BoxGeometry(0.92, 0.46, 0.08), matDarkWood);
  entryDoor.position.set(1.8, 0.23, 3.4);
  root.add(entryDoor);

  // --- FINISHED FURNITURE GROUP ---
  const finishedGroup = new THREE.Group();
  root.add(finishedGroup);

  function addBox(parent, w, h, d, mat, x, y, z, shadow = true) {
    const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat);
    m.position.set(x, y, z);
    if (shadow) { m.castShadow = true; m.receiveShadow = true; }
    parent.add(m);
    return m;
  }

  // Living Room Furniture
  addBox(finishedGroup, 3.1, 0.03, 2.1, new THREE.MeshStandardMaterial({ color: 0xddd6cb, roughness: 0.96 }), -2.3, 0.075, 1.7, false); // Wool rug
  // L-shaped sectional sofa
  addBox(finishedGroup, 2.4, 0.34, 0.9, matLinen, -2.8, 0.24, 1.25);
  addBox(finishedGroup, 0.9, 0.34, 1.7, matLinen, -3.55, 0.24, 1.95);
  addBox(finishedGroup, 2.4, 0.56, 0.2, matLinen, -2.8, 0.52, 0.9);
  addBox(finishedGroup, 0.2, 0.56, 1.7, matLinen, -3.9, 0.52, 1.95);
  // Terracotta throw pillows
  addBox(finishedGroup, 0.34, 0.28, 0.12, matAccentTerracotta, -3.55, 0.55, 1.08);
  addBox(finishedGroup, 0.34, 0.28, 0.12, matAccentTerracotta, -2.15, 0.55, 1.08);
  // Round travertine coffee table
  const coffeeTop = new THREE.Mesh(new THREE.CylinderGeometry(0.55, 0.55, 0.06, 28), matStone);
  coffeeTop.position.set(-2.15, 0.42, 2.05);
  coffeeTop.castShadow = true; coffeeTop.receiveShadow = true;
  finishedGroup.add(coffeeTop);
  const coffeeLeg = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.22, 0.36, 18), matStone);
  coffeeLeg.position.set(-2.15, 0.22, 2.05);
  coffeeLeg.castShadow = true;
  finishedGroup.add(coffeeLeg);
  // Media console + TV on center partition
  addBox(finishedGroup, 0.42, 0.42, 1.85, matOak, 0.05, 0.28, 1.75);
  addBox(finishedGroup, 0.05, 0.78, 1.35, new THREE.MeshStandardMaterial({ color: 0x111214, roughness: 0.2, metalness: 0.4 }), 0.24, 1.15, 1.75);
  // Floor lamp with warm glow
  const lampPole = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.02, 1.55, 10), matBrass);
  lampPole.position.set(-4.35, 0.84, 0.45);
  finishedGroup.add(lampPole);
  const lampShade = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.22, 0.24, 16), new THREE.MeshStandardMaterial({ color: 0xfff3dc, emissive: 0xffd28a, emissiveIntensity: 0.65 }));
  lampShade.position.set(-4.35, 1.62, 0.45);
  finishedGroup.add(lampShade);
  // Potted plant
  const pot = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.14, 0.34, 14), matStone);
  pot.position.set(-4.35, 0.23, 2.85);
  finishedGroup.add(pot);
  const foliage = new THREE.Mesh(new THREE.DodecahedronGeometry(0.32, 1), new THREE.MeshStandardMaterial({ color: 0x4b6b4e, roughness: 0.8 }));
  foliage.position.set(-4.35, 0.65, 2.85);
  foliage.castShadow = true;
  finishedGroup.add(foliage);

  // Kitchen Furniture
  addBox(finishedGroup, 3.8, 0.88, 0.65, matLinen, -2.9, 0.5, -2.95); // Base cabinets
  addBox(finishedGroup, 3.82, 0.06, 0.68, matStone, -2.9, 0.96, -2.95); // Stone countertop
  addBox(finishedGroup, 0.65, 2.15, 0.65, matLinen, -0.7, 1.14, -2.95); // Tall fridge/oven column
  addBox(finishedGroup, 0.56, 0.48, 0.04, matFrameDark, -0.7, 1.12, -2.62); // Built-in oven glass
  // Kitchen island + 2 stools
  addBox(finishedGroup, 1.85, 0.88, 0.82, matOak, -2.7, 0.5, -1.45);
  addBox(finishedGroup, 1.9, 0.06, 0.88, matStone, -2.7, 0.96, -1.45);
  [-3.15, -2.25].forEach((sx) => {
    const stoolTop = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.18, 0.06, 16), matAccentTerracotta);
    stoolTop.position.set(sx, 0.66, -0.72);
    finishedGroup.add(stoolTop);
    const stoolLeg = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.03, 0.6, 10), matFrameDark);
    stoolLeg.position.set(sx, 0.35, -0.72);
    finishedGroup.add(stoolLeg);
  });

  // Bedroom Furniture
  // Fluted wood accent wall panel
  for (let i = 0; i < 14; i++) {
    addBox(finishedGroup, 0.06, 2.15, 0.04, matOak, 1.45 + i * 0.14, 1.14, -3.28, false);
  }
  addBox(finishedGroup, 1.9, 0.38, 2.15, matLinen, 2.45, 0.25, -2.05); // King bed mattress
  addBox(finishedGroup, 2.0, 1.05, 0.14, new THREE.MeshStandardMaterial({ color: 0xc9beae, roughness: 0.9 }), 2.45, 0.62, -3.14); // Headboard
  addBox(finishedGroup, 1.86, 0.14, 1.45, new THREE.MeshStandardMaterial({ color: 0xf7f4ef, roughness: 0.92 }), 2.45, 0.48, -1.72); // Duvet
  addBox(finishedGroup, 0.72, 0.18, 0.42, matAccentTerracotta, 1.98, 0.52, -2.75); // Pillows
  addBox(finishedGroup, 0.72, 0.18, 0.42, matAccentTerracotta, 2.92, 0.52, -2.75);
  // Nightstands
  addBox(finishedGroup, 0.46, 0.42, 0.42, matOak, 1.15, 0.27, -2.92);
  addBox(finishedGroup, 0.46, 0.42, 0.42, matOak, 3.75, 0.27, -2.92);
  // Built-in wardrobe
  addBox(finishedGroup, 0.6, 2.25, 2.3, matLinen, 4.55, 1.18, -1.55);

  // Bathroom Furniture
  // Walk-in glass shower
  addBox(finishedGroup, 1.35, 0.08, 1.15, matStone, 4.15, 0.1, 0.95);
  addBox(finishedGroup, 0.04, 2.05, 1.15, matGlass, 3.48, 1.12, 0.95, false);
  const showerHead = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.14, 0.03, 16), matChrome);
  showerHead.position.set(4.35, 2.05, 0.65);
  finishedGroup.add(showerHead);
  // Floating oak vanity + backlit mirror
  addBox(finishedGroup, 1.25, 0.5, 0.52, matOak, 1.85, 0.65, 0.56);
  addBox(finishedGroup, 0.52, 0.14, 0.38, new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.15 }), 1.85, 0.97, 0.56);
  const mirror = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.42, 0.03, 28), new THREE.MeshStandardMaterial({ color: 0xe2e8f0, metalness: 0.9, roughness: 0.1, emissive: 0xfef3c7, emissiveIntensity: 0.22 }));
  mirror.rotation.x = Math.PI / 2;
  mirror.position.set(1.85, 1.58, 0.3);
  finishedGroup.add(mirror);
  // Wall-hung toilet
  addBox(finishedGroup, 0.42, 0.36, 0.56, new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.2 }), 4.45, 0.34, 2.55);

  // --- RAW CONSTRUCTION PROPS GROUP (only visible in 'raw' mode) ---
  const rawGroup = new THREE.Group();
  rawGroup.visible = false;
  root.add(rawGroup);
  // Neat stack of plaster/cement bags & drywall sheets in living room
  for (let i = 0; i < 3; i++) {
    addBox(rawGroup, 0.65, 0.14, 0.42, new THREE.MeshStandardMaterial({ color: 0xc2b29b, roughness: 0.95 }), -3.4, 0.13 + i * 0.14, 1.8);
  }
  addBox(rawGroup, 1.2, 0.08, 2.1, new THREE.MeshStandardMaterial({ color: 0x9ca3af, roughness: 0.9 }), 2.2, 0.1, -1.8);

  // --- ENGINEERING 3D PIPES & WIRING GROUP (only visible in 'engineering' mode) ---
  const engGroup = new THREE.Group();
  engGroup.visible = false;
  root.add(engGroup);

  const matPipeHot = new THREE.MeshStandardMaterial({ color: 0xef4444, emissive: 0xdc2626, emissiveIntensity: 0.55, roughness: 0.3 });
  const matPipeCold = new THREE.MeshStandardMaterial({ color: 0x38bdf8, emissive: 0x0284c7, emissiveIntensity: 0.55, roughness: 0.3 });
  const matWireElec = new THREE.MeshStandardMaterial({ color: 0xf59e0b, emissive: 0xd97706, emissiveIntensity: 0.55, roughness: 0.35 });

  function addPipe(points, mat, radius = 0.032) {
    const curve = new THREE.CatmullRomCurve3(points.map(([x, y, z]) => new THREE.Vector3(x, y, z)), false, 'catmullrom', 0.08);
    const tube = new THREE.Mesh(new THREE.TubeGeometry(curve, points.length * 10, radius, 8, false), mat);
    engGroup.add(tube);
    return curve;
  }

  // Bathroom Rehau Collector Cabinet
  addBox(engGroup, 0.45, 0.72, 0.18, matChrome, 3.1, 1.2, 0.32, false);
  // Hallway ABB Electrical Panel
  addBox(engGroup, 0.12, 0.62, 0.42, matFrameDark, 0.48, 1.55, 2.35, false);

  const pulseCurves = [];
  // Warm floor serpentine coil in Bathroom
  pulseCurves.push(addPipe([
    [3.1, 1.0, 0.4], [3.1, 0.12, 0.4], [1.1, 0.12, 0.7], [1.1, 0.12, 2.9],
    [1.7, 0.12, 2.9], [1.7, 0.12, 1.0], [2.3, 0.12, 1.0], [2.3, 0.12, 2.9],
    [2.9, 0.12, 2.9], [2.9, 0.12, 1.0],
  ], matPipeHot, 0.03));

  // Warm floor serpentine coil in Kitchen
  pulseCurves.push(addPipe([
    [3.1, 0.9, 0.4], [0.2, 0.12, 0.4], [-0.8, 0.12, -0.7], [-4.3, 0.12, -0.7],
    [-4.3, 0.12, -1.4], [-1.0, 0.12, -1.4], [-1.0, 0.12, -2.1], [-4.3, 0.12, -2.1],
  ], matPipeHot, 0.03));

  // Cold water lines from collector to shower, vanity, toilet, kitchen sink
  pulseCurves.push(addPipe([
    [3.2, 1.0, 0.4], [4.3, 1.0, 0.4], [4.3, 1.9, 0.6],
  ], matPipeCold, 0.028));
  pulseCurves.push(addPipe([
    [3.0, 0.9, 0.4], [1.85, 0.9, 0.4], [1.85, 0.6, 0.55],
  ], matPipeCold, 0.028));
  pulseCurves.push(addPipe([
    [3.0, 0.85, 0.4], [0.3, 0.85, 0.4], [0.3, 0.2, -2.85], [-2.9, 0.2, -2.85], [-2.9, 0.85, -2.85],
  ], matPipeCold, 0.028));

  // Electrical conduits from hallway ABB panel to all rooms
  pulseCurves.push(addPipe([
    [0.48, 1.75, 2.35], [0.48, 2.2, 2.35], [-2.5, 2.2, 1.6], [-4.35, 2.2, 0.45],
  ], matWireElec, 0.024));
  pulseCurves.push(addPipe([
    [0.48, 1.75, 2.35], [0.48, 2.2, -1.5], [2.45, 2.2, -1.5], [2.45, 2.2, -3.1],
  ], matWireElec, 0.024));
  pulseCurves.push(addPipe([
    [0.48, 1.75, 2.35], [0.48, 2.2, -2.8], [-2.9, 2.2, -2.8],
  ], matWireElec, 0.024));

  // Animated energy pulse spheres along pipes/circuits
  const pulses = pulseCurves.map((curve, idx) => {
    const sphere = new THREE.Mesh(
      new THREE.SphereGeometry(0.08, 12, 12),
      new THREE.MeshBasicMaterial({ color: 0xffffff })
    );
    engGroup.add(sphere);
    return { mesh: sphere, curve, t: (idx * 0.23) % 1 };
  });

  // --- Layer Switching API ---
  let currentLayer = 'finished';
  function setLayer(layer) {
    currentLayer = layer;
    wallMeshes.forEach((m) => {
      m.material = layer === 'raw' ? matWallRaw : layer === 'engineering' ? matWallXray : matWallFinished;
    });
    floorMeshes.forEach((m) => {
      m.material = layer === 'raw' ? matFloorRaw : layer === 'engineering' ? matFloorXray : m.userData.finishedMat;
    });
    finishedGroup.visible = layer === 'finished';
    rawGroup.visible = layer === 'raw';
    engGroup.visible = layer === 'engineering';
  }

  // --- Smooth Camera Fly-To & Room Selection ---
  let flyTargetPos = null;
  let flyLookAt = null;
  let autoRotate = true;

  function focusRoom(roomKey, fly = true) {
    Object.entries(highlightOutlines).forEach(([k, line]) => { line.visible = k === roomKey; });
    const def = roomDefs.find((r) => r.key === roomKey);
    if (def && fly) {
      autoRotate = false;
      flyTargetPos = new THREE.Vector3(...def.cam);
      flyLookAt = new THREE.Vector3(...def.target);
    }
  }

  function resetCamera() {
    autoRotate = true;
    flyTargetPos = new THREE.Vector3(10.5, 9.6, 10.2);
    flyLookAt = new THREE.Vector3(0, 0.7, 0);
  }

  function topViewCamera() {
    autoRotate = false;
    flyTargetPos = new THREE.Vector3(0, 14.5, 0.8);
    flyLookAt = new THREE.Vector3(0, 0, 0);
  }

  // Raycasting click on rooms
  const raycaster = new THREE.Raycaster();
  const pointer = new THREE.Vector2();
  let downX = 0, downY = 0;

  renderer.domElement.addEventListener('pointerdown', (e) => {
    downX = e.clientX; downY = e.clientY;
    autoRotate = false;
    flyTargetPos = null;
  });

  renderer.domElement.addEventListener('pointerup', (e) => {
    if (Math.hypot(e.clientX - downX, e.clientY - downY) > 6) return;
    const rect = renderer.domElement.getBoundingClientRect();
    pointer.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
    pointer.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;
    raycaster.setFromCamera(pointer, camera);
    const hits = raycaster.intersectObjects(floorMeshes);
    if (hits.length) {
      const key = hits[0].object.userData.roomKey;
      focusRoom(key, true);
      if (onRoomSelect) onRoomSelect(key);
    }
  });

  // Resize observer
  const ro = new ResizeObserver(() => {
    const w = container.clientWidth;
    const h = container.clientHeight;
    if (!w || !h) return;
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
    renderer.setSize(w, h);
  });
  ro.observe(container);

  // Render loop
  let rafId = 0;
  function tick() {
    rafId = requestAnimationFrame(tick);
    if (flyTargetPos && flyLookAt) {
      camera.position.lerp(flyTargetPos, 0.08);
      controls.target.lerp(flyLookAt, 0.08);
      if (camera.position.distanceTo(flyTargetPos) < 0.08) {
        flyTargetPos = null;
        flyLookAt = null;
      }
    } else if (autoRotate) {
      const angle = 0.0022;
      const x = camera.position.x, z = camera.position.z;
      camera.position.x = x * Math.cos(angle) - z * Math.sin(angle);
      camera.position.z = x * Math.sin(angle) + z * Math.cos(angle);
    }

    if (currentLayer === 'engineering') {
      pulses.forEach((p) => {
        p.t = (p.t + 0.0045) % 1;
        p.curve.getPointAt(p.t, p.mesh.position);
      });
    }

    controls.update();
    renderer.render(scene, camera);
  }
  tick();

  return {
    setLayer,
    focusRoom,
    resetCamera,
    topViewCamera,
    setAutoRotate(val) { autoRotate = Boolean(val); if (autoRotate) flyTargetPos = null; },
    isAutoRotate() { return autoRotate; },
    dispose() { cancelAnimationFrame(rafId); ro.disconnect(); renderer.dispose(); },
  };
}
