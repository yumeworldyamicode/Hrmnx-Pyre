import * as THREE from "three";
import { Reflector } from "https://cdn.jsdelivr.net/npm/three@0.170.0/examples/jsm/objects/Reflector.js";
import { RoomEnvironment } from "https://cdn.jsdelivr.net/npm/three@0.170.0/examples/jsm/environments/RoomEnvironment.js";

const $ = (selector) => document.querySelector(selector);
const languageScreen = $("#language-screen");
const dialogueScreen = $("#dialogue-screen");
const cinematicScreen = $("#cinematic-screen");
const dialogueText = $("#dialogue-text");
const nextButton = $("#next-button");
const pageCounter = $("#page-counter");
const themeSong = $("#theme-song");
const progressFill = $("#scene-progress-fill");

const copy = {
  en: {
    eyebrow: "A NEW CASE HAS BEEN OPENED",
    title: "SELECT LANGUAGE",
    case: "CASE FILE 001",
    speaker: "DETECTIVE'S NOTES",
    next: "NEXT",
    finish: "CONTINUE",
    pages: [
      "At 02:17 this morning, the archive's motion sensors registered a visitor. The doors never opened. No one was found inside.",
      "The security footage shows a glass prism in the centre of the room. It had not been listed in the inventory the night before.",
      "There is no record of who placed it there. No fingerprints. No dust disturbed. No sign that the object was ever carried through the building.",
      "One detail appears in every frame: a pale apple-shaped reflection on the floor. The reflection has no visible source.",
      "The prism is still there. The apple is not. I have been asked to determine which one is the evidence — and which one is the warning."
    ],
    captionLeft: "CASE NO. 001",
    captionRight: "THE OBJECT WAS NEVER FOUND."
  },
  ko: {
    eyebrow: "새로운 사건이 접수되었습니다",
    title: "언어를 선택하세요",
    case: "사건 파일 001",
    speaker: "형사의 기록",
    next: "다음",
    finish: "계속",
    pages: [
      "오늘 새벽 2시 17분, 기록 보관소의 동작 감지기가 방문자를 감지했다. 문은 열린 적이 없다. 내부에서도 아무도 발견되지 않았다.",
      "보안 영상의 방 한가운데에는 유리 프리즘이 놓여 있었다. 전날 밤의 물품 목록에는 존재하지 않았던 물건이다.",
      "누가 그곳에 두었는지 기록은 없다. 지문도, 흐트러진 먼지도 없다. 누군가 건물 안으로 물건을 옮겼다는 흔적조차 없다.",
      "모든 영상에 단 하나의 공통점이 있다. 바닥에 희미한 사과 모양의 반사광이 보인다. 그러나 그 빛을 만들어 낸 물체는 어디에도 없다.",
      "프리즘은 아직 그곳에 있다. 사과는 없다. 나는 무엇이 증거이고 무엇이 경고인지 밝혀내라는 의뢰를 받았다."
    ],
    captionLeft: "사건 번호 001",
    captionRight: "물체는 발견되지 않았다."
  }
};

let language = "en";
let pageIndex = 0;
let typingTimer = 0;
let typingAudio = null;
let audioContext = null;
let ambientSource = null;
let ambientGain = null;
let ambientFilter = null;
let ambientStarted = false;
let sceneStarted = false;

function playTypingClick() {
  if (!typingAudio) return;
  const click = typingAudio.cloneNode();
  click.volume = 0.34;
  click.play().catch(() => {});
}

