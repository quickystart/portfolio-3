import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';

const MODEL_URL = new URL('../3D/optimazed.glb', import.meta.url).href;
const TAU = Math.PI * 2;

const settings = {
  fov: 30,
  targetHeight: 2,
  dragSensitivity: 0.0075,
  // Инерция на 25% сильнее: 2.7826 / 1.25.
  inertiaDamping: 2.2261,
  maxFlickSpeed: 10,
  // Отрицательное значение вращает модель по часовой стрелке (вид сверху).
  autoRotateSpeed: -0.35,
  // Доля высоты блока, которую занимает персонаж.
  heroFill: 0.78,
  // Точка «центра» персонажа внутри секции (доли высоты).
  heroAnchorY: 0.52,
};

const hero = document.getElementById('hero-3d');
const loader = hero ? hero.querySelector('.hero-3d__loader') : null;
const loaderText = loader ? loader.querySelector('.hero-3d__loader-text') : null;

let renderer;
let scene;
let camera;
let canvasHost;
let character = null;
let isReady = false;
/* Максимальная ширина модели относительно её высоты (с учётом поворота
   вокруг вертикальной оси). Используется, чтобы вписать персонажа
   в .ids__wrapper.L на мобильном. */
let modelWidthAspect = 1.12;

let rotation = 0;
let angularVelocity = 0;
let isDragging = false;
let lastPointerX = 0;
let lastPointerTime = 0;

const clock = new THREE.Clock();
const raycaster = new THREE.Raycaster();
const pointerPosition = new THREE.Vector2();

if (hero) {
  init();
}

function init() {
  canvasHost = document.createElement('div');
  canvasHost.className = 'hero-3d__canvas';
  canvasHost.setAttribute('aria-hidden', 'true');
  document.body.appendChild(canvasHost);

  try {
    renderer = new THREE.WebGLRenderer({
      antialias: true,
      alpha: true,
      powerPreference: 'high-performance',
    });
  } catch (error) {
    showError('Не удалось запустить 3D: браузер не поддерживает WebGL.');
    return;
  }

  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 0.8;
  renderer.setClearColor(0x000000, 0);
  renderer.domElement.setAttribute('aria-hidden', 'true');
  canvasHost.appendChild(renderer.domElement);

  scene = new THREE.Scene();
  camera = new THREE.PerspectiveCamera(settings.fov, 1, 0.01, 100);

  setupEnvironment();
  setupLights();

  character = new THREE.Group();
  scene.add(character);
  scene.add(createContactShadow());

  bindPointerControls();
  bindKeyboardControls();

  resize();
  window.addEventListener('resize', resize);

  renderer.setAnimationLoop(animate);
  loadModel();
}

function setupEnvironment() {
  const pmrem = new THREE.PMREMGenerator(renderer);
  const environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;

  scene.environment = environment;
  scene.environmentIntensity = 0.6;
  pmrem.dispose();
}

function setupLights() {
  const hemisphere = new THREE.HemisphereLight(0xdce9f5, 0x1c1c1f, 1.4);
  scene.add(hemisphere);

  const key = new THREE.DirectionalLight(0xffffff, 0.9);
  key.position.set(3.5, 5, 4.5);
  scene.add(key);

  const fill = new THREE.DirectionalLight(0x9db9ff, 0.55);
  fill.position.set(-4, 2.5, 3);
  scene.add(fill);

  const rim = new THREE.DirectionalLight(0xffffff, 0.6);
  rim.position.set(-2.5, 4, -4.5);
  scene.add(rim);
}

function createContactShadow() {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;

  const context = canvas.getContext('2d');
  const gradient = context.createRadialGradient(128, 128, 0, 128, 128, 128);

  gradient.addColorStop(0, 'rgba(0, 0, 0, 0.5)');
  gradient.addColorStop(0.45, 'rgba(0, 0, 0, 0.22)');
  gradient.addColorStop(1, 'rgba(0, 0, 0, 0)');

  context.fillStyle = gradient;
  context.fillRect(0, 0, 256, 256);

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;

  const material = new THREE.SpriteMaterial({
    map: texture,
    transparent: true,
    opacity: 0.55,
    depthWrite: false,
    toneMapped: false,
  });

  const sprite = new THREE.Sprite(material);
  sprite.scale.set(1.35, 0.34, 1);
  sprite.position.set(0, 0.02, 0);
  sprite.renderOrder = 1;

  return sprite;
}

function loadModel() {
  const loaderInstance = new GLTFLoader();

  loaderInstance.load(MODEL_URL, onModelLoaded, onLoadProgress, onLoadError);
}

