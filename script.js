import * as THREE from 'https://cdn.jsdelivr.net/npm/three@0.170.0/build/three.module.js';

const canvas = document.getElementById('gl');
const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: false });
renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
renderer.setSize(window.innerWidth, window.innerHeight);
renderer.outputColorSpace = THREE.SRGBColorSpace;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.15;

const scene = new THREE.Scene();
scene.background = new THREE.Color(0x030205);
scene.fog = new THREE.FogExp2(0x030205, 0.055);

const camera = new THREE.PerspectiveCamera(38, window.innerWidth / window.innerHeight, 0.1, 100);
camera.position.set(0, 0.05, 5.8);

scene.add(new THREE.HemisphereLight(0xffedf4, 0x180d17, 1.35));
const key = new THREE.DirectionalLight(0xfff1f6, 3.1);
key.position.set(-3.5, 5.5, 6);
scene.add(key);
const rim = new THREE.DirectionalLight(0xff96be, 1.7);
rim.position.set(4, 1.5, -3);
scene.add(rim);
const fill = new THREE.PointLight(0xffb0c8, 12, 8);
fill.position.set(-2.5, -1.5, 3);
scene.add(fill);

const bouquet = new THREE.Group();
scene.add(bouquet);

const palette = {
  pink: 0xff9db9,
  blush: 0xffc2d1,
  cream: 0xffe5e8,
  coral: 0xff7d98,
  rose: 0xc94c70,
  burgundy: 0x7c2946,
  green: 0x315d39,
  deepGreen: 0x1d4028,
  wrap: 0xe2aabd,
  ribbon: 0xa95778,
};

const rand = seededRandom(20261128);
function seededRandom(seed) {
  let value = seed >>> 0;
  return () => {
    value = (Math.imul(value, 1664525) + 1013904223) >>> 0;
    return value / 4294967296;
  };
}

function gridGeometry(uSegments, vSegments, positionAt, colorAt = null) {
  const positions = [];
  const indices = [];
  const colors = [];
  const baseColor = new THREE.Color();

  for (let iu = 0; iu <= uSegments; iu++) {
    const u = iu / uSegments;
    for (let iv = 0; iv <= vSegments; iv++) {
      const v = iv / vSegments * 2 - 1;
      const p = positionAt(u, v);
      positions.push(p.x, p.y, p.z);
      if (colorAt) {
        baseColor.setHex(colorAt(u, v));
        colors.push(baseColor.r, baseColor.g, baseColor.b);
      }
    }
  }

  for (let iu = 0; iu < uSegments; iu++) {
    for (let iv = 0; iv < vSegments; iv++) {
      const a = iu * (vSegments + 1) + iv;
      const b = (iu + 1) * (vSegments + 1) + iv;
      const c = (iu + 1) * (vSegments + 1) + iv + 1;
      const d = iu * (vSegments + 1) + iv + 1;
      indices.push(a, b, d, b, c, d);
    }
  }

  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  if (colors.length) geometry.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
  geometry.setIndex(indices);
  geometry.computeVertexNormals();
  return geometry;
}

function makePetal(length, width, color, innerColor, ruffle = 0.04) {
  const geometry = gridGeometry(28, 12, (u, v) => {
    const belly = Math.sin(Math.PI * Math.pow(u, 0.72));
    const taper = 1 - 0.92 * THREE.MathUtils.smoothstep(u, 0.60, 1);
    const w = width * Math.max(0.06, belly * 0.88 * taper);
    const cup = 0.11 * v * v * (1 - u * 0.72);
    const curl = ruffle * Math.sin(u * 9 + v * 2.4) * Math.pow(Math.abs(v), 1.5);
    const recurved = 0.13 * Math.pow(u, 1.45);
    return new THREE.Vector3(
      w * v,
      length * u - 0.035 * u * u,
      0.03 * u + cup + curl + recurved
    );
  }, (u, v) => {
    const edge = THREE.MathUtils.smoothstep(Math.abs(v), 0.72, 1);
    const throat = THREE.MathUtils.smoothstep(u, 0, 0.22);
    if (edge > 0.45) return innerColor;
    if (throat < 0.55) return 0xffffff;
    return color;
  });

  const material = new THREE.MeshPhysicalMaterial({
    vertexColors: true,
    roughness: 0.48,
    metalness: 0,
    clearcoat: 0.28,
    clearcoatRoughness: 0.7,
    side: THREE.DoubleSide,
  });
  return new THREE.Mesh(geometry, material);
}

