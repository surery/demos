import * as THREE from './vendor/three.module.min.js';

// Dimensions and centres in metres. Reuse geometry for repeated parts.
export function primitives() {
  const cache = new Map();
  function mesh(parent, key, build, mat, x, y, z) {
    if (!cache.has(key)) cache.set(key, build());
    const obj = new THREE.Mesh(cache.get(key), mat);
    obj.position.set(x, y, z);
    obj.castShadow = obj.receiveShadow = !mat.transparent;
    parent.add(obj);
    return obj;
  }
  function box(parent, w, h, d, mat, x, y, z, radius = 0) {
    return mesh(
      parent,
      [w, h, d, radius].join(),
      () => {
        if (!radius) return new THREE.BoxGeometry(w, h, d);
        const r = Math.min(radius, w / 2, h / 2, d / 2);
        const geo = new THREE.BoxGeometry(w, h, d, 5, 5, 5);
        const { position, normal } = geo.attributes;
        const limit = new THREE.Vector3(w / 2 - r, h / 2 - r, d / 2 - r);
        const lower = limit.clone().negate(),
          v = new THREE.Vector3(),
          core = v.clone();
        for (let i = 0; i < position.count; i++) {
          v.fromBufferAttribute(position, i);
          core.copy(v).multiplyScalar(5).clamp(lower, limit);
          v.set(
            Math.sign(v.x) * Math.max(0, (Math.abs(v.x) * 10) / w - 1),
            Math.sign(v.y) * Math.max(0, (Math.abs(v.y) * 10) / h - 1),
            Math.sign(v.z) * Math.max(0, (Math.abs(v.z) * 10) / d - 1),
          ).normalize();
          normal.setXYZ(i, v.x, v.y, v.z);
          v.multiplyScalar(r).add(core);
          position.setXYZ(i, v.x, v.y, v.z);
        }
        return geo;
      },
      mat,
      x,
      y,
      z,
    );
  }
  const cylinder = (parent, r, h, mat, x, y, z, base = r) =>
    mesh(parent, 'c' + [r, h, base], () => new THREE.CylinderGeometry(r, base, h, 28), mat, x, y, z);
  function oval(parent, w, h, d, mat, x, y, z) {
    const obj = mesh(parent, 'sphere', () => new THREE.SphereGeometry(1, 20, 14), mat, x, y, z);
    obj.scale.set(w / 2, h / 2, d / 2);
    return obj;
  }
  return { box, cylinder, oval };
}