// Procedural room tone: a quiet, filtered noise bed, no voices or speech.
function startAmbientNoise() {
  if (ambientStarted) return;
  ambientStarted = true;
  const AudioContextClass = window.AudioContext || window.webkitAudioContext;
  if (!AudioContextClass) return;
  audioContext = new AudioContextClass();
  audioContext.resume().catch(() => {});
  const bufferSize = audioContext.sampleRate * 2;
  const buffer = audioContext.createBuffer(1, bufferSize, audioContext.sampleRate);
  const channel = buffer.getChannelData(0);
  let previous = 0;
  for (let i = 0; i < bufferSize; i++) {
    const white = Math.random() * 2 - 1;
    previous = (previous + 0.025 * white) / 1.025;
    channel[i] = previous * 3.5;
  }
  ambientSource = audioContext.createBufferSource();
  ambientSource.buffer = buffer;
  ambientSource.loop = true;
  ambientFilter = audioContext.createBiquadFilter();
  ambientFilter.type = "lowpass";
  ambientFilter.frequency.value = 850;
  ambientGain = audioContext.createGain();
  ambientGain.gain.value = 0.0001;
  ambientSource.connect(ambientFilter);
  ambientFilter.connect(ambientGain);
  ambientGain.connect(audioContext.destination);
  ambientSource.start();
  ambientGain.gain.setTargetAtTime(0.075, audioContext.currentTime, 0.8);
}

function fadeAmbientOut() {
  if (!audioContext || !ambientGain) return;
  ambientGain.gain.setTargetAtTime(0.0001, audioContext.currentTime, 0.65);
  window.setTimeout(() => {
    try { ambientSource?.stop(); } catch (_) {}
  }, 2600);
}

function typeCurrentPage() {
  const page = copy[language].pages[pageIndex];
  dialogueText.textContent = "";
  nextButton.disabled = true;
  nextButton.textContent = pageIndex === copy[language].pages.length - 1
    ? copy[language].finish
    : copy[language].next;
  pageCounter.textContent = String(pageIndex + 1).padStart(2, "0") + " / " + String(copy[language].pages.length).padStart(2, "0");
  let position = 0;
  const delay = language === "ko" ? 62 : 38;

  const tick = () => {
    if (position >= page.length) {
      nextButton.disabled = false;
      return;
    }
    const character = page[position++];
    dialogueText.textContent += character;
    if (!/\s/.test(character) && position % 2 === 0) playTypingClick();
    typingTimer = window.setTimeout(tick, delay);
  };
  tick();
}

function beginInvestigation(selectedLanguage) {
  language = selectedLanguage;
  const strings = copy[language];
  document.documentElement.lang = language;
  $("#language-eyebrow").textContent = strings.eyebrow;
  $("#language-title").textContent = strings.title;
  $("#case-label").textContent = strings.case;
  $("#speaker").textContent = strings.speaker;
  $("#next-button").textContent = strings.next;
  $("#scene-caption").children[0].textContent = strings.captionLeft;
  $("#scene-caption").children[1].textContent = strings.captionRight;
  languageScreen.hidden = true;
  dialogueScreen.hidden = false;
  typingAudio = new Audio("https://raw.githubusercontent.com/yumeworldyamicode/Hrmnx-p/main/assets/audio/typewriter-click.mp3");
  typingAudio.preload = "auto";
  startAmbientNoise();
  typeCurrentPage();
}

document.querySelectorAll("[data-language]").forEach((button) => {
  button.addEventListener("click", () => beginInvestigation(button.dataset.language));
});

nextButton.addEventListener("click", () => {
  if (nextButton.disabled) return;
  window.clearTimeout(typingTimer);
  if (pageIndex < copy[language].pages.length - 1) {
    pageIndex += 1;
    typeCurrentPage();
  } else {
    startCinematic();
  }
});

// --- Cinematic prism scene -------------------------------------------------
const canvas = $("#prism-scene");
const scene = new THREE.Scene();
scene.background = new THREE.Color(0x000000);
const camera = new THREE.PerspectiveCamera(36, 1, 0.1, 100);
camera.position.set(4.8, 8.2, 9.5);
camera.lookAt(0, -0.493, 0);

const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: false, powerPreference: "high-performance" });
renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
renderer.outputColorSpace = THREE.SRGBColorSpace;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.32;

const pmrem = new THREE.PMREMGenerator(renderer);
scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.035).texture;
scene.environmentIntensity = 1.65;
pmrem.dispose();