function addLily(position, scale, yaw, color, innerColor, seedScale = 1) {
  const flower = new THREE.Group();
  flower.position.copy(position);
  flower.quaternion.setFromUnitVectors(new THREE.Vector3(0, 0, 1), position.clone().normalize());
  flower.rotateZ(yaw);
  flower.scale.setScalar(scale);

  const outerCount = 6;
  for (let i = 0; i < outerCount; i++) {
    const petal = makePetal(0.82, 0.34, color, innerColor, 0.025 * seedScale);
    petal.rotation.y = i * Math.PI * 2 / outerCount;
    petal.rotation.z = (i % 2 ? -0.05 : 0.05);
    petal.scale.y = 0.96 + 0.08 * Math.sin(i * 1.7);
    flower.add(petal);
  }

  for (let i = 0; i < 6; i++) {
    const filamentCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(0, 0.08, 0.02),
      new THREE.Vector3(Math.cos(i * TAU / 6) * 0.18, 0.32, Math.sin(i * TAU / 6) * 0.18),
      new THREE.Vector3(Math.cos(i * TAU / 6) * 0.30, 0.48, Math.sin(i * TAU / 6) * 0.30),
    ]);
    const filament = new THREE.Mesh(
      new THREE.TubeGeometry(filamentCurve, 8, 0.012, 6, false),
      new THREE.MeshStandardMaterial({ color: 0x8aa94b, roughness: 0.45 })
    );
    flower.add(filament);

    const anther = new THREE.Mesh(
      new THREE.CapsuleGeometry(0.018, 0.075, 4, 8),
      new THREE.MeshStandardMaterial({ color: 0xb95120, roughness: 0.55 })
    );
    anther.position.set(Math.cos(i * TAU / 6) * 0.30, 0.49, Math.sin(i * TAU / 6) * 0.30);
    anther.rotation.z = i * TAU / 6;
    flower.add(anther);
  }

  const pistil = new THREE.Mesh(
    new THREE.CapsuleGeometry(0.018, 0.55, 6, 10),
    new THREE.MeshStandardMaterial({ color: 0x668d3d, roughness: 0.4 })
  );
  pistil.position.y = 0.28;
  flower.add(pistil);

  bouquet.add(flower);
}

function addLeaf(position, direction, length, width, color = palette.green) {
  const leafGeometry = gridGeometry(18, 8, (u, v) => {
    const w = width * Math.sin(Math.PI * u) * (1 - u * 0.18);
    const y = length * u;
    const curl = 0.075 * v * v * Math.sin(u * Math.PI) - 0.035 * u * u;
    return new THREE.Vector3(w * v, y + curl, 0.018 * Math.sin(u * Math.PI) * (1 - Math.abs(v)));
  });
  const leaf = new THREE.Mesh(leafGeometry, new THREE.MeshPhysicalMaterial({
    color,
    roughness: 0.58,
    clearcoat: 0.12,
    side: THREE.DoubleSide,
  }));
  leaf.position.copy(position);
  leaf.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), direction.clone().normalize());
  bouquet.add(leaf);
}

function addStem(start, end, radius = 0.018) {
  const curve = new THREE.CatmullRomCurve3([
    start,
    start.clone().lerp(end, 0.5).add(new THREE.Vector3(0.04, 0.08, 0.02)),
    end,
  ]);
  const stem = new THREE.Mesh(
    new THREE.TubeGeometry(curve, 16, radius, 8, false),
    new THREE.MeshStandardMaterial({ color: palette.deepGreen, roughness: 0.62 })
  );
  bouquet.add(stem);
}