export function furnish(group, m, { box, cylinder, oval }) {
  const b = (...args) => box(group, ...args);
  const c = (...args) => cylinder(group, ...args);
  const o = (...args) => oval(group, ...args);
  const lights = new THREE.Group();
  group.add(lights);
  function lamp(x, y, z, intensity, distance, size = 0.82) {
    const light = new THREE.PointLight(0xffb665, intensity, distance, 2);
    light.position.set(x, y, z);
    const halo = new THREE.Sprite(m.halo);
    halo.scale.setScalar(size);
    halo.position.copy(light.position);
    lights.add(light, halo);
  }
  function shadow(x, z, w, d, y = 0.064) {
    const obj = new THREE.Mesh(new THREE.PlaneGeometry(w, d), m.contact);
    obj.rotation.x = -Math.PI / 2;
    obj.position.set(x, y, z);
    group.add(obj);
  }
  function plant(x, y, z, s) {
    c(0.19 * s, 0.33 * s, m.white, x, y + 0.165 * s, z, 0.13 * s);
    c(0.17 * s, 0.02 * s, m.walnut, x, y + 0.34 * s, z);
    for (let i = 0; i < 15; i++) {
      const a = i * 2.4,
        r = (0.12 + (i % 3) * 0.05) * s;
      const h = (0.36 + (i % 5) * 0.1) * s;
      const leaf = o(
        0.13 * s,
        h,
        0.055 * s,
        i % 2 ? m.leaf : m.sage,
        x + Math.sin(a) * r,
        y + 0.32 * s + h * 0.46,
        z + Math.cos(a) * r,
      );
      leaf.rotation.order = 'YXZ';
      leaf.rotation.set(0.28 + (i % 4) * 0.21, a, 0);
    }
  }
  function faucet(x, y, z) {
    c(0.023, 0.32, m.steel, x, y + 0.16, z);
    c(0.022, 0.22, m.steel, x, y + 0.31, z + 0.1).rotation.x = Math.PI / 2;
    c(0.025, 0.08, m.steel, x, y + 0.28, z + 0.2);
    b(0.085, 0.012, 0.025, m.steel, x + 0.04, y + 0.17, z);
  }
  function books(x, y, z) {
    [m.walnut, m.white, m.accent].forEach((mat, i) => {
      b(0.27, 0.036, 0.19, mat, x, y + 0.019 + i * 0.037, z).rotation.y = 0.3 - i * 0.19;
    });
  }

  // Living room, chaise longue, stitched cushions and folded throw.
  b(3.2, 0.024, 2.52, m.rug, -2.36, 0.073, 1.78, 0.01);
  for (const z of [0.62, 0.69, 2.87, 2.94]) b(3.13, 0.004, 0.015, m.oak, -2.36, 0.087, z);
  shadow(-3.41, 1.77, 2.8, 3.8, 0.091);
  b(1.05, 0.26, 2.85, m.linen, -3.53, 0.29, 1.76, 0.11);
  b(0.29, 0.83, 2.83, m.linen, -3.96, 0.56, 1.76, 0.12);
  for (const z of [0.42, 3.1]) b(1.13, 0.53, 0.2, m.linen, -3.5, 0.49, z, 0.085);
  for (let i = 0; i < 3; i++) {
    const z = 0.93 + i * 0.83;
    b(i === 2 ? 1.65 : 0.94, 0.24, 0.815, m.linen, i === 2 ? -2.99 : -3.35, 0.485, z, 0.096);
    b(0.28, 0.64, 0.805, m.linen, -3.76, 0.81, z, 0.125).rotation.z = 0.16;
  }
  b(0.83, 0.23, 0.81, m.linen, -2.59, 0.27, 2.59, 0.09);
  for (const [i, z] of [0.82, 1.25, 2.48].entries()) {
    b(0.245, 0.5, 0.5, i === 1 ? m.white : m.accent, -3.48, 0.8, z, 0.12).rotation.set(0.3 - i * 0.3, 0.1, -0.28);
  }
  b(0.92, 0.044, 0.54, m.accent, -2.58, 0.63, 2.59, 0.02);
  b(0.064, 0.46, 0.54, m.accent, -2.14, 0.42, 2.59, 0.03);
  for (let i = 0; i < 9; i++) b(0.035, 0.12, 0.018, m.accent, -2.14, 0.15, 2.36 + i * 0.057);
  shadow(-2, 1.47, 1.6, 1.4, 0.09);
  c(0.27, 0.32, m.walnut, -2, 0.25, 1.46, 0.36);
  c(0.54, 0.075, m.stone, -2, 0.43, 1.46);
  books(-2.16, 0.47, 1.6);
  o(0.21, 0.25, 0.21, m.accent, -1.82, 0.58, 1.35);
  c(0.044, 0.12, m.accent, -1.82, 0.725, 1.35);
  for (let i = 0; i < 4; i++)
    o(0.056, 0.34, 0.031, m.sage, -1.88 + i * 0.04, 0.875, 1.35).rotation.z = 0.46 - i * 0.28;

  b(0.38, 0.34, 1.43, m.oak, 0.1, 0.36, 2.55, 0.026);
  for (let i = 0; i < 16; i++) b(0.023, 0.28, 0.044, m.walnut, -0.097, 0.36, 1.9 + i * 0.086);
  b(0.068, 0.84, 1.43, m.dark, 0.267, 1.17, 2.55, 0.03);
  b(0.01, 0.785, 1.37, m.screen, 0.229, 1.17, 2.55);
  b(0.12, 0.068, 0.8, m.dark, 0.09, 0.57, 2.55, 0.027);
  plant(-0.47, 0.06, 2.87, 1.1);
  shadow(-0.47, 2.87, 0.95, 0.8);
  c(0.2, 0.04, m.dark, -4.43, 0.09, 0.38);
  c(0.018, 1.52, m.brass, -4.43, 0.87, 0.38);
  c(0.16, 0.36, m.glow, -4.43, 1.67, 0.38, 0.28);
  lamp(-4.42, 1.45, 0.42, 3.1, 4);

  // Kitchen run, integrated appliances and fluted island.
  shadow(-2.3, -2.94, 6.6, 1.57);
  b(5, 0.76, 0.58, m.walnut, -2.32, 0.49, -3);
  for (let i = 0; i < 8; i++) {
    const x = -4.51 + i * 0.625;
    b(0.615, 0.74, 0.056, i === 6 ? m.dark : m.oak, x, 0.5, -2.68, 0.012);
    b(0.33, 0.018, 0.036, m.brass, x, 0.8, -2.637);
    if (i === 6) b(0.5, 0.4, 0.018, m.screen, x, 0.46, -2.645);
  }
  b(5.04, 0.062, 0.7, m.stone, -2.32, 0.906, -2.97, 0.018);
  b(0.72, 0.02, 0.46, m.steel, -2.93, 0.941, -2.94, 0.009);
  b(0.63, 0.017, 0.37, m.dark, -2.93, 0.956, -2.94, 0.008);
  faucet(-2.93, 0.94, -3.18);
  b(0.73, 0.03, 0.48, m.screen, -0.75, 0.95, -2.96, 0.015);
  for (const x of [-0.94, -0.57])
    for (const z of [-3.08, -2.85]) {
      c(0.099, 0.005, m.steel, x, 0.968, z);
      c(0.092, 0.007, m.dark, x, 0.969, z);
    }
  for (const x of [-4.56, -4.02, -0.015]) {
    b(0.527, 0.76, 0.37, m.linen, x, 1.93, -3.11, 0.013);
    b(0.48, 0.025, 0.02, m.glow, x, 1.56, -2.94);
  }
  b(0.37, 0.57, 0.33, m.steel, -0.75, 2.045, -3.12);
  b(0.81, 0.1, 0.51, m.dark, -0.75, 1.73, -3.04, 0.026);
  plant(-4.3, 0.94, -2.91, 0.54);
  shadow(-2.35, -1.29, 3.58, 1.56);
  b(2.14, 0.84, 0.72, m.oak, -2.35, 0.49, -1.33, 0.034);
  for (let i = 0; i < 29; i++) b(0.032, 0.8, 0.034, m.walnut, -3.36 + i * 0.072, 0.5, -0.96);
  b(2.42, 0.09, 1, m.stone, -2.35, 0.96, -1.24, 0.04);
  c(0.21, 0.09, m.white, -2.42, 1.055, -1.3, 0.135);
  for (let i = 0; i < 5; i++)
    o(
      0.12,
      0.12,
      0.12,
      i % 2 ? m.accent : m.sage,
      -2.42 + Math.sin(i * 1.3) * 0.116,
      1.13,
      -1.3 + Math.cos(i * 1.3) * 0.116,
    );
  for (const x of [-3, -1.72]) {
    c(0.088, 0.57, m.dark, x, 0.37, -0.43, 0.16);
    c(0.225, 0.084, m.oak, x, 0.7, -0.43);
    c(0.013, 0.65, m.dark, x, 2.115, -1.29);
    c(0.075, 0.22, m.brass, x, 1.765, -1.29, 0.21);
    o(0.31, 0.14, 0.31, m.glow, x, 1.65, -1.29);
    lamp(x, 1.55, -1.29, 1.65, 3);
  }
  b(1.6, 0.04, 0.055, m.dark, -2.36, 2.445, -1.29);

  // Bedroom. Keep the entrance and window unobstructed.
  shadow(1.86, -2.22, 3.8, 2.95);
  b(2.76, 0.018, 2.2, m.rug, 1.99, 0.071, -2.21);
  b(2.18, 0.31, 1.76, m.oak, 1.79, 0.265, -2.23, 0.077);
  b(2.12, 0.24, 1.78, m.white, 1.82, 0.51, -2.23, 0.105);
  for (let i = 0; i < 9; i++) b(0.19, 1.19, 0.22, m.linen, 0.59, 0.69, -3.14 + i * 0.221, 0.08);
  b(1.59, 0.22, 1.86, m.linen, 2.14, 0.646, -2.23, 0.103);
  b(0.52, 0.095, 1.92, m.accent, 2.47, 0.793, -2.23, 0.047);
  b(1.25, 0.25, 0.085, m.linen, 2.2, 0.55, -1.32, 0.042);
  for (const z of [-2.67, -1.8]) {
    b(0.57, 0.225, 0.77, m.white, 1.045, 0.76, z, 0.11).rotation.z = -0.17;
    b(0.38, 0.2, 0.57, m.accent, 1.32, 0.81, z, 0.1).rotation.z = -0.28;
    c(0.05, 0.2, m.brass, 0.64, 1.58, z).rotation.z = Math.PI / 2;
    o(0.23, 0.23, 0.23, m.glow, 0.79, 1.58, z);
    lamp(0.96, 1.58, z, 1.48, 2.9);
  }
  b(0.51, 0.43, 0.48, m.oak, 1.94, 0.33, -0.71, 0.023);
  books(1.94, 0.55, -0.71);
  b(0.62, 2.19, 2.84, m.walnut, 4.56, 1.16, -1.62);
  for (let i = 0; i < 5; i++) {
    b(0.066, 2.14, 0.55, m.oak, 4.235, 1.16, -2.74 + i * 0.56, 0.012);
    b(0.038, 0.49, 0.019, m.brass, 4.18, 1.12, -2.53 + i * 0.56);
  }
  b(0.055, 0.81, 1.16, m.walnut, 0.51, 1.85, -2.24);
  b(0.02, 0.735, 1.09, m.white, 0.544, 1.85, -2.24);
  o(0.026, 0.45, 0.45, m.accent, 0.56, 1.87, -2.39);
  b(0.018, 0.21, 0.6, m.oak, 0.574, 1.72, -2.07);
  for (const x of [1.32, 3.83])
    for (let i = 0; i < 8; i++) {
      c(0.054, 2.18, i % 2 ? m.white : m.linen, x - 0.25 + i * 0.071, 1.2, -3.185 + (i % 2) * 0.05, 0.075);
    }
  plant(3.67, 0.06, -0.53, 1.17);

  // Spa: shower screen, mixer, rain head, vanity, heated towel rail.
  b(1.07, 0.05, 1.34, m.stone, 4.35, 0.089, 0.98);
  b(0.026, 2, 1.36, m.glass, 3.81, 1.1, 0.98);
  b(0.46, 2, 0.026, m.glass, 4.65, 1.1, 1.66);
  for (const x of [3.81, 4.42]) b(0.032, 2, 0.032, m.dark, x, 1.1, 1.66);
  b(0.03, 0.035, 1.38, m.dark, 3.81, 2.1, 0.98);
  b(0.5, 0.035, 0.035, m.dark, 4.65, 2.1, 1.66);
  b(0.38, 0.021, 0.065, m.dark, 4.31, 0.116, 0.52);
  c(0.02, 1.22, m.steel, 4.32, 1.53, 0.38);
  c(0.023, 0.54, m.steel, 4.32, 2.13, 0.65).rotation.x = Math.PI / 2;
  c(0.196, 0.055, m.dark, 4.32, 2.09, 0.92);
  b(0.32, 0.08, 0.105, m.steel, 4.32, 0.98, 0.4, 0.035);
  for (const x of [4.19, 4.45]) c(0.035, 0.085, m.dark, x, 0.98, 0.47).rotation.x = Math.PI / 2;
  shadow(3.11, 0.63, 1.62, 1.12);
  b(1.01, 0.45, 0.5, m.oak, 3.13, 0.55, 0.55, 0.025);
  b(1.07, 0.08, 0.56, m.stone, 3.13, 0.82, 0.56, 0.035);
  c(0.21, 0.12, m.white, 3.13, 0.92, 0.62, 0.155);
  faucet(3.13, 0.87, 0.38);
  c(0.456, 0.055, m.glow, 3.13, 1.64, 0.335).rotation.x = Math.PI / 2;
  c(0.408, 0.06, m.steel, 3.13, 1.64, 0.354).rotation.x = Math.PI / 2;
  lamp(3.13, 1.64, 0.63, 2.18, 3.3, 1.32);
  for (const z of [2.28, 2.83]) c(0.018, 1.17, m.dark, 2.58, 1.24, z);
  for (let i = 0; i < 8; i++) c(0.016, 0.58, m.dark, 2.58, 0.74 + i * 0.145, 2.555).rotation.x = Math.PI / 2;
  b(0.083, 0.61, 0.32, m.linen, 2.65, 1.3, 2.52, 0.04);
  b(0.19, 0.86, 0.61, m.stone, 4.8, 0.51, 2.57, 0.055);
  o(0.72, 0.36, 0.48, m.white, 4.43, 0.355, 2.57);
  b(0.65, 0.074, 0.46, m.white, 4.41, 0.532, 2.57, 0.037);
  b(0.11, 0.015, 0.19, m.steel, 4.78, 0.95, 2.57);
  b(0.97, 0.021, 1.24, m.rug, 3.56, 0.075, 2.23, 0.01);
  b(1.13, 0.024, 0.68, m.rug, 1.57, 0.076, 2.86);
  b(0.31, 0.45, 1.1, m.oak, 0.65, 0.3, 2.55, 0.033);

  for (const [x, z, len, side] of [
    [2.48, -3.19, 3.21, false],
    [-4.8, 0.9, 2.89, true],
  ]) {
    b(side ? 0.16 : len, 0.12, side ? len : 0.16, m.wall, x, 2.35, z);
    b(side ? 0.06 : len, 0.027, side ? len : 0.06, m.glow, x, 2.28, z);
    lamp(x + (side ? 0.15 : 0), 2.13, z + (side ? 0 : 0.14), 2.8, 3.9);
  }
  // Batch repeated slats, curtains and leaves without duplicating buffers.
  const batches = new Map();
  for (const part of group.children) {
    if (!part.isMesh || part.material.transparent) continue;
    const key = part.material.id + '-' + part.geometry.id;
    if (!batches.has(key)) batches.set(key, []);
    batches.get(key).push(part);
  }
  for (const parts of batches.values()) {
    if (parts.length < 3) continue;
    const batch = new THREE.InstancedMesh(parts[0].geometry, parts[0].material, parts.length);
    batch.castShadow = batch.receiveShadow = true;
    parts.forEach((part, i) => {
      part.updateMatrix();
      batch.setMatrixAt(i, part.matrix);
      group.remove(part);
    });
    batch.computeBoundingSphere();
    group.add(batch);
  }
  return lights;
}