function onModelLoaded(gltf) {
  const model = gltf.scene;
  const maxAnisotropy = Math.min(renderer.capabilities.getMaxAnisotropy(), 8);

  model.traverse((object) => {
    if (!object.isMesh) return;

    const materials = Array.isArray(object.material) ? object.material : [object.material];

    materials.forEach((material) => {
      if (!material) return;

      material.envMapIntensity = 0.55;

      ['map', 'normalMap', 'roughnessMap', 'metalnessMap', 'aoMap'].forEach((key) => {
        const texture = material[key];
        if (texture) texture.anisotropy = maxAnisotropy;
      });
    });
  });

  const box = new THREE.Box3().setFromObject(model);
  const size = box.getSize(new THREE.Vector3());
  const scale = settings.targetHeight / size.y;

  model.scale.setScalar(scale);
  model.updateMatrixWorld(true);

  box.setFromObject(model);

  const scaledSize = box.getSize(new THREE.Vector3());
  modelWidthAspect = Math.hypot(scaledSize.x, scaledSize.z) / Math.max(scaledSize.y, 0.001);

  const center = box.getCenter(new THREE.Vector3());
  model.position.x -= center.x;
  model.position.z -= center.z;
  model.position.y -= box.min.y;

  character.add(model);
  isReady = true;

  if (loader) loader.setAttribute('aria-hidden', 'true');
  hero.classList.add('is-ready');
}

function onLoadProgress(event) {
  if (!loaderText) return;

  if (!event.total) {
    loaderText.textContent = `Загрузка 3D-модели · ${(event.loaded / 1048576).toFixed(1)} МБ`;
    return;
  }

  const percent = Math.min(99, Math.round((event.loaded / event.total) * 100));
  loaderText.textContent = `Загрузка 3D-модели · ${percent}%`;
}

function onLoadError(error) {
  console.error('Не удалось загрузить 3D-модель:', error);

  const message = window.location.protocol === 'file:'
    ? 'Не удалось загрузить 3D-модель. Откройте сайт через локальный сервер.'
    : 'Не удалось загрузить 3D-модель.';

  showError(message);
}

function showError(message) {
  hero.classList.add('has-error');

  if (loaderText) loaderText.textContent = message;
}

function resize() {
  if (!renderer || !camera) return;

  const width = Math.max(window.innerWidth, 1);
  const height = Math.max(window.innerHeight, 1);

  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  renderer.setSize(width, height, false);

  camera.aspect = width / height;
  camera.updateProjectionMatrix();
}

/* Положение и размер персонажа на экране. Используется и камерой,
   и проверкой видимости, чтобы модель не исчезала при переходе
   к следующему блоку, пока хоть её край ещё в окне. */
function getCharacterMetrics(heroRect) {
  const vw = window.innerWidth;
  const vh = window.innerHeight;
  const isMobile = vw < 765;

  heroRect = heroRect || hero.getBoundingClientRect();

  /* На десктопе надпись слева, поэтому персонаж смещён в правую часть
     hero. На мобильном он остаётся по центру секции. */
  const x = heroRect.left + heroRect.width * (isMobile ? 0.5 : 0.74);
  /* Мобильный персонаж опущен на 5% высоты hero относительно
     предыдущего положения. */
  const anchorY = isMobile
    ? settings.heroAnchorY + (vh * 0.15) / Math.max(heroRect.height, 1) - 0.35
    : 0.5;
  const y = heroRect.top + heroRect.height * anchorY;

  let pixelHeight = Math.max(Math.min(heroRect.height * settings.heroFill, vh * 0.8), 40);

  if (isMobile) {
    /* Размер персонажа привязан к ширине .ids__wrapper.L, но уменьшен
       на 20% относительно прежнего увеличенного значения. */
    const wrapper = hero.querySelector('.hero-3d__backdrop .ids__wrapper.L');
    let wrapperWidth = vw * 0.9;
    if (wrapper) {
      const wrapperStyle = getComputedStyle(wrapper);
      const paddingLeft = parseFloat(wrapperStyle.paddingLeft) || 0;
      const paddingRight = parseFloat(wrapperStyle.paddingRight) || 0;
      wrapperWidth = Math.max(
        wrapper.getBoundingClientRect().width - paddingLeft - paddingRight,
        1,
      );
    }
    pixelHeight = Math.min(pixelHeight, (wrapperWidth / modelWidthAspect) * 1.12);
  }

  return { vw, vh, x, y, pixelHeight };
}

/* Персонаж живёт в секции hero-3d: камера держит его по центру
   секции, а вместе с прокруткой он уезжает вверх вместе с ней. */
function updateCamera(heroRect, metrics) {
  const m = metrics || getCharacterMetrics(heroRect);
  const vw = m.vw;
  const vh = m.vh;

  const visibleHeight = (2 * vh) / m.pixelHeight;
  const distance = visibleHeight / (2 * Math.tan(THREE.MathUtils.degToRad(settings.fov / 2)));
  const worldPerPixel = visibleHeight / vh;

  const targetX = -(m.x - vw / 2) * worldPerPixel;
  const targetY = settings.targetHeight / 2 + (m.y - vh / 2) * worldPerPixel;

  camera.position.set(targetX, targetY, distance);
  camera.lookAt(targetX, targetY, 0);
}