function addWrap() {
  const skirtGeometry = gridGeometry(28, 80, (u, v) => {
    const angle = (v + 1) * Math.PI;
    const radius = 0.14 + 0.66 * Math.pow(u, 0.82);
    const pleat = 1 + 0.055 * Math.pow(u, 0.7) * (Math.sin(9 * angle) + 0.45 * Math.sin(17 * angle));
    return new THREE.Vector3(
      radius * pleat * Math.cos(angle),
      -0.50 - 0.55 * u,
      radius * pleat * Math.sin(angle)
    );
  }, (u, v) => {
    const light = THREE.MathUtils.smoothstep(u, 0, 1);
    return light > 0.78 ? 0xf7e2e8 : (light > 0.35 ? 0xd89cad : 0xa96c82);
  });
  const skirt = new THREE.Mesh(skirtGeometry, new THREE.MeshPhysicalMaterial({
    vertexColors: true,
    roughness: 0.42,
    clearcoat: 0.25,
    side: THREE.DoubleSide,
  }));
  bouquet.add(skirt);

  for (let layer = 0; layer < 3; layer++) {
    const topY = [-0.03, 0.01, -0.12][layer];
    const topR = [1.06, 0.93, 0.74][layer];
    const collarGeometry = gridGeometry(24, 64, (u, v) => {
      const angle = v * Math.PI * 2;
      const baseR = 0.14 + (topR - 0.14) * Math.pow(u, 0.88);
      const wave = Math.sin((15 - layer * 4) * angle + layer) + 0.5 * Math.sin((30 - layer * 7) * angle);
      const radius = baseR * (1 + 0.07 * u * u * wave);
      return new THREE.Vector3(
        radius * Math.cos(angle),
        -0.49 + (topY + 0.49) * u + 0.07 * u * u * Math.sin(angle * 7),
        radius * Math.sin(angle)
      );
    });
    const collar = new THREE.Mesh(collarGeometry, new THREE.MeshPhysicalMaterial({
      color: layer === 2 ? 0xf2dbe1 : 0xe9bfcf,
      roughness: 0.38,
      clearcoat: 0.32,
      side: THREE.DoubleSide,
    }));
    bouquet.add(collar);
  }

  const band = new THREE.Mesh(
    new THREE.CylinderGeometry(0.16, 0.16, 0.046, 64, 1, true),
    new THREE.MeshPhysicalMaterial({ color: palette.ribbon, roughness: 0.24, metalness: 0.05, clearcoat: 0.65 })
  );
  band.position.y = -0.52;
  bouquet.add(band);

  const knot = new THREE.Mesh(
    new THREE.SphereGeometry(0.055, 24, 16),
    new THREE.MeshPhysicalMaterial({ color: palette.ribbon, roughness: 0.25, clearcoat: 0.55 })
  );
  knot.position.set(0, -0.52, 0.17);
  knot.scale.set(1.15, 0.75, 0.55);
  bouquet.add(knot);

  for (const side of [-1, 1]) {
    const loop = new THREE.Mesh(
      new THREE.TorusGeometry(0.12, 0.026, 12, 32, Math.PI * 1.25),
      new THREE.MeshPhysicalMaterial({ color: palette.ribbon, roughness: 0.28, clearcoat: 0.55, side: THREE.DoubleSide })
    );
    loop.position.set(side * 0.12, -0.54, 0.20);
    loop.rotation.set(0.15, side * 0.45, side * 0.55);
    bouquet.add(loop);

    const tailCurve = new THREE.CubicBezierCurve3(
      new THREE.Vector3(side * 0.08, -0.55, 0.16),
      new THREE.Vector3(side * 0.16, -0.72, 0.22),
      new THREE.Vector3(side * 0.12, -1.08, 0.38),
      new THREE.Vector3(side * (0.18 + rand() * 0.04), -1.24, 0.32)
    );
    const tail = new THREE.Mesh(
      new THREE.TubeGeometry(tailCurve, 24, 0.038, 8, false),
      new THREE.MeshPhysicalMaterial({ color: palette.ribbon, roughness: 0.28, clearcoat: 0.55 })
    );
    bouquet.add(tail);
  }
}

const TAU = Math.PI * 2;
const colors = [
  [palette.pink, 0xffc1d4], [palette.blush, 0xffe2e9], [palette.cream, 0xfff4f4],
  [palette.coral, 0xffbfca], [palette.rose, 0xffa5b9], [palette.burgundy, 0xff93ae]
];

const flowerPositions = [];
for (let i = 0; i < 34; i++) {
  const yTurn = (i / 34) * TAU * 2.4;
  const ring = i < 10 ? 0.25 : 0.58 + rand() * 0.35;
  const y = 0.18 + rand() * 0.95;
  const angle = yTurn + rand() * 0.25;
  const position = new THREE.Vector3(Math.cos(angle) * ring, y, Math.sin(angle) * ring);
  flowerPositions.push(position);
}

