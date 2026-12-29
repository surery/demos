import * as THREE from './vendor/three.module.min.js';
import { OrbitControls } from './vendor/OrbitControls.js';
import { buildApartment, rooms } from './apartment.js';

const vector = (...args) => new THREE.Vector3(...args);

// Preserve the anchor and extend the leader when projected labels are close.
export function labelPosition(x, y, width, height, placed, tech) {
  const compact = width < 470;
  const half = tech ? (compact ? 53 : 63) : compact ? 46 : 57;
  const gap = compact ? 44 : 52;
  if (x < 0 || x > width || y < 0 || y > height) return null;
  const left = THREE.MathUtils.clamp(x, half, width - half);
  for (const lift of [0, 12, 24, 36, 48, 60]) {
    const bottom = y - lift;
    if (bottom < gap) break;
    if (placed.every((p) => Math.abs(left - p.left) >= half * 2 || Math.abs(bottom - p.bottom) >= gap)) {
      return { left, bottom, lift, offset: x - left };
    }
  }
  return null;
}

export function initApartment3D({ container, info, onRoomSelect, onChange }) {
  const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, powerPreference: 'high-performance' });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 1.8));
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.autoUpdate = false;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.08;
  const canvas = renderer.domElement;
  container.prepend(canvas);
  const scene = new THREE.Scene();
  const apartment = buildApartment(scene);
  const camera = new THREE.PerspectiveCamera(36, 1, 0.08, 80);
  const planCamera = new THREE.OrthographicCamera(-6, 6, 5, -5, 0.1, 40);
  planCamera.position.set(0, 16, 0);
  planCamera.up.set(0, 0, -1);
  planCamera.lookAt(0, 0, 0);
  const controls = new OrbitControls(camera, canvas);
  controls.enablePan = false;
  controls.enableDamping = true;
  controls.dampingFactor = 0.09;
  controls.maxPolarAngle = Math.PI * 0.43;
  controls.minPolarAngle = 0.045;
  controls.minDistance = 3.2;
  controls.maxDistance = 42;
  controls.autoRotateSpeed = 0.52;
  const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const state = { layer: 'finished', night: false, pins: true, plan: false, auto: !reduced, room: null };
  const labels = [],
    dimensions = container.querySelector('.dimensions');
  let width,
    height,
    flight,
    active = true,
    frame,
    lastTime = 0,
    dirty = true;

  function pin(id, title, subtitle, point) {
    const node = document.createElement('button');
    node.className = 'room-pin';
    node.type = 'button';
    const name = document.createElement('strong'),
      detail = document.createElement('span');
    name.textContent = title;
    detail.textContent = subtitle;
    node.append(name, detail);
    node.addEventListener('click', () => onRoomSelect(id));
    node.setAttribute('aria-label', title + ' · ' + subtitle);
    container.append(node);
    labels.push({ node, point, id, tech: !info[id] });
  }
  for (const { id, x, z } of rooms) {
    const data = info[id];
    pin(id, data.short + ' · ' + data.area + ' м²', data.cost, vector(x, 0.82, z));
  }
  pin('collector', 'Коллектор Rehau', 'Вода и отопление', vector(3.1, 1.53, 0.5));
  pin('panel', 'Щиток ABB', 'Электрика', vector(0.63, 1.88, 2.35));
  const projected = vector();
  function project(view) {
    const placed = [];
    for (const { node, point, tech, id } of labels) {
      projected.copy(point).project(view);
      const x = ((projected.x + 1) * width) / 2,
        y = ((1 - projected.y) * height) / 2;
      const position =
        state.pins &&
        tech === (state.layer === 'engineering') &&
        Math.abs(projected.z) <= 1 &&
        labelPosition(x, y, width, height, placed, tech);
      node.hidden = !position;
      if (!position) continue;
      const { left, bottom, lift, offset } = position;
      node.classList.toggle('selected', state.room === id);
      node.style.transform = `translate3d(${left}px,${bottom}px,0) translate(-50%,-100%)`;
      node.style.setProperty('--leader', lift + 'px');
      node.style.setProperty('--offset', offset + 'px');
      placed.push(position);
    }
  }

  function update() {
    container.classList.toggle('evening', state.night);
    container.classList.toggle('plan', state.plan);
    dimensions.hidden = !state.plan;
    controls.enabled = !state.plan;
    canvas.style.touchAction = state.plan ? 'pan-y' : 'none';
    apartment.configure(state.layer, state.night, state.plan);
    renderer.shadowMap.needsUpdate = dirty = true;
    onChange(state);
  }
  function frameRoom(instant = false) {
    const r =
      state.room === 'panel'
        ? { x: 0.95, z: 2.2, w: 2.6, d: 2.3, view: [0.63, 0.69, 0.34] }
        : rooms.find((room) => room.id === state.room);
    const target = r ? vector(r.x, 0.76, r.z) : vector(0, 0.84, 0);
    const direction = r ? vector(...r.view) : vector(0.35, 0.8, 0.54);
    const span = r ? Math.max((r.w * 1.22) / camera.aspect, r.d + 1.94) : Math.max(13.45 / camera.aspect, 12.25);
    const distance = span / (2 * Math.tan(Math.PI / 10));
    const pos = direction.normalize().multiplyScalar(distance).add(target);
    controls.maxDistance = Math.max(42, distance + 1);
    if (instant || reduced) {
      camera.position.copy(pos);
      controls.target.copy(target);
      flight = null;
    } else {
      flight = {
        from: camera.position.clone(),
        look: controls.target.clone(),
        pos,
        target,
        start: performance.now(),
      };
    }
    dirty = true;
  }
  function focusRoom(id) {
    state.room = id === 'collector' ? 'bath' : id;
    state.auto = state.plan = false;
    frameRoom();
    update();
  }
  function resetCamera() {
    state.auto = state.plan = false;
    state.room = null;
    frameRoom();
    update();
  }
  function resize() {
    width = Math.max(1, container.clientWidth);
    height = Math.max(1, container.clientHeight);
    camera.aspect = width / height;
    camera.updateProjectionMatrix();
    const scale = Math.max(1, Math.min((width - 76) / 10, (height - 84) / 6.8));
    planCamera.left = -(planCamera.right = width / (2 * scale));
    planCamera.bottom = -(planCamera.top = height / (2 * scale));
    planCamera.updateProjectionMatrix();
    dimensions.style.width = 10 * scale + 'px';
    dimensions.style.height = 6.8 * scale + 'px';
    renderer.setSize(width, height, false);
    frameRoom(true);
  }

  const raycaster = new THREE.Raycaster(),
    pointer = new THREE.Vector2();
  let down;
  controls.addEventListener('start', () => {
    flight = null;
    state.auto = false;
    onChange(state);
  });
  controls.addEventListener('change', () => {
    dirty = true;
  });
  canvas.addEventListener('pointerdown', (e) => {
    down = e.isPrimary && e.button === 0 ? e : null;
  });
  canvas.addEventListener('pointerup', (e) => {
    if (!down || Math.hypot(e.clientX - down.clientX, e.clientY - down.clientY) > 5) return;
    const rect = canvas.getBoundingClientRect();
    pointer.set(((e.clientX - rect.left) * 2) / rect.width - 1, 1 - ((e.clientY - rect.top) * 2) / rect.height);
    raycaster.setFromCamera(pointer, state.plan ? planCamera : camera);
    const hit = raycaster.intersectObjects(apartment.floors, false)[0];
    if (hit) onRoomSelect(hit.object.userData.id);
  });
  function tick(now) {
    if (!active) return;
    frame = requestAnimationFrame(tick);
    const dt = Math.min(0.05, (now - lastTime) / 1000);
    lastTime = now;
    if (flight) {
      const t = THREE.MathUtils.clamp((now - flight.start) / 840, 0, 1);
      const k = t * t * (3 - 2 * t);
      camera.position.lerpVectors(flight.from, flight.pos, k);
      controls.target.lerpVectors(flight.look, flight.target, k);
      if (t === 1) flight = null;
      dirty = true;
    }
    controls.autoRotate = state.auto && !flight;
    if (!state.plan) controls.update(dt);
    if (state.layer === 'engineering') {
      apartment.animate(reduced ? 1 : now / 1000);
      if (!reduced) dirty = true;
    }
    if (!dirty) return;
    const view = state.plan ? planCamera : camera;
    renderer.render(scene, view);
    project(view);
    dirty = false;
  }
  resize();
  update();
  const ro = new ResizeObserver(resize);
  ro.observe(container);
  const io = new IntersectionObserver(([entry]) => {
    active = entry.isIntersecting;
    cancelAnimationFrame(frame);
    if (active) frame = requestAnimationFrame(tick);
  });
  io.observe(container);
  return {
    focusRoom,
    resetCamera,
    setLayer(layer) {
      state.layer = layer;
      if (state.room === 'panel' && layer !== 'engineering') resetCamera();
      else update();
    },
    setStyle(style) {
      apartment.paint(style);
      this.setLayer('finished');
    },
    setTime(night) {
      state.night = night;
      update();
    },
    togglePins() {
      state.pins = !state.pins;
      update();
    },
    togglePlan() {
      if (state.plan) return resetCamera();
      flight = null;
      state.plan = true;
      state.auto = false;
      state.room = null;
      update();
    },
    toggleAuto() {
      if (!state.auto && (state.plan || state.room)) resetCamera();
      state.auto = !state.auto;
      update();
    },
    dispose() {
      cancelAnimationFrame(frame);
      ro.disconnect();
      io.disconnect();
      controls.dispose();
      scene.traverse((obj) => {
        if (obj.isInstancedMesh) obj.dispose();
        obj.geometry?.dispose();
        obj.material?.dispose();
        obj.material?.map?.dispose();
      });
      renderer.dispose();
      canvas.remove();
      labels.forEach(({ node }) => node.remove());
    },
  };
}
