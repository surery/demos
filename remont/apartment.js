import * as THREE from './vendor/three.module.min.js';
import { makeMaterials } from './materials.js';
import { primitives, furnish } from './interior.js';

export const rooms = [
  { id: 'living', x: -2.3, z: 1.6, w: 5.4, d: 3.6, floor: 'wood', view: [-0.39, 0.87, 0.39] },
  { id: 'kitchen', x: -2.3, z: -1.8, w: 5.4, d: 3.2, floor: 'tile', view: [0.19, 0.74, 0.66] },
  { id: 'bedroom', x: 2.7, z: -1.6, w: 4.6, d: 3.6, floor: 'wood', view: [0.44, 0.88, 0.2] },
  { id: 'bath', x: 3.72, z: 1.8, w: 2.56, d: 3.2, floor: 'bath', view: [0.21, 0.71, 0.67] },
];

function engineering(group, m, box) {
  const b = (...args) => box(group, ...args);
  b(0.82, 0.78, 0.15, m.steel, 3.1, 1.2, 0.36);
  b(0.73, 0.7, 0.04, m.dark, 3.1, 1.2, 0.453);
  b(0.16, 0.76, 0.58, m.dark, 0.55, 1.5, 2.35);
  b(0.03, 0.66, 0.49, m.white, 0.645, 1.5, 2.35);
  const circuit = (color) => new THREE.MeshStandardMaterial({ color, emissive: color, emissiveIntensity: 0.59 });
  const hot = circuit(0xe63c26),
    cold = circuit(0x20a8ff),
    wire = circuit(0xffaa16);
  for (let i = 0; i < 5; i++) {
    b(0.047, 0.42, 0.071, m.brass, 2.83 + i * 0.133, 1.18, 0.498);
    for (let j = 0; j < 3; j++)
      b(0.07, 0.1, 0.047, j === 0 ? wire : m.dark, 0.69, 1.3 + j * 0.21, 2.16 + i * 0.095);
  }
  for (const [y, mat] of [
    [1.38, hot],
    [1.04, cold],
  ])
    b(0.65, 0.053, 0.054, mat, 3.1, y, 0.55);
  const pulses = [];
  const ball = new THREE.SphereGeometry(0.062, 12, 10);
  const core = new THREE.MeshBasicMaterial({ color: 0xffffff });
  function pipe(mat, ...points) {
    const curve = new THREE.CatmullRomCurve3(
      points.map((p) => new THREE.Vector3(...p)),
      false,
      'catmullrom',
      0.16,
    );
    group.add(new THREE.Mesh(new THREE.TubeGeometry(curve, points.length * 10, 0.026, 8), mat));
    const length = curve.getLength(),
      count = Math.ceil(length / 7);
    for (let i = 0; i < count; i++) {
      const mesh = new THREE.Mesh(ball, core);
      group.add(mesh);
      pulses.push({ curve, length, mesh, offset: i / count });
    }
  }
  const collector = [3.1, 1.04, 0.55],
    panel = [0.67, 1.81, 2.35];
  pipe(
    hot,
    [3.12, 1.38, 0.55],
    [3.12, 0.14, 0.56],
    [2.82, 0.14, 0.76],
    [2.82, 0.14, 3],
    [3.28, 0.14, 3],
    [3.28, 0.14, 0.94],
    [3.74, 0.14, 0.94],
    [3.74, 0.14, 3],
    [4.2, 0.14, 3],
    [4.2, 0.14, 0.78],
    [3.39, 0.14, 0.6],
    [3.39, 1.38, 0.55],
  );
  pipe(
    hot,
    [2.91, 1.38, 0.55],
    [2.91, 0.145, 0.45],
    [0.22, 0.145, 0.45],
    [0.03, 0.145, -0.6],
    [-4.34, 0.145, -0.6],
    [-4.34, 0.145, -1.09],
    [-0.65, 0.145, -1.09],
    [-0.65, 0.145, -1.59],
    [-4.34, 0.145, -1.59],
    [-4.34, 0.145, -2.16],
    [0.09, 0.145, -2.16],
    [0.41, 0.145, 0.25],
    [2.8, 0.145, 0.25],
    [2.8, 1.38, 0.55],
  );
  pipe(cold, collector, [4.32, 1.04, 0.46], [4.32, 2.11, 0.46], [4.32, 2.11, 0.92]);
  pipe(cold, collector, [3.13, 0.77, 0.55], [3.13, 0.77, 0.79]);
  pipe(cold, collector, [4.63, 0.93, 0.42], [4.63, 0.38, 0.42], [4.63, 0.38, 2.56]);
  pipe(
    cold,
    collector,
    [0.24, 0.81, 0.45],
    [0.24, 0.24, 0.45],
    [0.24, 0.24, -3],
    [-2.93, 0.24, -3],
    [-2.93, 0.94, -3],
  );
  pipe(wire, panel, [0.67, 2.21, 2.35], [-2.5, 2.21, 1.6], [-4.43, 2.21, 0.38], [-4.43, 0.31, 0.38]);
  pipe(wire, panel, [0.67, 2.2, -1.5], [2.48, 2.2, -1.5], [2.48, 2.2, -3.1]);
  pipe(wire, panel, [0.67, 2.25, 2.35], [0.67, 2.25, -2.8], [-0.74, 2.25, -2.8], [-0.74, 0.77, -2.8]);
  return (time) => {
    for (const p of pulses) p.curve.getPointAt(((time * 1.52) / p.length + p.offset) % 1, p.mesh.position);
  };
}