for (let i = 0; i < flowerPositions.length; i++) {
  const pair = colors[i % colors.length];
  const scale = 0.38 + rand() * 0.13;
  addLily(flowerPositions[i], scale, rand() * TAU, pair[0], pair[1], 0.7 + rand() * 0.6);

  const base = flowerPositions[i].clone().add(new THREE.Vector3(0, -0.18, 0));
  addStem(base, new THREE.Vector3((rand() - 0.5) * 0.12, -0.48, (rand() - 0.5) * 0.12), 0.014);
}

for (let i = 0; i < 12; i++) {
  const angle = i / 12 * TAU + rand() * 0.15;
  const position = new THREE.Vector3(Math.cos(angle) * 0.68, -0.12 + rand() * 0.28, Math.sin(angle) * 0.68);
  const direction = position.clone().normalize().multiplyScalar(0.2).add(new THREE.Vector3(0, 0.9, 0)).normalize();
  addLeaf(position, direction, 0.5 + rand() * 0.18, 0.075 + rand() * 0.025);
}

for (let i = 0; i < 44; i++) {
  const angle = rand() * TAU;
  const radius = 0.10 + rand() * 0.12;
  const start = new THREE.Vector3(Math.cos(angle) * radius, -0.45 - rand() * 0.05, Math.sin(angle) * radius);
  const end = new THREE.Vector3(Math.cos(angle) * (0.12 + rand() * 0.13), -1.50 - rand() * 0.18, Math.sin(angle) * (0.12 + rand() * 0.13));
  addStem(start, end, 0.012);
}

addWrap();

const ground = new THREE.Mesh(
  new THREE.CircleGeometry(2.4, 64),
  new THREE.MeshBasicMaterial({ color: 0x050208, side: THREE.DoubleSide })
);
ground.position.y = -1.72;
ground.rotation.x = -Math.PI / 2;
scene.add(ground);

const pointer = { down: false, x: 0, y: 0 };
let yaw = 0;
let pitch = 0.04;
let targetYaw = 0;
let targetPitch = 0.04;
let zoom = 1;
let targetZoom = 1;

canvas.addEventListener('pointerdown', event => {
  pointer.down = true;
  pointer.x = event.clientX;
  pointer.y = event.clientY;
  canvas.setPointerCapture(event.pointerId);
});
canvas.addEventListener('pointermove', event => {
  if (!pointer.down) return;
  targetYaw += (event.clientX - pointer.x) * 0.006;
  targetPitch = THREE.MathUtils.clamp(targetPitch + (event.clientY - pointer.y) * 0.004, -0.28, 0.42);
  pointer.x = event.clientX;
  pointer.y = event.clientY;
});
canvas.addEventListener('pointerup', () => { pointer.down = false; });
canvas.addEventListener('pointercancel', () => { pointer.down = false; });
canvas.addEventListener('wheel', event => {
  targetZoom = THREE.MathUtils.clamp(targetZoom * (1 + event.deltaY * 0.001), 0.72, 1.55);
  event.preventDefault();
}, { passive: false });

window.addEventListener('keydown', event => {
  if (event.key === 'r' || event.key === 'R') {
    targetYaw = 0;
    targetPitch = 0.04;
    targetZoom = 1;
  }
});

function resize() {
  renderer.setSize(window.innerWidth, window.innerHeight);
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
  camera.aspect = window.innerWidth / window.innerHeight;
  camera.updateProjectionMatrix();
}
window.addEventListener('resize', resize);

const clock = new THREE.Clock();
function animate() {
  const time = clock.getElapsedTime();
  yaw += (targetYaw - yaw) * 0.08;
  pitch += (targetPitch - pitch) * 0.08;
  zoom += (targetZoom - zoom) * 0.08;

  bouquet.rotation.y = yaw + Math.sin(time * 0.16) * 0.05;
  bouquet.rotation.x = pitch;
  bouquet.scale.setScalar(zoom);
  bouquet.position.y = Math.sin(time * 0.55) * 0.012;

  renderer.render(scene, camera);
  requestAnimationFrame(animate);
}
animate();
