import * as THREE from "three";
import { Reflector } from "https://cdn.jsdelivr.net/npm/three@0.170.0/examples/jsm/objects/Reflector.js";
import { RoomEnvironment } from "https://cdn.jsdelivr.net/npm/three@0.170.0/examples/jsm/environments/RoomEnvironment.js";

const $ = (selector) => document.querySelector(selector);
const languageScreen = $("#language-screen");
const notesScreen = $("#notes-screen");
const cinematicScreen = $("#cinematic-screen");
const observerScreen = $("#observer-screen");
const logoScreen = $("#logo-screen");
const notesText = $("#notes-text");
const observerText = $("#observer-text");
const nextButton = $("#next-button");
const observerNext = $("#observer-next");
const themeSong = $("#theme-song");
const hrmnxLogo = $("#hrmnx-logo");
const shareButton = $("#share-button");
fetch("./assets/hrmnx-entertainment-logo.webp.b64")
  .then((response) => { if (!response.ok) throw new Error("Logo asset not found"); return response.text(); })
  .then((encoded) => { hrmnxLogo.src = `data:image/webp;base64,${encoded.trim()}`; })
  .catch((error) => console.warn("Hrmnx Entertainment logo could not load.", error));
hrmnxLogo.addEventListener("load", () => { hrmnxLogo.style.visibility = "visible"; });
const sceneFade = $("#scene-fade");

const copy = {
  en: {
    title: "SELECT LANGUAGE",
    next: "NEXT",
    pages: [
      "At 02:17 this morning, the archive's motion sensors registered a visitor. The doors never opened. No one was found inside.",
      "The security footage shows a glass prism in the centre of the room. It had not been listed in the inventory the night before.",
      "There is no record of who placed it there. No fingerprints. No dust disturbed. No sign that the object was ever carried through the building.",
      "One detail appears in every frame: a pale reflection on the floor. The reflection has no visible source.",
      "The prism is still there. I have been asked to determine what it is — and why it appeared."
    ],
    observer: "He knows you're here. He knows everything. He's the First Observer of what has came, and what is yet to come."
  },
  ko: {
    title: "언어를 선택하세요",
    next: "다음",
    pages: [
      "오늘 새벽 2시 17분, 기록 보관소의 동작 감지기가 방문자를 감지했다. 문은 열린 적이 없다. 내부에서도 아무도 발견되지 않았다.",
      "보안 영상의 방 한가운데에는 유리 프리즘이 놓여 있었다. 전날 밤의 물품 목록에는 존재하지 않았던 물건이다.",
      "누가 그곳에 두었는지 기록은 없다. 지문도, 흐트러진 먼지도 없다. 누군가 건물 안으로 물건을 옮겼다는 흔적조차 없다.",
      "모든 영상에 단 하나의 공통점이 있다. 바닥에 희미한 반사광이 보인다. 그러나 그 빛을 만들어 낸 물체는 어디에도 없다.",
      "프리즘은 아직 그곳에 있다. 나는 그것이 무엇인지, 그리고 왜 그곳에 나타났는지 밝혀내라는 의뢰를 받았다."
    ],
    observer: "그는 네가 이곳에 있다는 걸 알고 있어. 그는 모든 것을 알고 있어. 그는 이미 지나간 것과 아직 다가오지 않은 모든 것을 지켜보는 최초의 관찰자야."
  }
};

let language = "en";
let pageIndex = 0;
let typingTimer = 0;
let typingAudio = null;
let audioContext = null;
let ambientSource = null;
let ambientGain = null;
let ambientStarted = false;
let sceneStarted = false;
let observerTypingTimer = 0;

function playTypingClick() {
  if (!typingAudio) return;
  const click = typingAudio.cloneNode();
  click.volume = 0.34;
  click.play().catch(() => {});
}

