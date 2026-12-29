import * as THREE from './vendor/three.module.min.js';

const palettes = {
  scandi: {
    wall: 0xfff3df,
    wood: 0xeabc87,
    tile: 0xf1dfc7,
    bath: 0xc3bbaa,
    oak: 0xad7546,
    linen: 0xe4d8c6,
    accent: 0xc25a35,
    stone: 0xede2ce,
  },
  graphite: {
    wall: 0x95999e,
    wood: 0x886e5e,
    tile: 0x777e84,
    bath: 0x65696b,
    oak: 0x484444,
    linen: 0x767778,
    accent: 0x397e80,
    stone: 0x46494b,
  },
  travertine: {
    wall: 0xfffdf1,
    wood: 0xffe6bf,
    tile: 0xfff3dc,
    bath: 0xf7debc,
    oak: 0xd5b18b,
    linen: 0xfff6e1,
    accent: 0x88936a,
    stone: 0xffefd7,
  },
};

function texture(size, paint) {
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = size;
  paint(canvas.getContext('2d'), size);
  const map = new THREE.CanvasTexture(canvas);
  map.wrapS = map.wrapT = THREE.RepeatWrapping;
  map.anisotropy = 4;
  return map;
}

// Linear, neutral grain doubles as a height field. Each finish keeps its own tint.
function surface(kind) {
  let seed = 68;
  const random = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  const grey = (n) => 'rgb(' + [n, n, n].join(',') + ')';
  return texture(512, (ctx, size) => {
    ctx.fillStyle = '#d7d7d7';
    ctx.fillRect(0, 0, size, size);
    if (kind === 'wood') {
      ctx.translate(256, 256);
      ctx.rotate(Math.PI / 4);
      ctx.scale(Math.SQRT2, Math.SQRT2);
      for (let i = -22; i <= 22; i++) {
        for (let j = -22; j <= 22; j++) {
          const offset = (i - j + 48) % 8;
          if (offset !== 0 && offset !== 7) continue;
          ctx.save();
          ctx.translate(i * 16, j * 16);
          if (offset) {
            ctx.translate(16, 0);
            ctx.rotate(Math.PI / 2);
          }
          ctx.fillStyle = grey(161 + Math.floor(random() * 86));
          ctx.fillRect(0, 0, 64, 16);
          ctx.strokeStyle = '#777';
          ctx.lineWidth = 0.65;
          ctx.strokeRect(0, 0, 64, 16);
          for (let s = 0; s < 11; s++) {
            ctx.fillStyle = random() < 0.5 ? '#ffffff38' : '#45281522';
            ctx.fillRect(random() * 19, random() * 15, 20 + random() * 24, 0.65);
          }
          ctx.restore();
        }
      }
    } else if (kind === 'tile') {
      for (let i = 0; i < 5; i++)
        for (let j = 0; j < 5; j++) {
          ctx.fillStyle = grey(196 + Math.floor(random() * 46));
          ctx.fillRect(i * 102.4, j * 102.4, 102.4, 102.4);
          ctx.strokeStyle = '#888';
          ctx.strokeRect(i * 102.4, j * 102.4, 102.4, 102.4);
        }
    } else if (kind === 'weave') {
      ctx.fillStyle = '#999';
      for (let i = 0; i < size; i += 4) {
        ctx.fillRect(i, 0, 1, size);
        ctx.fillRect(0, i, size, 1);
      }
    }
    const pixels = ctx.getImageData(0, 0, size, size);
    for (let i = 0; i < pixels.data.length; i += 4) {
      const x = (i / 4) % size,
        y = Math.floor(i / 4 / size);
      const vein = kind === 'tile' ? 8 * Math.sin(y * 0.6 + Math.sin(x * 0.08) + 2 * random()) : 0;
      const n = (random() - 0.5) * (kind === 'concrete' ? 74 : 29) + vein;
      for (let c = 0; c < 3; c++) pixels.data[i + c] += n;
    }
    ctx.putImageData(pixels, 0, 0);
  });
}

export function makeMaterials() {
  const wood = surface('wood'),
    tile = surface('tile');
  const plaster = surface('concrete'),
    fabric = surface('weave');
  const standard = (color, roughness = 0.68, metalness = 0) =>
    new THREE.MeshStandardMaterial({ color, roughness, metalness });
  function finish(map, bumpScale, roughness, color = 0xffffff) {
    return new THREE.MeshStandardMaterial({ color, map, bumpMap: map, bumpScale, roughnessMap: map, roughness });
  }
  const m = {
    wall: finish(plaster, 0.0014, 0.94),
    raw: finish(plaster, 0.009, 1, 0xaaa79f),
    wood: finish(wood, 0.005, 0.73),
    tile: finish(tile, 0.005, 0.6),
    bath: finish(tile, 0.006, 0.53),
    stone: finish(plaster, 0.002, 0.56),
    oak: standard(0xffffff),
    linen: finish(fabric, 0.003, 1),
    accent: finish(fabric, 0.002, 0.93),
    white: standard(0xfffaf0),
    walnut: standard(0x513527),
    dark: standard(0x252629, 0.44, 0.22),
    brass: standard(0xd69e52, 0.31, 0.48),
    steel: standard(0xb9c9d2, 0.22, 0.58),
    leaf: standard(0x466040),
    sage: standard(0x829265),
    rug: finish(fabric, 0.006, 0.98, 0xd2c4ae),
    screen: standard(0x121921, 0.17, 0.3),
    glass: new THREE.MeshStandardMaterial({
      color: 0x90d3e4,
      transparent: true,
      opacity: 0.25,
      depthWrite: false,
      roughness: 0.12,
    }),
    xray: new THREE.MeshBasicMaterial({ color: 0xa2c8e5, transparent: true, opacity: 0.16, depthWrite: false }),
    blueprint: standard(0x253342),
    glow: standard(0xfff2d5),
  };
  m.glow.emissive.set(0xffac50);
  function paint(style) {
    for (const [key, color] of Object.entries(palettes[style])) m[key].color.setHex(color);
  }
  paint('scandi');
  const radial = texture(128, (ctx) => {
    const g = ctx.createRadialGradient(64, 64, 0, 64, 64, 64);
    g.addColorStop(0, '#fff');
    g.addColorStop(0.52, '#ffffff94');
    g.addColorStop(1, '#ffffff00');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, 128, 128);
  });
  m.contact = new THREE.MeshBasicMaterial({
    color: 0x211710,
    map: radial,
    opacity: 0.61,
    transparent: true,
    depthWrite: false,
  });
  m.halo = new THREE.SpriteMaterial({
    color: 0xffa53d,
    map: radial,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
    opacity: 0.38,
  });
  const beam = texture(128, (ctx) => {
    const g = ctx.createLinearGradient(0, 0, 0, 128);
    g.addColorStop(0, '#ffffff00');
    g.addColorStop(0.25, '#ffffff8a');
    g.addColorStop(1, '#ffffff00');
    ctx.fillStyle = g;
    for (let i = 0; i < 128; i++) {
      ctx.globalAlpha = Math.sin((i / 128) * Math.PI) ** 2;
      ctx.fillRect(i, 0, 1, 128);
    }
  });
  m.ray = new THREE.MeshBasicMaterial({
    color: 0xffdd94,
    map: beam,
    transparent: true,
    opacity: 0.19,
    depthWrite: false,
    side: THREE.DoubleSide,
    blending: THREE.AdditiveBlending,
  });
  return { m, paint };
}
