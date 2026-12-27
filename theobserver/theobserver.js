import * as THREE from "three";
import { Reflector } from "https://cdn.jsdelivr.net/npm/three@0.170.0/examples/jsm/objects/Reflector.js";
import { RoomEnvironment } from "https://cdn.jsdelivr.net/npm/three@0.170.0/examples/jsm/environments/RoomEnvironment.js";

const canvas = document.querySelector("#observer-canvas");
const audio = document.querySelector("#observer-song");
const startButton = document.querySelector("#start-audio");
const blackout = document.querySelector("#blackout");

const scene = new THREE.Scene();
scene.background = new THREE.Color(0x020306);
const camera = new THREE.PerspectiveCamera(37, 1, 0.1, 120);
const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: false, powerPreference: "high-performance" });
renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
renderer.outputColorSpace = THREE.SRGBColorSpace;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.28;

const pmrem = new THREE.PMREMGenerator(renderer);
scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.035).texture;
scene.environmentIntensity = 1.55;
pmrem.dispose();

scene.add(new THREE.AmbientLight(0x9ca8c5, 0.42));
const key = new THREE.DirectionalLight(0xf1f5ff, 1.7);
key.position.set(-3.5, 6, 5);
scene.add(key);
const rim = new THREE.DirectionalLight(0xffffff, 1.1);
rim.position.set(4, 3, -5);
scene.add(rim);
const prismGlow = new THREE.PointLight(0xb9d8ff, 2.2, 9, 2);
prismGlow.position.set(0, 1.3, 3.2);
scene.add(prismGlow);
const warmRefraction = new THREE.PointLight(0x9d6e45, 0.5, 8, 2);
warmRefraction.position.set(-3, 0.1, 2);
scene.add(warmRefraction);

// The same transparent triangular glass prism used in the PYRE cinematic.
const triangle = new THREE.Shape();
triangle.moveTo(-1.22, -0.78);
triangle.lineTo(1.22, -0.78);
triangle.lineTo(0.02, 1.28);
triangle.closePath();
const depth = 1.55;
const prismGeometry = new THREE.ExtrudeGeometry(triangle, {
  depth, bevelEnabled: true, bevelSegments: 4, steps: 1,
  bevelSize: 0.035, bevelThickness: 0.035, curveSegments: 10
});
prismGeometry.translate(0, 0.0933333333, -depth / 2);
prismGeometry.computeVertexNormals();
const glass = new THREE.MeshPhysicalMaterial({
  color: 0xe9f0ff, metalness: 0, roughness: 0.018, transmission: 0.985,
  thickness: 2.1, ior: 1.49, transparent: true, opacity: 0.96,
  clearcoat: 1, clearcoatRoughness: 0.006, side: THREE.DoubleSide,
  attenuationColor: new THREE.Color(0xf4e5e8), attenuationDistance: 3.6,
  envMapIntensity: 2.35, depthWrite: false
});
const prism = new THREE.Group();
prism.add(new THREE.Mesh(prismGeometry, glass));
prism.add(new THREE.LineSegments(new THREE.EdgesGeometry(prismGeometry, 14),
  new THREE.LineBasicMaterial({ color: 0xdceaff, transparent: true, opacity: 0.62 })));
prism.position.set(0, -0.493333, 0);
scene.add(prism);

// An understated Eye of Providence motif, set within the prism's front face.
const eyeGroup = new THREE.Group();
eyeGroup.position.set(0, 0.02, depth / 2 + 0.018);
const trianglePoints = [
  new THREE.Vector3(0, 0.77, 0),
  new THREE.Vector3(-0.67, -0.38, 0),
  new THREE.Vector3(0.67, -0.38, 0)
];
const triangleOutline = new THREE.BufferGeometry().setFromPoints([...trianglePoints, trianglePoints[0]]);
eyeGroup.add(new THREE.Line(triangleOutline, new THREE.LineBasicMaterial({ color: 0xe6e1d7, transparent: true, opacity: 0.82 })));

const eyeShape = new THREE.Shape();
eyeShape.moveTo(-0.43, 0);
eyeShape.quadraticCurveTo(-0.19, 0.28, 0, 0.28);
eyeShape.quadraticCurveTo(0.19, 0.28, 0.43, 0);
eyeShape.quadraticCurveTo(0.18, -0.28, 0, -0.28);
eyeShape.quadraticCurveTo(-0.2, -0.28, -0.43, 0);
const eyeMesh = new THREE.Mesh(new THREE.ShapeGeometry(eyeShape, 32),
  new THREE.MeshBasicMaterial({ color: 0xece9e2, side: THREE.DoubleSide }));
eyeMesh.position.z = 0.012;
eyeGroup.add(eyeMesh);

const iris = new THREE.Mesh(new THREE.CircleGeometry(0.145, 48),
  new THREE.MeshBasicMaterial({ color: 0x9a744e }));
iris.position.z = 0.022;
eyeGroup.add(iris);
const pupil = new THREE.Mesh(new THREE.CircleGeometry(0.067, 40),
  new THREE.MeshBasicMaterial({ color: 0x08090c }));
pupil.position.z = 0.03;
eyeGroup.add(pupil);
const glint = new THREE.Mesh(new THREE.CircleGeometry(0.022, 24),
  new THREE.MeshBasicMaterial({ color: 0xffffff }));