/* В секции — постоянное вращение по часовой стрелке.
   Перетаскивание добавляет инерцию, после чего вращение продолжается. */
function updateRotation(deltaTime) {
  if (isDragging) return;

  rotation += settings.autoRotateSpeed * deltaTime;

  if (Math.abs(angularVelocity) > 0.002) {
    rotation += angularVelocity * deltaTime;
    angularVelocity *= Math.exp(-settings.inertiaDamping * deltaTime);
  } else {
    angularVelocity = 0;
  }
}

function bindPointerControls() {
  window.addEventListener('pointerdown', (event) => {
    if (!isReady || isDragging) return;
    if (event.pointerType === 'mouse' && event.button !== 0) return;
    if (isInteractiveTarget(event.target)) return;
    if (!isPointerOverModel(event)) return;

    isDragging = true;
    angularVelocity = 0;
    lastPointerX = event.clientX;
    lastPointerTime = performance.now();

    document.body.classList.remove('is-over-model');
    document.body.classList.add('is-dragging-model');

    try {
      document.body.setPointerCapture(event.pointerId);
    } catch {
      // Синтетические события и некоторые браузеры не поддерживают захват.
    }

    event.preventDefault();
  }, { passive: false });

  window.addEventListener('pointermove', (event) => {
    if (isDragging) {
      const now = performance.now();
      const elapsed = Math.max((now - lastPointerTime) / 1000, 0.001);
      const delta = (event.clientX - lastPointerX) * settings.dragSensitivity;

      rotation += delta;
      angularVelocity = THREE.MathUtils.clamp(
        delta / elapsed,
        -settings.maxFlickSpeed,
        settings.maxFlickSpeed,
      );

      lastPointerX = event.clientX;
      lastPointerTime = now;

      event.preventDefault();
      return;
    }

    if (event.pointerType !== 'mouse' || !isReady) return;

    document.body.classList.toggle('is-over-model', isPointerOverModel(event));
  }, { passive: false });

  const endDrag = (event) => {
    if (!isDragging) return;

    isDragging = false;
    document.body.classList.remove('is-dragging-model');

    try {
      if (document.body.hasPointerCapture(event.pointerId)) {
        document.body.releasePointerCapture(event.pointerId);
      }
    } catch {
      // Захват мог быть не установлен.
    }
  };

  window.addEventListener('pointerup', endDrag);
  window.addEventListener('pointercancel', endDrag);
  window.addEventListener('blur', () => {
    isDragging = false;
    document.body.classList.remove('is-dragging-model');
    document.body.classList.remove('is-over-model');
  });
}

function isInteractiveTarget(target) {
  return !!(target && target.closest && target.closest('a, button, input, textarea, select, label, summary'));
}

function isPointerOverModel(event) {
  if (!isReady || !character || !camera || !renderer) return false;

  const rect = renderer.domElement.getBoundingClientRect();

  if (!rect.width || !rect.height) return false;

  pointerPosition.x = ((event.clientX - rect.left) / rect.width) * 2 - 1;
  pointerPosition.y = -((event.clientY - rect.top) / rect.height) * 2 + 1;

  raycaster.setFromCamera(pointerPosition, camera);

  return raycaster.intersectObject(character, true).some((hit) => hit.object.isMesh);
}

function bindKeyboardControls() {
  hero.addEventListener('keydown', (event) => {
    if (!isReady) return;

    if (event.key !== 'ArrowLeft' && event.key !== 'ArrowRight') return;

    event.preventDefault();
    rotation += event.key === 'ArrowLeft' ? 0.2 : -0.2;
    angularVelocity = 0;
  });
}

function animate() {
  if (!renderer || !scene || !camera) return;

  const deltaTime = Math.min(clock.getDelta(), 0.05);
  const heroRect = hero.getBoundingClientRect();
  const metrics = getCharacterMetrics(heroRect);
  /* Раньше canvas скрывался, как только hero-3d уходил за верх окна.
     На мобильном персонаж выступает ниже секции, поэтому он внезапно
     пропадал посреди перехода. Теперь рендер идёт, пока модель
     целиком не выйдет за экран (с небольшим запасом на тень). */
  const margin = 40;
  const visible =
    metrics.y + metrics.pixelHeight / 2 + margin > 0 &&
    metrics.y - metrics.pixelHeight / 2 - margin < metrics.vh;

  if (isReady && character) {
    updateRotation(deltaTime);
    character.rotation.y = rotation;
  }

  updateCamera(heroRect, metrics);

  if (!visible) {
    if (canvasHost) canvasHost.style.visibility = 'hidden';
    return;
  }

  if (canvasHost) canvasHost.style.visibility = 'visible';
  renderer.render(scene, camera);
}