scene.add(new THREE.AmbientLight(0x9ca5c0, 0.34));
const softTop = new THREE.DirectionalLight(0xe8efff, 1.55);
softTop.position.set(-2.5, 6, 4);
scene.add(softTop);
const rimLight = new THREE.DirectionalLight(0xffffff, 0.8);
rimLight.position.set(3, 4, -4);
scene.add(rimLight);
const whiteLight = new THREE.PointLight(0xffffff, 2.4, 7, 2);
whiteLight.position.set(0.2, 2.2, 3.5);
scene.add(whiteLight);
const faintRed = new THREE.PointLight(0x8f0717, 0.42, 8, 2);
faintRed.position.set(-3.2, 0.15, 2.4);
scene.add(faintRed);

// Exact triangular glass form from the 1.hrmnx.site prism, with no lettering.
const prismShape = new THREE.Shape();
prismShape.moveTo(-1.22, -0.78);
prismShape.lineTo(1.22, -0.78);
prismShape.lineTo(0.02, 1.28);
prismShape.closePath();
const prismDepth = 1.55;
const prismGeometry = new THREE.ExtrudeGeometry(prismShape, {
  depth: prismDepth, bevelEnabled: true, bevelSegments: 4, steps: 1,
  bevelSize: 0.035, bevelThickness: 0.035, curveSegments: 10
});
prismGeometry.translate(0, 0.0933333333, -prismDepth / 2);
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
const edges = new THREE.EdgesGeometry(prismGeometry, 14);
prism.add(new THREE.LineSegments(edges, new THREE.LineBasicMaterial({
  color: 0xdceaff, transparent: true, opacity: 0.58
})));
const floorY = -1.18;
prism.position.set(0, floorY + 0.686667, 0);
scene.add(prism);

// Reflective black floor, as on the original prism page.
const floor = new Reflector(new THREE.PlaneGeometry(200, 200), {
  clipBias: 0.003,
  textureWidth: Math.min(2048, Math.max(1024, window.innerWidth * 1.2)),
  textureHeight: Math.min(2048, Math.max(1024, window.innerHeight * 1.2)),
  color: 0x29272b
});
floor.rotation.x = -Math.PI / 2;
floor.position.y = floorY;
scene.add(floor);

// A flat white apple-shaped reflection only. There is deliberately no apple mesh.
function makeAppleReflectionTexture() {
  const c = document.createElement("canvas");
  c.width = 512; c.height = 512;
  const ctx = c.getContext("2d");
  ctx.translate(256, 256);
  ctx.scale(1.0, 0.72);
  ctx.fillStyle = "rgba(255,255,255,0.92)";
  ctx.shadowColor = "rgba(255,255,255,0.5)";
  ctx.shadowBlur = 18;
  ctx.beginPath();
  ctx.moveTo(0, -112);
  ctx.bezierCurveTo(-20, -145, -68, -158, -100, -128);
  ctx.bezierCurveTo(-155, -78, -130, 18, -82, 91);
  ctx.bezierCurveTo(-48, 143, -15, 132, 0, 119);
  ctx.bezierCurveTo(17, 132, 50, 143, 82, 91);
  ctx.bezierCurveTo(130, 18, 155, -78, 100, -128);
  ctx.bezierCurveTo(66, -158, 22, -145, 0, -112);
  ctx.closePath();
  ctx.fill();
  ctx.shadowBlur = 0;
  ctx.strokeStyle = "rgba(255,255,255,0.9)";
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.moveTo(0, -118);
  ctx.quadraticCurveTo(-10, -153, 20, -176);
  ctx.stroke();
  ctx.fillStyle = "rgba(255,255,255,0.85)";
  ctx.beginPath();
  ctx.ellipse(39, -160, 25, 11, -0.45, 0, Math.PI * 2);
  ctx.fill();
  return new THREE.CanvasTexture(c);
}
const appleTexture = makeAppleReflectionTexture();
appleTexture.colorSpace = THREE.SRGBColorSpace;
const appleMaterial = new THREE.MeshBasicMaterial({
  map: appleTexture, transparent: true, opacity: 0.76,
  depthWrite: false, side: THREE.DoubleSide, toneMapped: false
});
const appleReflection = new THREE.Mesh(new THREE.PlaneGeometry(1.55, 1.75), appleMaterial);
appleReflection.rotation.x = -Math.PI / 2;
appleReflection.position.set(0, floorY + 0.018, 2.05);
appleReflection.renderOrder = 2;
scene.add(appleReflection);