export function buildApartment(scene) {
  const { m, paint } = makeMaterials();
  const shapes = primitives(),
    { box } = shapes;
  const root = new THREE.Group(),
    finished = new THREE.Group(),
    raw = new THREE.Group();
  const engineeringLayer = new THREE.Group(),
    beams = new THREE.Group();
  scene.add(root);
  root.add(finished, raw, engineeringLayer, beams);
  box(root, 10.22, 0.29, 7.02, m.dark, 0, -0.17, 0, 0.066);
  box(root, 10.18, 0.035, 6.98, m.brass, 0, -0.025, 0);
  const floors = [...rooms, { id: 'living', x: 1.42, z: 1.8, w: 2.04, d: 3.2, floor: 'wood' }].map((r) => {
    const floor = box(root, r.w, 0.06, r.d, m[r.floor], r.x, 0.03, r.z);
    floor.userData = { id: r.id, finish: m[r.floor] };
    return floor;
  });

  // One shell shared by all layers. Openings are gaps between solid spans.
  const walls = [];
  const drawing = new THREE.Group();
  scene.add(drawing);
  const ink = new THREE.LineBasicMaterial({ color: 0x96dcff, depthTest: false, transparent: true, opacity: 0.95 });
  function stroke(points, material = ink) {
    const geo = new THREE.BufferGeometry().setFromPoints(points.map(([x, z]) => new THREE.Vector3(x, 2.55, z)));
    const line = new THREE.Line(geo, material);
    line.renderOrder = 5;
    drawing.add(line);
    return line;
  }
  // Door swing arcs and the edge of each wall are visible only on the measured plan.
  const dash = new THREE.LineDashedMaterial({
    color: 0xffdd9b,
    dashSize: 0.09,
    gapSize: 0.045,
    depthTest: false,
    transparent: true,
  });
  for (const [x, z, r, rotation] of [
    [1.4, 3.4, 0.8, -Math.PI / 2],
    [0.4, -1.2, 0.8, 0],
    [0.4, 0.7, 1.1, 0],
    [2.44, 1.16, 0.9, 0],
  ]) {
    const arc = Array.from({ length: 25 }, (_, i) => {
      const a = rotation + (i * Math.PI) / 48;
      return [x + r * Math.cos(a), z + r * Math.sin(a)];
    });
    stroke(arc, dash).computeLineDistances();
    stroke([[x, z], arc[0]]);
  }
  function wall(x, z, w, d, h = 2.45, y = 0) {
    walls.push(box(root, w, h, d, m.wall, x, y + h / 2, z));
    if (y === 0 && h !== 0.72) {
      const l = x - w / 2,
        r = x + w / 2,
        a = z - d / 2,
        b = z + d / 2;
      stroke([
        [l, a],
        [r, a],
        [r, b],
        [l, b],
        [l, a],
      ]);
    }
    if (y === 0) box(finished, w + 0.034, 0.093, d + 0.034, m.stone, x, 0.11, z);
  }
  function windowBay(x, z, width, side = false) {
    const point = (u, v) => (side ? [x + v, z - u] : [x + u, z + v]);
    for (const v of [-0.045, 0.045]) stroke([point(-width / 2, v), point(width / 2, v)]);
    stroke([point(0, -0.12), point(0, 0.12)]);
    const group = new THREE.Group();
    group.position.set(x, 0, z);
    group.rotation.y = side ? Math.PI / 2 : 0;
    root.add(group);
    for (const [y, h] of [
      [0, 0.72],
      [2.1, 0.35],
    ])
      wall(x, z, side ? 0.18 : width, side ? width : 0.18, h, y);
    box(group, width + 0.04, 0.05, 0.255, m.stone, 0, 0.725, 0.02);
    for (const sign of [-1, 1]) {
      const mid = (sign * width) / 4;
      box(group, width / 2 - 0.09, 1.24, 0.024, m.glass, mid, 1.41, 0);
      for (const s of [-1, 1]) {
        box(group, 0.052, 1.37, 0.102, m.dark, mid + s * (width / 4 - 0.028), 1.41, 0.005);
        box(group, width / 2 - 0.1, 0.059, 0.11, m.dark, mid, 1.41 + s * 0.647, 0.005);
      }
      box(group, 0.022, 0.14, 0.038, m.brass, sign * 0.057, 1.39, 0.085);
      const ray = new THREE.Mesh(new THREE.PlaneGeometry(width * 0.77, 3.4), m.ray);
      ray.position.set(mid + 0.18, 1.01, 1.24);
      ray.rotation.order = 'YXZ';
      ray.rotation.set(-0.94, 0.18, 0);
      const sunbeam = new THREE.Group();
      sunbeam.position.copy(group.position);
      sunbeam.rotation.copy(group.rotation);
      sunbeam.add(ray);
      beams.add(sunbeam);
    }
  }
  wall(-4.35, -3.4, 1.3, 0.18);
  windowBay(-2.5, -3.4, 2.4);
  wall(-0.1, -3.4, 2.4, 0.18);
  windowBay(2.5, -3.4, 2.8);
  wall(4.45, -3.4, 1.1, 0.18);
  wall(-5, -1.9, 0.18, 3);
  windowBay(-5, 0.9, 2.6, true);
  wall(-5, 2.8, 0.18, 1.2);
  wall(-1.8, 3.4, 6.4, 0.18, 0.42);
  wall(3.6, 3.4, 2.8, 0.18, 0.42);
  wall(5, 0, 0.18, 6.8, 0.42);
  for (const [z, d] of [
    [-2.3, 2.2],
    [0.15, 1.1],
    [2.6, 1.6],
  ])
    wall(0.4, z, 0.14, d, 2.3);
  wall(2.7, 0.2, 4.5, 0.14, 2.3);
  wall(2.44, 0.68, 0.12, 0.96, 2.3);
  wall(2.44, 2.73, 0.12, 1.34, 2.3);
  // Cutaway at the entrance matches the height of the front facade.
  box(root, 0.8, 0.44, 0.092, m.walnut, 1.8, 0.23, 3.4);
  for (const x of [1.42, 2.18]) box(root, 0.04, 0.48, 0.19, m.dark, x, 0.24, 3.4);
  box(root, 0.72, 0.021, 0.15, m.brass, 1.8, 0.46, 3.4);
  box(root, 0.14, 0.033, 0.055, m.brass, 2.04, 0.32, 3.47);
  for (let i = 0; i < 4; i++) {
    box(raw, 0.76, 0.153, 0.47, m.stone, -3.43, 0.14 + i * 0.154, 1.8, 0.076).rotation.y = i * 0.08;
    box(raw, 1.21, 0.047, 2.1, m.raw, 2.2 + i * 0.013, 0.085 + i * 0.05, -1.76);
  }
  const lamps = furnish(finished, m, shapes);
  const animate = engineering(engineeringLayer, m, box);
  const sky = new THREE.HemisphereLight(0xddedff, 0xdac6ba, 1.69);
  const sun = new THREE.DirectionalLight(0xffdfaf, 2.65);
  sun.position.set(-7, 12, -9);
  sun.castShadow = true;
  sun.shadow.mapSize.set(2048, 2048);
  Object.assign(sun.shadow.camera, { left: -7, right: 7, bottom: -7, top: 7, near: 1, far: 32 });
  sun.shadow.camera.updateProjectionMatrix();
  sun.shadow.normalBias = 0.018;
  sun.shadow.bias = -0.00032;
  const fill = new THREE.DirectionalLight(0xc3deff, 0.74);
  fill.position.set(6, 7, 9);
  const grid = new THREE.GridHelper(34, 34, 0x596275, 0x555862);
  grid.position.y = -0.33;
  grid.material.transparent = true;
  grid.material.opacity = 0.24;
  scene.add(sky, sun, fill, grid);
  function configure(layer, night, plan) {
    const isFinished = layer === 'finished',
      tech = layer === 'engineering';
    for (const wall of walls) wall.material = tech ? m.xray : isFinished ? m.wall : m.raw;
    for (const floor of floors) floor.material = tech ? m.blueprint : isFinished ? floor.userData.finish : m.raw;
    finished.visible = isFinished;
    raw.visible = layer === 'raw';
    engineeringLayer.visible = tech;
    beams.visible = !night && !tech && !plan;
    lamps.visible = night;
    m.glow.emissiveIntensity = night ? 3.6 : 0.12;
    sky.intensity = night ? 0.55 : 1.69;
    sky.color.set(night ? 0x829aff : 0xddedff);
    sun.color.set(night ? 0x829aff : 0xffdfaf);
    sun.intensity = night ? 0.46 : 2.65;
    fill.intensity = night ? 0.27 : 0.74;
    drawing.visible = plan;
    grid.visible = !plan;
  }
  return { configure, floors, paint, animate };
}
