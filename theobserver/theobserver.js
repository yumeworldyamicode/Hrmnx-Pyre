import * as THREE from "three";
import { Reflector } from "https://cdn.jsdelivr.net/npm/three@0.170.0/examples/jsm/objects/Reflector.js";
import { RoomEnvironment } from "https://cdn.jsdelivr.net/npm/three@0.170.0/examples/jsm/environments/RoomEnvironment.js";

const canvas = document.querySelector("#observer-canvas");
const audio = document.querySelector("#observer-song");
const blackout = document.querySelector("#blackout");
const playButton = document.querySelector("#play-button");
const observerWorld = document.querySelector("#observer-world");
const eyeReflection = document.querySelector("#observer-eye-reflection");
const eyeArtwork = document.querySelector("#observer-eye");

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

// The supplied eye artwork is rendered as a transparent page overlay to avoid WebGL cross-origin texture restrictions.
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
  eyeArtwork.style.transform = `translate(-50%, -50%) scale(${1 - pullback * 0.48})`;
  eyeReflection.style.transform = `scaleY(-1) scale(${1 - pullback * 0.48})`;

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
  observerWorld.classList.add("experience-started");
  playButton.disabled = true;
  startTime = performance.now();
  audio.currentTime = 0;
  // Launch visuals immediately; audio starts from the same user gesture.
  raf = requestAnimationFrame(animate);
  playButton.classList.add("is-playing");
  try { await audio.play(); }
  catch (error) { console.warn("The Observer soundtrack could not start.", error); }
}

audio.addEventListener("ended", async () => {
  if (restarting) return;
  restarting = true;
  cancelAnimationFrame(raf);
  blackout.style.transition = "opacity 180ms ease";
  blackout.style.opacity = "1";
  await new Promise((resolve) => window.setTimeout(resolve, 220));
  camera.position.copy(startCamera);
  camera.lookAt(lookTarget);
  eyeArtwork.style.transform = "translate(-50%, -50%) scale(1)";
  eyeReflection.style.transform = "scaleY(-1) scale(1)";
  ripples.forEach((ring, i) => { ring.scale.setScalar(0.75); ring.material.opacity = 0.15; });
  audio.currentTime = 0;
  try { await audio.play(); } catch (error) { console.warn("The Observer soundtrack could not restart.", error); }
  startTime = performance.now();
  blackout.style.transition = "opacity 420ms ease";
  blackout.style.opacity = "0";
  raf = requestAnimationFrame(animate);
  restarting = false;
});

// Deterministic frame hook used by the local vertical-video exporter.
window.__observerRenderAt = (seconds) => {
  started = true;
  const elapsed = Math.max(0, Number(seconds) || 0);
  camera.position.copy(startCamera);
  const pullback = Math.min(elapsed / 25, 1);
  camera.position.z += pullbackDistance * pullback;
  camera.lookAt(lookTarget);
  const scale = 1 - pullback * 0.48;
  eyeArtwork.style.transform = `translate(-50%, -50%) scale(${scale})`;
  eyeReflection.style.transform = `scaleY(-1) scale(${scale})`;
  ripples.forEach((ring) => {
    const phase = ((elapsed * 0.12 + ring.userData.phase) % 1);
    ring.scale.setScalar(0.75 + phase * 3.8);
    ring.material.opacity = (1 - phase) * 0.15;
  });
  renderer.render(scene, camera);
};

// Wait for the visitor to press the custom play control before starting audio and animation.
playButton.addEventListener("click", beginExperience);