// Subtle pale sheen around the unexplained reflection.
const reflectionHalo = new THREE.Mesh(
  new THREE.PlaneGeometry(3.1, 2.3),
  new THREE.MeshBasicMaterial({
    color: 0xffffff, transparent: true, opacity: 0.035,
    blending: THREE.AdditiveBlending, depthWrite: false
  })
);
reflectionHalo.rotation.x = -Math.PI / 2;
reflectionHalo.position.set(0, floorY + 0.012, 2.05);
scene.add(reflectionHalo);

// Distinct camera positions; the prism itself never rotates or moves.
// Each composition lasts three seconds and eases into the next angle.
const shots = [
  { position: new THREE.Vector3(4.8, 8.2, 9.5), target: new THREE.Vector3(0, -0.493, 0), fov: 36 },
  { position: new THREE.Vector3(-8.6, 5.1, 6.7), target: new THREE.Vector3(0, -0.42, 0), fov: 34 },
  { position: new THREE.Vector3(7.7, 3.0, -7.4), target: new THREE.Vector3(0, -0.52, 0), fov: 32 },
  { position: new THREE.Vector3(-4.2, 2.5, -10.8), target: new THREE.Vector3(0, -0.55, 0), fov: 30 },
  { position: new THREE.Vector3(0.3, 10.8, 7.8), target: new THREE.Vector3(0, -0.58, 0), fov: 39 },
  { position: new THREE.Vector3(0.0, 2.1, 12.5), target: new THREE.Vector3(0, -0.45, 0), fov: 29 }
];
const shotDuration = 3;
const cameraPosition = new THREE.Vector3();
const cameraTarget = new THREE.Vector3();
const lookMatrix = new THREE.Matrix4();

function smoothStep(t) { return t * t * (3 - 2 * t); }
function updateCamera(elapsed) {
  const shotNumber = Math.floor(elapsed / shotDuration);
  const localTime = (elapsed % shotDuration) / shotDuration;
  const from = shots[shotNumber % shots.length];
  const to = shots[(shotNumber + 1) % shots.length];
  const eased = smoothStep(localTime);
  cameraPosition.lerpVectors(from.position, to.position, eased);
  cameraTarget.lerpVectors(from.target, to.target, eased);
  camera.position.copy(cameraPosition);
  camera.fov = THREE.MathUtils.lerp(from.fov, to.fov, eased);
  camera.lookAt(cameraTarget);
  camera.updateProjectionMatrix();
}

function resize() {
  const width = window.innerWidth;
  const height = window.innerHeight;
  camera.aspect = width / height;
  renderer.setSize(width, height, false);
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
}
window.addEventListener("resize", resize, { passive: true });
resize();

const clock = new THREE.Clock();
let cinematicElapsed = 0;
let progressFrame = 0;
function renderCinematic() {
  if (!sceneStarted) return;
  progressFrame = requestAnimationFrame(renderCinematic);
  cinematicElapsed = clock.getElapsedTime();
  updateCamera(cinematicElapsed);
  renderer.render(scene, camera);
  progressFill.style.width = ((cinematicElapsed % 30) / 30 * 100).toFixed(2) + "%";
}

function startCinematic() {
  if (sceneStarted) return;
  sceneStarted = true;
  window.clearTimeout(typingTimer);
  dialogueScreen.hidden = true;
  cinematicScreen.hidden = false;
  fadeAmbientOut();
  themeSong.volume = 0.92;
  themeSong.currentTime = 0;
  themeSong.play().catch((error) => {
    console.warn("PYRE theme song is not available yet. Add assets/audio/pyre-theme.mp3.", error);
  });
  clock.start();
  renderCinematic();
}

window.addEventListener("pagehide", () => {
  cancelAnimationFrame(progressFrame);
  try { ambientSource?.stop(); } catch (_) {}
  themeSong.pause();
});