function startAmbientNoise() {
  if (ambientStarted) return;
  ambientStarted = true;
  const AudioContextClass = window.AudioContext || window.webkitAudioContext;
  if (!AudioContextClass) return;
  audioContext = new AudioContextClass();
  audioContext.resume().catch(() => {});
  const size = audioContext.sampleRate * 2;
  const buffer = audioContext.createBuffer(1, size, audioContext.sampleRate);
  const channel = buffer.getChannelData(0);
  let previous = 0;
  for (let i = 0; i < size; i++) {
    previous = (previous + 0.025 * (Math.random() * 2 - 1)) / 1.025;
    channel[i] = previous * 3.5;
  }
  ambientSource = audioContext.createBufferSource();
  ambientSource.buffer = buffer;
  ambientSource.loop = true;
  const filter = audioContext.createBiquadFilter();
  filter.type = "lowpass";
  filter.frequency.value = 850;
  ambientGain = audioContext.createGain();
  ambientGain.gain.value = 0.0001;
  ambientSource.connect(filter);
  filter.connect(ambientGain);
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

function typeText(element, text, onComplete, delay = 38) {
  window.clearTimeout(typingTimer);
  element.textContent = "";
  let index = 0;
  const tick = () => {
    if (index >= text.length) {
      onComplete?.();
      return;
    }
    const character = text[index++];
    element.textContent += character;
    if (!/\s/.test(character) && index % 2 === 0) playTypingClick();
    typingTimer = window.setTimeout(tick, delay);
  };
  tick();
}

function showInvestigationPage() {
  const page = copy[language].pages[pageIndex];
  nextButton.disabled = true;
  nextButton.textContent = copy[language].next;
  typeText(notesText, page, () => { nextButton.disabled = false; }, language === "ko" ? 62 : 38);
}

function beginInvestigation(selectedLanguage) {
  language = selectedLanguage;
  document.documentElement.lang = language;
  $("#language-title").textContent = copy[language].title;
  languageScreen.hidden = true;
  notesScreen.hidden = false;
  typingAudio = new Audio("https://raw.githubusercontent.com/yumeworldyamicode/Hrmnx-p/main/assets/audio/typewriter-click.mp3");
  typingAudio.preload = "auto";
  startAmbientNoise();
  showInvestigationPage();
}

document.querySelectorAll("[data-language]").forEach((button) => {
  button.addEventListener("click", () => beginInvestigation(button.dataset.language));
});

nextButton.addEventListener("click", () => {
  if (nextButton.disabled) return;
  if (pageIndex < copy[language].pages.length - 1) {
    pageIndex += 1;
    showInvestigationPage();
  } else {
    startCinematic();
  }
});

// --- Stationary glass prism and cinematic camera -------------------------
const canvas = $("#prism-scene");
const scene = new THREE.Scene();
scene.background = new THREE.Color(0x000000);
const camera = new THREE.PerspectiveCamera(36, 1, 0.1, 100);
const renderer = new THREE.WebGLRenderer({
  canvas, antialias: true, alpha: false, powerPreference: "high-performance"
});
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

const floor = new Reflector(new THREE.PlaneGeometry(200, 200), {
  clipBias: 0.003,
  textureWidth: Math.min(2048, Math.max(1024, window.innerWidth * 1.2)),
  textureHeight: Math.min(2048, Math.max(1024, window.innerHeight * 1.2)),
  color: 0x29272b
});
floor.rotation.x = -Math.PI / 2;
floor.position.y = floorY;
scene.add(floor);

// Each angle is a separate three-second shot. The prism remains motionless;
// the camera drifts subtly within the shot, then the image fades to black.
const shots = [
  { position: [4.8, 8.2, 9.5], target: [0, -0.493, 0], drift: [0.24, 0.12, 0], fov: 36 },
  { position: [-8.6, 5.1, 6.7], target: [0, -0.42, 0], drift: [-0.18, 0.12, 0.14], fov: 34 },
  { position: [7.7, 3.0, -7.4], target: [0, -0.52, 0], drift: [0.16, -0.08, 0.18], fov: 32 },
  { position: [-4.2, 2.5, -10.8], target: [0, -0.55, 0], drift: [-0.18, 0.1, -0.1], fov: 30 },
  { position: [0.3, 10.8, 7.8], target: [0, -0.58, 0], drift: [0.1, 0.16, 0], fov: 39 },
  { position: [0, 2.1, 12.5], target: [0, -0.45, 0], drift: [0.2, 0.04, 0], fov: 29 }
].map((shot) => ({
  position: new THREE.Vector3(...shot.position),
  target: new THREE.Vector3(...shot.target),
  drift: new THREE.Vector3(...shot.drift),
  fov: shot.fov
}));

const shotDuration = 3;
const fadeOutStarts = 2.2;
const fadeDuration = 0.55;
const fadeInDuration = 0.65;
const cameraTarget = new THREE.Vector3();
const cameraPosition = new THREE.Vector3();
const clock = new THREE.Clock();
let animationFrame = 0;
let cinematicElapsed = 0;
let activeShot = -1;

function smooth(t) { return t * t * (3 - 2 * t); }
function updateShot(elapsed) {
  const shotIndex = Math.floor(elapsed / shotDuration) % shots.length;
  const local = elapsed % shotDuration;
  const shot = shots[shotIndex];

  if (shotIndex !== activeShot) activeShot = shotIndex;

  const driftAmount = smooth(local / shotDuration);
  cameraPosition.copy(shot.position).addScaledVector(shot.drift, driftAmount);
  cameraTarget.copy(shot.target);
  camera.position.copy(cameraPosition);
  camera.fov = shot.fov;
  camera.lookAt(cameraTarget);
  camera.updateProjectionMatrix();

  // Hold a fully opaque black frame through every camera cut. The next shot
  // only becomes visible once its own fade-in has begun.
  let overlayOpacity = 0;
  if (local < fadeInDuration) {
    overlayOpacity = 1 - smooth(local / fadeInDuration);
  } else if (local >= fadeOutStarts) {
    overlayOpacity = smooth((local - fadeOutStarts) / fadeDuration);
  }
  sceneFade.style.opacity = String(overlayOpacity);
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

function renderCinematic() {
  if (!sceneStarted) return;
  animationFrame = requestAnimationFrame(renderCinematic);
  cinematicElapsed = clock.getElapsedTime();
  updateShot(cinematicElapsed);
  renderer.render(scene, camera);
}

function startCinematic() {
  if (sceneStarted) return;
  sceneStarted = true;
  window.clearTimeout(typingTimer);
  notesScreen.hidden = true;
  cinematicScreen.hidden = false;
  fadeAmbientOut();
  themeSong.volume = 0.92;
  themeSong.currentTime = 0;
  themeSong.addEventListener("ended", onThemeEnded, { once: true });
  themeSong.play().catch((error) => {
    console.warn("PYRE theme song could not play. Add assets/audio/pyre-theme.mp3.", error);
  });
  clock.start();
  renderCinematic();
}

function onThemeEnded() {
  // Fade the cinematic to black, then fade the notes page up from black.
  sceneStarted = false;
  cancelAnimationFrame(animationFrame);
  themeSong.pause();
  sceneFade.style.opacity = "1";
  window.setTimeout(() => {
    cinematicScreen.hidden = true;
    observerScreen.hidden = false;
    observerNext.textContent = copy[language].next;
    observerNext.disabled = true;
    typeText(observerText, copy[language].observer, () => {
      observerNext.disabled = false;
    }, language === "ko" ? 62 : 38);
  }, 720);
}

observerNext.addEventListener("click", () => {
  if (observerNext.disabled) return;
  window.clearTimeout(typingTimer);
  observerScreen.hidden = true;
  // Cut directly to the logo, hold for five seconds, then reveal Share.
  logoScreen.hidden = false;
  shareButton.hidden = true;
  shareButton.classList.remove("visible");
  hrmnxLogo.classList.remove("fade-out");
  window.setTimeout(() => {
    hrmnxLogo.classList.add("fade-out");
    window.setTimeout(() => {
      shareButton.hidden = false;
      requestAnimationFrame(() => shareButton.classList.add("visible"));
    }, 1200);
  }, 5000);
});

shareButton.addEventListener("click", async () => {
  const shareData = { title: "PYRE", text: "Discover PYRE.", url: window.location.href };
  try {
    if (navigator.share) await navigator.share(shareData);
    else if (navigator.clipboard?.writeText) {
      await navigator.clipboard.writeText(window.location.href);
      shareButton.textContent = "COPIED";
    } else {
      window.prompt("Copy this link to share:", window.location.href);
    }
  } catch (error) {
    if (error?.name !== "AbortError") console.warn("Share action was not completed.", error);
  }
});

window.addEventListener("pagehide", () => {
  cancelAnimationFrame(animationFrame);
  try { ambientSource?.stop(); } catch (_) {}
  themeSong.pause();
});