glint.position.set(-0.035, 0.045, 0.04);
eyeGroup.add(glint);
const lid = new THREE.Mesh(new THREE.PlaneGeometry(0.94, 0.58),
  new THREE.MeshBasicMaterial({ color: 0x11151c, transparent: true, opacity: 0, depthWrite: false }));
lid.position.z = 0.055;
eyeGroup.add(lid);
const upperLid = new THREE.Mesh(new THREE.PlaneGeometry(0.94, 0.02),
  new THREE.MeshBasicMaterial({ color: 0xece9e2 }));
upperLid.position.set(0, 0.29, 0.06);
eyeGroup.add(upperLid);
const lowerLid = new THREE.Mesh(new THREE.PlaneGeometry(0.94, 0.02),
  new THREE.MeshBasicMaterial({ color: 0xece9e2 }));
lowerLid.position.set(0, -0.29, 0.06);
eyeGroup.add(lowerLid);
scene.add(eyeGroup);

// Reflective water plane with soft, continuously travelling circular ripples.
const water = new Reflector(new THREE.PlaneGeometry(180, 180), {
  clipBias: 0.003,
  textureWidth: Math.min(2048, Math.max(1024, window.innerWidth * 1.25)),
  textureHeight: Math.min(2048, Math.max(1024, window.innerHeight * 1.25)),
  color: 0x303943
});
water.rotation.x = -Math.PI / 2;
water.position.y = -1.18;
scene.add(water);

const rippleMaterial = new THREE.MeshBasicMaterial({
  color: 0xb9c7d7, transparent: true, opacity: 0.18,
  side: THREE.DoubleSide, depthWrite: false
});
const ripples = [];
for (let i = 0; i < 5; i++) {
  const ring = new THREE.Mesh(new THREE.RingGeometry(0.12 + i * 0.16, 0.126 + i * 0.16, 96), rippleMaterial.clone());
  ring.rotation.x = -Math.PI / 2;
  ring.position.set(0, -1.165 + i * 0.0008, 0);
  ring.userData.phase = i / 5;
  ripples.push(ring);
  scene.add(ring);
}

const startCamera = new THREE.Vector3(0.15, 1.08, 9.6);
const lookTarget = new THREE.Vector3(0, -0.18, 0);
const pullbackDistance = 5.2;
let started = false;
let startTime = 0;
let lastFrame = 0;
let restarting = false;
let raf = 0;

function resize() {
  const w = window.innerWidth, h = window.innerHeight;
  camera.aspect = w / h;
  camera.updateProjectionMatrix();
  renderer.setSize(w, h, false);
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
}
window.addEventListener("resize", resize, { passive: true });
resize();

function ease(t) { return t * t * (3 - 2 * t); }
function animate(now) {
  if (!started) return;
  raf = requestAnimationFrame(animate);
  const elapsed = Math.max(0, (now - startTime) / 1000);

  // The only camera movement during playback is a slow, straight pullback.
  const pullback = Math.min(elapsed / Math.max(audio.duration || 1, 1), 1);
  camera.position.copy(startCamera);
  camera.position.z += pullbackDistance * pullback;
  camera.lookAt(lookTarget);

  // One gentle blink every five seconds; the prism and camera remain still otherwise.
  const blinkCycle = elapsed % 5;
  const blink = blinkCycle > 4.78 ? Math.sin(Math.PI * (blinkCycle - 4.78) / 0.22) : 0;
  eyeGroup.scale.y = Math.max(0.035, 1 - blink * 0.965);
  eyeMesh.material.opacity = 1;
  lid.material.opacity = blink * 0.96;

  ripples.forEach((ring) => {
    const phase = ((elapsed * 0.12 + ring.userData.phase) % 1);
    const scale = 0.75 + phase * 3.8;
    ring.scale.setScalar(scale);
    ring.material.opacity = (1 - phase) * 0.15;
  });

  renderer.render(scene, camera);
}

async function beginExperience() {
  if (started) return;
  started = true;
  startButton.classList.add("dismissed");
  startButton.disabled = true;
  try {
    audio.currentTime = 0;
    await audio.play();
  } catch (error) {
    started = false;
    startButton.classList.remove("dismissed");
    startButton.disabled = false;
    console.warn("The Observer soundtrack could not start.", error);
    return;
  }
  startTime = performance.now();
  raf = requestAnimationFrame(animate);
}
startButton.addEventListener("click", beginExperience);
window.addEventListener("keydown", (event) => {
  if (!started && (event.key === "Enter" || event.key === " ")) beginExperience();
});

audio.addEventListener("ended", async () => {
  if (restarting) return;
  restarting = true;
  cancelAnimationFrame(raf);
  blackout.style.transition = "opacity 180ms ease";
  blackout.style.opacity = "1";
  await new Promise((resolve) => window.setTimeout(resolve, 220));
  camera.position.copy(startCamera);
  camera.lookAt(lookTarget);
  eyeGroup.scale.y = 1;
  ripples.forEach((ring, i) => { ring.scale.setScalar(0.75); ring.material.opacity = 0.15; });
  audio.currentTime = 0;
  try { await audio.play(); } catch (error) { console.warn("The Observer soundtrack could not restart.", error); }
  startTime = performance.now();
  blackout.style.transition = "opacity 420ms ease";
  blackout.style.opacity = "0";
  raf = requestAnimationFrame(animate);
  restarting = false;
});

// Attempt autoplay first; if the browser blocks it, the ENTER control remains available.
beginExperience();
