/* ============ HERO 互动 3D：8mm 放映机 · 放映与彩蛋 ============ */
import * as THREE from 'three';
import { GLTFLoader } from './vendor/loaders/GLTFLoader.js';

const stage = document.getElementById('hero3dStage');
const canvas = document.getElementById('hero3dCanvas');
const statusLabel = document.getElementById('projectorStatus');
const star = document.getElementById('kodakStar');
const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

/* Canvas 烘焙文字前先等字体就绪，避免把回退字体永久烘进纹理；
   网络字体被墙/超时也不阻塞，最多等 1.5s 后用当前可用字体烘焙 */
const fontsReady = new Promise((resolve) => {
    let settled = false;
    const finish = () => { if (!settled) { settled = true; resolve(); } };
    if (document.fonts && document.fonts.ready) {
        document.fonts.ready.then(finish, finish);
    } else {
        finish();
    }
    window.setTimeout(finish, 1500);
});

let moment3DHook = null;

/* ============================================================
   Kodak Moment：一次轻柔快门闪光 + 可拖拽的拍立得电影金句卡
   ============================================================ */
const MOMENT_QUOTES = [
    { cn: '把光留在胶片上，<br>把时间交还给我。', en: 'Keep the light. Let time go.' },
    { cn: '快门响的那一秒，<br>世界安静了一下。', en: 'For one second, the world held its breath.' },
    { cn: '所有被拍下的，<br>都是不肯消失的日常。', en: 'Everything kept is a refusal to forget.' },
    { cn: '我们拍的不是风景，<br>是当时的光。', en: 'We don’t shoot places. We shoot the light that was there.' },
    { cn: '像胶片一样，慢一点，<br>才看得见。', en: 'Slow enough to see.' }
];

let momentOverlay = null;
let momentTimer = 0;
let momentCleanup = null;
let momentCount = 0;

function closeKodakMoment() {
    if (momentCleanup) { momentCleanup(); momentCleanup = null; }
    if (momentOverlay) { momentOverlay.remove(); momentOverlay = null; }
    window.clearTimeout(momentTimer);
    momentTimer = 0;
}

function showKodakMoment() {
    if (moment3DHook) moment3DHook();
    closeKodakMoment();

    momentCount += 1;
    const quote = MOMENT_QUOTES[Math.floor(Math.random() * MOMENT_QUOTES.length)];
    const overlay = document.createElement('div');
    overlay.className = 'kodak-moment';
    overlay.setAttribute('role', 'dialog');
    overlay.setAttribute('aria-modal', 'true');
    overlay.setAttribute('aria-label', '柯达时刻 · 电影金句');
    overlay.innerHTML =
        '<div class="moment-flash" aria-hidden="true"></div>' +
        '<div class="moment-card" tabindex="-1">' +
            '<div class="moment-card-top mono"><span class="moment-mark">✳</span><span>KODAK MOMENT</span><span>NO.' + String(momentCount).padStart(3, '0') + '</span></div>' +
            '<p class="moment-quote">' + quote.cn + '</p>' +
            '<p class="moment-quote-en">' + quote.en + '</p>' +
            '<div class="moment-card-foot mono"><span>SHUTTER 1/125 · ISO 200</span><button type="button" class="moment-close" aria-label="关闭金句卡片">✕ CLOSE</button></div>' +
        '</div>';
    document.body.appendChild(overlay);
    momentOverlay = overlay;

    const card = overlay.querySelector('.moment-card');
    const closeBtn = overlay.querySelector('.moment-close');
    let tx = 0;
    let ty = 0;
    const rot = Math.random() * 3.2 - 1.6;
    let drag = null;

    function applyCard() {
        card.style.transform = 'translate3d(' + tx + 'px,' + ty + 'px,0) rotate(' + rot.toFixed(2) + 'deg)';
    }
    applyCard();
    /* 入场动画结束后交还 transform 控制权，避免拖拽被 animation-fill 锁住 */
    card.addEventListener('animationend', function onCardAnimEnd() {
        card.style.animation = 'none';
        applyCard();
    }, { once: true });

    function onPointerDown(e) {
        if (e.button !== 0) return;
        if (e.target.closest && e.target.closest('.moment-close')) return;
        drag = { x: e.clientX, y: e.clientY, tx: tx, ty: ty };
        try { card.setPointerCapture(e.pointerId); } catch (err) {}
        overlay.classList.add('is-dragging');
        e.preventDefault();
    }
    function onPointerMove(e) {
        if (!drag) return;
        tx = drag.tx + (e.clientX - drag.x);
        ty = drag.ty + (e.clientY - drag.y);
        applyCard();
    }
    function onPointerUp() { drag = null; overlay.classList.remove('is-dragging'); }
    function onKey(e) { if (e.key === 'Escape') closeKodakMoment(); }
    function onBackdrop(e) {
        if (e.target === overlay || e.target.classList.contains('moment-flash')) closeKodakMoment();
    }

    card.addEventListener('pointerdown', onPointerDown);
    card.addEventListener('pointermove', onPointerMove);
    card.addEventListener('pointerup', onPointerUp);
    card.addEventListener('pointercancel', onPointerUp);
    closeBtn.addEventListener('click', closeKodakMoment);
    overlay.addEventListener('pointerdown', onBackdrop);
    window.addEventListener('keydown', onKey);

    momentCleanup = () => { window.removeEventListener('keydown', onKey); };
    window.clearTimeout(momentTimer);
    momentTimer = window.setTimeout(closeKodakMoment, 18000);
    if (!reduceMotion) {
        try { card.focus({ preventScroll: true }); } catch (err) {}
    }
}

if (star) star.addEventListener('click', showKodakMoment);

if (stage && canvas) {
    try {
        init();
    } catch (error) {
        stage.style.display = 'none';
        console.warn('3D 初始化失败', error);
    }
}

/* ============================================================
   3D 舞台
   ============================================================ */
function init() {
    const coarse = window.matchMedia('(pointer: coarse)').matches || window.innerWidth < 768;
    const maxDpr = coarse ? 1.35 : 1.8;

    const renderer = new THREE.WebGLRenderer({ canvas: canvas, alpha: true, antialias: true, powerPreference: 'high-performance' });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, maxDpr));
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.06;

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(34, 1, 0.1, 100);
    camera.position.set(0, 0.55, 6);
    camera.lookAt(0, 0.1, 0);

    /* ---- 日光布光：天光 + 暖白主光 + 柯达金轮廓光 ---- */
    const hemi = new THREE.HemisphereLight(0xfffdf4, 0x8a7a58, 1.08);
    scene.add(hemi);
    const key = new THREE.DirectionalLight(0xfff8ea, 2.45);
    key.position.set(3, 5, 4);
    scene.add(key);
    const fill = new THREE.DirectionalLight(0xfff2d6, 0.62);
    fill.position.set(-3, 1, 4);
    scene.add(fill);
    const rim = new THREE.DirectionalLight(0xffc24a, 1.7);
    rim.position.set(-4, 2.4, -3.2);
    scene.add(rim);
    const lensLight = new THREE.PointLight(0xffd27a, 0, 3.2, 2);
    scene.add(lensLight);

    const group = new THREE.Group();
    group.position.x = -0.3;
    scene.add(group);

    /* ---- 柔和接触影（暖褐灰，双层：紧贴 + 扩散） ---- */
    function makeShadowTexture() {
        const shadow = document.createElement('canvas');
        shadow.width = shadow.height = 512;
        const ctx = shadow.getContext('2d');
        const gradient = ctx.createRadialGradient(256, 256, 12, 256, 256, 250);
        gradient.addColorStop(0, 'rgba(24,22,16,.34)');
        gradient.addColorStop(0.32, 'rgba(24,22,16,.16)');
        gradient.addColorStop(0.62, 'rgba(24,22,16,.05)');
        gradient.addColorStop(1, 'rgba(24,22,16,0)');
        ctx.fillStyle = gradient;
        ctx.fillRect(0, 0, 512, 512);
        return new THREE.CanvasTexture(shadow);
    }
    const contactShadow = new THREE.Sprite(new THREE.SpriteMaterial({
        map: makeShadowTexture(), transparent: true, opacity: 0.64, depthWrite: false, toneMapped: false
    }));
    contactShadow.position.set(-0.3, -1.08, -0.35);
    contactShadow.scale.set(2.55, 0.5, 1);
    scene.add(contactShadow);

    /* 放映时地面上的一小片暖光池 */
    function makePoolTexture() {
        const pool = document.createElement('canvas');
        pool.width = pool.height = 256;
        const ctx = pool.getContext('2d');
        const g = ctx.createRadialGradient(128, 128, 4, 128, 128, 124);
        g.addColorStop(0, 'rgba(255,214,120,.5)');
        g.addColorStop(0.5, 'rgba(255,200,80,.16)');
        g.addColorStop(1, 'rgba(255,200,0,0)');
        ctx.fillStyle = g;
        ctx.fillRect(0, 0, 256, 256);
        return new THREE.CanvasTexture(pool);
    }
    const lightPoolMaterial = new THREE.SpriteMaterial({
        map: makePoolTexture(), transparent: true, opacity: 0, depthWrite: false, toneMapped: false
    });
    const lightPool = new THREE.Sprite(lightPoolMaterial);
    lightPool.position.set(-0.3, -1.06, -0.34);
    lightPool.scale.set(3.1, 0.72, 1);
    scene.add(lightPool);

    const slides = [
        { src: 'project1.webp', title: '光影叙事', en: 'LIGHT NARRATIVE' },
        { src: 'project2.webp', title: '显影时间', en: 'DEVELOPING TIME' },
        { src: 'project3.webp', title: '帧间记忆', en: 'FRAME MEMORY' },
        { src: 'project4.webp', title: '城市显影', en: 'CITY IN FRAME' }
    ];
    const slideTextures = new Array(slides.length);
    let slideIndex = 0;
    let slidePulse = 0;
    let projecting = false;
    let projectMix = 0;
    let lastSlideAt = 0;
    let ready = false;
    let model = null;
    let focusNode = null;
    let switchNode = null;
    let switchBase = 0;
    let spinRemaining = 0;
    let settleToLens = false;
    let autoSpin = !reduceMotion;
    let spinResumeAt = 0;
    const reels = [];

    /* 播放参数 */
    const speeds = [18, 24, 48];
    let fpsIndex = 1;
    const MODES = [
        { id: 'day', label: '日光', exposure: 1.06, key: 0xfff8ea, keyI: 2.45, rim: 0xffc24a, rimI: 1.7, filter: 'none' },
        { id: 'gold', label: '暖金', exposure: 1.13, key: 0xfff0d2, keyI: 2.6, rim: 0xff9f33, rimI: 2.4, filter: 'none' },
        { id: 'mono', label: '黑白', exposure: 1.06, key: 0xfff8ea, keyI: 2.45, rim: 0xffc24a, rimI: 1.7, filter: 'grayscale(1) contrast(1.06)' }
    ];
    let modeIndex = 0;
    let baseExposure = MODES[0].exposure;
    let exposureBoost = 0;

    /* 部件状态 */
    const parts = {};
    let focusAxis = 'z';
    let focusBasePos = null;
    let focusAmp = 0.04;
    let focusPulse = 0;
    let dialSpeedState = null;
    let dialModeState = null;

    /* ---- 投影相纸卡（35mm 相纸框） ---- */
    const screenGroup = new THREE.Group();
    screenGroup.position.set(0.92, 0.58, 0.16);
    screenGroup.rotation.set(-0.055, -0.18, 0.025);
    scene.add(screenGroup);

    const backMaterial = new THREE.MeshBasicMaterial({ color: 0xffc800, transparent: true, opacity: 0, toneMapped: false });
    const back = new THREE.Mesh(new THREE.PlaneGeometry(1.58, 1.22), backMaterial);
    back.position.z = -0.018;
    screenGroup.add(back);

    const screenMaterial = new THREE.MeshBasicMaterial({ transparent: true, opacity: 0, toneMapped: false });
    const screen = new THREE.Mesh(new THREE.PlaneGeometry(1.45, 1.0875), screenMaterial);
    screenGroup.add(screen);

    const tapeMaterial = new THREE.MeshBasicMaterial({ color: 0xed0000, transparent: true, opacity: 0, toneMapped: false });
    const tape = new THREE.Mesh(new THREE.PlaneGeometry(0.38, 0.085), tapeMaterial);
    tape.position.set(0.47, 0.565, 0.025);
    tape.rotation.z = -0.12;
    screenGroup.add(tape);
    screenGroup.visible = false;

    /* contain：完整显示整张作品，绝不裁切主体（1:1 的 project3/4 留白处理） */
    function drawContain(ctx, image, x, y, w, h) {
        const iw = image.naturalWidth || image.width;
        const ih = image.naturalHeight || image.height;
        const s = Math.min(w / iw, h / ih);
        const dw = iw * s;
        const dh = ih * s;
        return { x: x + (w - dw) / 2, y: y + (h - dh) / 2, w: dw, h: dh };
    }

    function makeSlideTexture(image, slide, index) {
        const W = 800;
        const H = 600;
        const card = document.createElement('canvas');
        card.width = W;
        card.height = H;
        const ctx = card.getContext('2d');

        /* 相纸底 + 极细纸边 */
        ctx.fillStyle = '#FAF9F6';
        ctx.fillRect(0, 0, W, H);
        ctx.strokeStyle = 'rgba(20,20,18,.12)';
        ctx.lineWidth = 2;
        ctx.strokeRect(1, 1, W - 2, H - 2);

        /* 顶部档案元信息 */
        ctx.fillStyle = '#8C887C';
        ctx.font = '15px "IBM Plex Mono", monospace';
        ctx.textAlign = 'left';
        ctx.fillText('ARCHIVE PRINT · KODAK GOLD 200', 44, 42);
        ctx.textAlign = 'right';
        ctx.fillText(String(index + 1).padStart(2, '0') + ' / ' + String(slides.length).padStart(2, '0'), W - 44, 42);
        ctx.textAlign = 'left';

        /* 主图：contain 居中，完整留白 */
        const box = { x: 44, y: 62, w: W - 88, h: 432 };
        const d = drawContain(ctx, image, box.x, box.y, box.w, box.h);

        ctx.save();
        ctx.shadowColor = 'rgba(20,18,12,.20)';
        ctx.shadowBlur = 22;
        ctx.shadowOffsetY = 10;
        ctx.fillStyle = '#EFEDE6';
        ctx.fillRect(d.x, d.y, d.w, d.h);
        ctx.restore();
        ctx.drawImage(image, d.x, d.y, d.w, d.h);
        ctx.strokeStyle = 'rgba(20,20,18,.20)';
        ctx.lineWidth = 1.5;
        ctx.strokeRect(d.x + 0.75, d.y + 0.75, d.w - 1.5, d.h - 1.5);

        /* 图注 */
        ctx.fillStyle = '#ED0000';
        ctx.fillRect(44, 528, 8, 56);
        ctx.fillStyle = '#141412';
        ctx.font = '700 34px "Noto Serif SC", "Songti SC", "STSong", serif';
        ctx.fillText(slide.title, 66, 558);
        ctx.fillStyle = '#6E6C65';
        ctx.font = '17px "IBM Plex Mono", monospace';
        ctx.fillText(slide.en, 66, 586);

        /* 柯达黄方块 + ✳ */
        ctx.fillStyle = '#FFC800';
        ctx.fillRect(682, 518, 74, 74);
        ctx.fillStyle = '#141412';
        ctx.font = '44px "Fraunces", "Times New Roman", serif';
        ctx.textAlign = 'center';
        ctx.fillText('✳', 719, 570);
        ctx.textAlign = 'left';

        const texture = new THREE.CanvasTexture(card);
        texture.colorSpace = THREE.SRGBColorSpace;
        texture.anisotropy = Math.min(4, renderer.capabilities.getMaxAnisotropy());
        return texture;
    }

    function setSlide(index) {
        slideIndex = (index + slides.length) % slides.length;
        slidePulse = 1;
        updateStatus();
        const requested = slideIndex;
        const cached = slideTextures[requested];
        if (cached && cached.isTexture) {
            screenMaterial.map = cached;
            screenMaterial.needsUpdate = true;
            return;
        }
        if (cached === 'pending') return;
        slideTextures[requested] = 'pending';
        const image = new Image();
        image.decoding = 'async';
        image.onload = () => {
            fontsReady.then(() => {
                slideTextures[requested] = makeSlideTexture(image, slides[requested], requested);
                if (slideIndex === requested) {
                    screenMaterial.map = slideTextures[requested];
                    screenMaterial.needsUpdate = true;
                }
            });
        };
        image.onerror = () => { slideTextures[requested] = null; };
        image.src = slides[requested].src;
    }

    function advanceSlide() {
        setSlide(slideIndex + 1);
        lastSlideAt = simTime;
    }

    /* ---- 体积光锥（Shader：片门渐隐 + 边缘柔化 + 快门微闪） ---- */
    const beamVertex = [
        'varying vec2 vUv;',
        'varying vec3 vNormalW;',
        'varying vec3 vViewDirW;',
        'void main() {',
        '  vUv = uv;',
        '  vec4 world = modelMatrix * vec4(position, 1.0);',
        '  vNormalW = normalize(mat3(modelMatrix) * normal);',
        '  vViewDirW = normalize(cameraPosition - world.xyz);',
        '  gl_Position = projectionMatrix * viewMatrix * world;',
        '}'
    ].join('\n');

    const beamFragment = [
        'uniform vec3 uColor;',
        'uniform float uOpacity;',
        'uniform float uTime;',
        'uniform float uFlicker;',
        'varying vec2 vUv;',
        'varying vec3 vNormalW;',
        'varying vec3 vViewDirW;',
        'void main() {',
        '  float facing = abs(dot(normalize(vNormalW), normalize(vViewDirW)));',
        '  float softEdge = pow(facing, 1.7);',
        '  float t = vUv.y;', /* 0 = 镜头端，1 = 相纸端 */
        '  float along = mix(1.0, 0.16, pow(t, 1.25));',
        '  float endFade = 1.0 - smoothstep(0.84, 1.0, t);',
        '  float shimmer = 0.9 + 0.1 * sin(t * 24.0 - uTime * 1.3 + vUv.x * 12.566);',
        '  float a = uOpacity * softEdge * along * endFade * shimmer * (1.0 - uFlicker * 0.2);',
        '  vec3 col = uColor * (0.86 + 0.4 * (1.0 - t));',
        '  gl_FragColor = vec4(col, a);',
        '}'
    ].join('\n');

    function makeBeamMaterial(color) {
        return new THREE.ShaderMaterial({
            uniforms: {
                uColor: { value: new THREE.Color(color) },
                uOpacity: { value: 0 },
                uTime: { value: 0 },
                uFlicker: { value: 0 }
            },
            vertexShader: beamVertex,
            fragmentShader: beamFragment,
            transparent: true,
            depthWrite: false,
            blending: THREE.NormalBlending,
            side: THREE.DoubleSide
        });
    }

    const beamGeometry = new THREE.CylinderGeometry(0.62, 0.045, 1, 48, 24, true);
    const beamMaterial = makeBeamMaterial(0xffd680);
    const beam = new THREE.Mesh(beamGeometry, beamMaterial);
    beam.visible = false;
    beam.renderOrder = 2;
    scene.add(beam);

    const coreMaterial = makeBeamMaterial(0xfff0c2);
    const beamCore = new THREE.Mesh(beamGeometry, coreMaterial);
    beamCore.visible = false;
    beamCore.renderOrder = 2;
    scene.add(beamCore);

    /* ---- 镜头微 glint：柔光核 + 横向微拉丝 ---- */
    function glowTexture() {
        const glow = document.createElement('canvas');
        glow.width = glow.height = 128;
        const ctx = glow.getContext('2d');
        const gradient = ctx.createRadialGradient(64, 64, 0, 64, 64, 64);
        gradient.addColorStop(0, 'rgba(255,255,255,1)');
        gradient.addColorStop(0.16, 'rgba(255,240,200,.92)');
        gradient.addColorStop(0.42, 'rgba(255,206,90,.3)');
        gradient.addColorStop(1, 'rgba(255,200,0,0)');
        ctx.fillStyle = gradient;
        ctx.fillRect(0, 0, 128, 128);
        return new THREE.CanvasTexture(glow);
    }
    function streakTexture() {
        const c = document.createElement('canvas');
        c.width = 256;
        c.height = 64;
        const x = c.getContext('2d');
        x.save();
        x.translate(128, 32);
        x.scale(2.4, 0.55);
        const g = x.createRadialGradient(0, 0, 0, 0, 0, 64);
        g.addColorStop(0, 'rgba(255,255,255,.95)');
        g.addColorStop(0.3, 'rgba(255,232,170,.5)');
        g.addColorStop(1, 'rgba(255,210,120,0)');
        x.fillStyle = g;
        x.beginPath();
        x.arc(0, 0, 64, 0, Math.PI * 2);
        x.fill();
        x.restore();
        return new THREE.CanvasTexture(c);
    }
    const flareMaterial = new THREE.SpriteMaterial({ map: glowTexture(), transparent: true, opacity: 0, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false });
    const flare = new THREE.Sprite(flareMaterial);
    flare.scale.set(0.44, 0.44, 1);
    flare.visible = false;
    scene.add(flare);

    const streakMaterial = new THREE.SpriteMaterial({ map: streakTexture(), transparent: true, opacity: 0, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false });
    const streak = new THREE.Sprite(streakMaterial);
    streak.scale.set(1.35, 0.22, 1);
    streak.visible = false;
    scene.add(streak);

    /* ---- 光束里的日光微尘 ---- */
    const dustCount = 110;
    const dustPositions = new Float32Array(dustCount * 3);
    for (let i = 0; i < dustCount; i += 1) {
        const r = Math.sqrt(Math.random());
        const a = Math.random() * Math.PI * 2;
        dustPositions[i * 3] = -0.15 + Math.cos(a) * r * 0.62;
        dustPositions[i * 3 + 1] = -0.2 + Math.random() * 1.35;
        dustPositions[i * 3 + 2] = -0.3 + Math.sin(a) * r * 0.5;
    }
    const dustGeometry = new THREE.BufferGeometry();
    dustGeometry.setAttribute('position', new THREE.BufferAttribute(dustPositions, 3));
    const dustMaterial = new THREE.PointsMaterial({ color: 0xffe3a6, size: 0.024, transparent: true, opacity: 0, depthWrite: false, blending: THREE.AdditiveBlending, sizeAttenuation: true });
    const dust = new THREE.Points(dustGeometry, dustMaterial);
    dust.visible = false;
    scene.add(dust);

    /* ---- 模型与可动部件 ---- */
    const PART_NAMES = {
        'filmstrip_projector_8mm_switch': 'switch',
        'filmstrip_projector_8mm_focus': 'focus',
        'filmstrip_projector_8mm_dial_speed': 'speed',
        'filmstrip_projector_8mm_dial_mode': 'mode',
        'filmstrip_projector_8mm_spool_takeup': 'takeup',
        'filmstrip_projector_8mm_spool_feed': 'feed',
        'filmstrip_projector_8mm_film': 'film'
    };

    function axisOf(object) {
        const box = new THREE.Box3().setFromObject(object);
        const size = box.getSize(new THREE.Vector3());
        if (size.x <= size.y && size.x <= size.z) return 'x';
        if (size.y <= size.z) return 'y';
        return 'z';
    }

    function makeDial(node) {
        if (!node) return null;
        return { node: node, axis: axisOf(node), target: node.rotation[axisOf(node)] };
    }

    new GLTFLoader().load(
        'models/filmstrip_projector_8mm/filmstrip_projector_8mm_1k.gltf',
        (gltf) => {
            model = gltf.scene;

            /* 无线展示版：先移除插头、电线和连接件，再计算主体比例 */
            const cableParts = new Set([
                'filmstrip_projector_8mm_schuko',
                'filmstrip_projector_8mm_cable',
                'filmstrip_projector_8mm_connector',
                'filmstrip_projector_8mm_cable_curve'
            ]);
            const cableNodes = [];
            model.traverse((node) => { if (cableParts.has(node.name)) cableNodes.push(node); });
            cableNodes.forEach((node) => { if (node.parent) node.parent.remove(node); });
            stage.dataset.cableRemoved = String(cableNodes.length > 0);

            const box = new THREE.Box3().setFromObject(model);
            const size = new THREE.Vector3();
            const center = new THREE.Vector3();
            box.getSize(size);
            box.getCenter(center);
            const scale = 2.85 / Math.max(size.x, size.y, size.z);
            model.scale.setScalar(scale);
            model.position.sub(center.multiplyScalar(scale));
            group.add(model);
            group.rotation.set(0.18, 0.72, 0);

            /* 可交互部件登记 */
            model.traverse((node) => {
                const part = PART_NAMES[node.name];
                if (part) {
                    node.userData.heroPart = part;
                    parts[part] = node;
                }
            });

            ['filmstrip_projector_8mm_spool_takeup', 'filmstrip_projector_8mm_spool_feed'].forEach((name) => {
                const reel = model.getObjectByName(name);
                if (!reel || !reel.geometry) return;
                reel.geometry.computeBoundingBox();
                const bounds = reel.geometry.boundingBox.getSize(new THREE.Vector3());
                const axis = bounds.x <= bounds.y && bounds.x <= bounds.z ? 'x' : (bounds.y <= bounds.z ? 'y' : 'z');
                reels.push({ object: reel, axis: axis, velocity: 0 });
            });

            focusNode = model.getObjectByName('filmstrip_projector_8mm_focus');
            switchNode = model.getObjectByName('filmstrip_projector_8mm_switch');
            if (switchNode) switchBase = switchNode.rotation.x;

            if (focusNode) {
                focusAxis = axisOf(focusNode);
                focusBasePos = focusNode.position.clone();
                if (focusNode.geometry) {
                    focusNode.geometry.computeBoundingBox();
                    const fb = focusNode.geometry.boundingBox;
                    if (fb) focusAmp = Math.max(0.012, fb.getSize(new THREE.Vector3())[focusAxis] * 0.14);
                }
            }
            dialSpeedState = makeDial(model.getObjectByName('filmstrip_projector_8mm_dial_speed'));
            dialModeState = makeDial(model.getObjectByName('filmstrip_projector_8mm_dial_mode'));

            /* 部件中心（用于屏幕距离兜底拾取） */
            scene.updateMatrixWorld(true);
            const centerBox = new THREE.Box3();
            const centerVec = new THREE.Vector3();
            for (const key in parts) {
                centerBox.setFromObject(parts[key]);
                centerBox.getCenter(centerVec);
                parts[key].userData.heroCenterLocal = group.worldToLocal(centerVec.clone());
            }

            ready = true;
            stage.classList.add('ready');
            setSlide(0);
            updateLoopState();
        },
        undefined,
        () => { stage.style.display = 'none'; }
    );

    /* ---- 状态 ---- */
    const clamp = THREE.MathUtils.clamp;
    function damp(current, target, lambda, dt) {
        return current + (target - current) * (1 - Math.exp(-lambda * dt));
    }

    function updateStatus() {
        if (!statusLabel) return;
        if (projecting) {
            statusLabel.textContent = 'NOW SHOWING · ' + String(slideIndex + 1).padStart(2, '0') + '/' + String(slides.length).padStart(2, '0') + ' · ' + speeds[fpsIndex] + ' FPS';
        } else {
            statusLabel.textContent = 'STANDBY · 点击放映';
        }
    }

    function setProjecting(on) {
        projecting = on;
        stage.classList.toggle('projecting', on);
        stage.setAttribute('aria-pressed', String(on));
        autoSpin = false;
        settleToLens = on;
        if (on) {
            setSlide(slideIndex);
            lastSlideAt = simTime;
            spinResumeAt = 0;
        } else {
            spinResumeAt = performance.now() + 2600;
        }
        updateStatus();
    }

    function applyMode() {
        const m = MODES[modeIndex];
        baseExposure = m.exposure;
        key.color.setHex(m.key);
        key.intensity = m.keyI;
        rim.color.setHex(m.rim);
        rim.intensity = m.rimI;
        canvas.style.filter = m.filter;
        stage.dataset.mode = m.id;
    }
    applyMode();

    function cycleSpeed() {
        fpsIndex = (fpsIndex + 1) % speeds.length;
        if (dialSpeedState) dialSpeedState.target += Math.PI / 4;
        stage.dataset.fps = String(speeds[fpsIndex]);
        updateStatus();
    }

    function cycleMode() {
        modeIndex = (modeIndex + 1) % MODES.length;
        applyMode();
        if (dialModeState) dialModeState.target -= Math.PI / 4;
        updateStatus();
    }

    function flickReel(part) {
        const idx = part === 'takeup' ? 0 : 1;
        const reel = reels[idx];
        if (!reel) return;
        reel.velocity += (idx === 0 ? 1 : -1) * 16;
    }

    function focusNext() {
        if (!projecting) setProjecting(true);
        advanceSlide();
        focusPulse = 1;
    }

    function activatePart(part) {
        if (!ready) return;
        if (part === 'switch') {
            setProjecting(!projecting);
        } else if (part === 'focus') {
            focusNext();
        } else if (part === 'speed') {
            cycleSpeed();
        } else if (part === 'mode') {
            cycleMode();
        } else if (part === 'takeup' || part === 'feed') {
            flickReel(part);
        } else if (part === 'film') {
            advanceSlide();
        } else {
            setProjecting(!projecting);
        }
    }

    moment3DHook = () => {
        if (!ready) return;
        if (!projecting) setProjecting(true);
        setSlide(0);
        settleToLens = false;
        slidePulse = 1;
        exposureBoost = 0.32;
        if (!reduceMotion) spinRemaining += Math.PI * 2;
    };

    /* ---- 部件拾取（Raycaster + 屏幕距离兜底） ---- */
    const raycaster = new THREE.Raycaster();
    const pointerNDC = new THREE.Vector2();
    const worldTmp = new THREE.Vector3();
    let hoverPart = null;

    const tip = document.createElement('div');
    tip.className = 'hero-3d-tip mono';
    tip.setAttribute('aria-hidden', 'true');
    stage.appendChild(tip);

    function partHint(part) {
        switch (part) {
            case 'switch': return projecting ? 'SWITCH · 点击待机' : 'SWITCH · 点击放映';
            case 'focus': return 'LENS · 点击合焦切帧';
            case 'speed': return 'SPEED · 点击切换 ' + speeds[(fpsIndex + 1) % speeds.length] + ' FPS';
            case 'mode': return 'MODE · 点击切换' + MODES[(modeIndex + 1) % MODES.length].label;
            case 'takeup':
            case 'feed': return 'REEL · 拨一下，让它转起来';
            case 'film': return 'FILM · 点击换下一格';
            default: return '';
        }
    }

    function updateTip(part, clientX, clientY) {
        if (!part) {
            tip.classList.remove('show');
            stage.classList.remove('has-part');
            stage.style.cursor = '';
            return;
        }
        const rect = stage.getBoundingClientRect();
        tip.textContent = partHint(part);
        const rawX = clientX - rect.left;
        const rawY = clientY - rect.top - 14;
        const safeX = Math.max(56, Math.min(rect.width - 56, rawX));
        const safeY = Math.max(28, Math.min(rect.height - 16, rawY));
        tip.style.left = safeX + 'px';
        tip.style.top = safeY + 'px';
        tip.classList.add('show');
        stage.classList.add('has-part');
        stage.style.cursor = 'pointer';
    }

    function pickPart(clientX, clientY) {
        if (!ready || !model) return null;
        const rect = canvas.getBoundingClientRect();
        if (!rect.width || !rect.height) return null;
        if (clientX < rect.left || clientX > rect.right || clientY < rect.top || clientY > rect.bottom) return null;
        pointerNDC.x = ((clientX - rect.left) / rect.width) * 2 - 1;
        pointerNDC.y = -((clientY - rect.top) / rect.height) * 2 + 1;
        raycaster.setFromCamera(pointerNDC, camera);
        const hits = raycaster.intersectObject(model, true);
        for (let i = 0; i < hits.length; i += 1) {
            let o = hits[i].object;
            while (o && o !== model) {
                if (o.userData && o.userData.heroPart) return o.userData.heroPart;
                o = o.parent;
            }
        }
        let best = null;
        let bestD = 0.1;
        for (const key in parts) {
            const local = parts[key].userData.heroCenterLocal;
            if (!local) continue;
            worldTmp.copy(local).applyMatrix4(group.matrixWorld).project(camera);
            const dx = (pointerNDC.x - worldTmp.x) * camera.aspect;
            const dy = pointerNDC.y - worldTmp.y;
            const d = Math.hypot(dx, dy);
            if (d < bestD) { bestD = d; best = key; }
        }
        return best;
    }

    /* ---- 拖拽旋转、点击部件、双击彩蛋 ---- */
    let dragging = false;
    let moved = false;
    let suppressClick = false;
    let lastX = 0;
    let lastY = 0;
    let downX = 0;
    let downY = 0;
    let velY = 0;
    let velX = 0;
    let clickTimer = 0;

    stage.addEventListener('pointerdown', (event) => {
        if (event.button !== 0) return;
        dragging = true;
        moved = false;
        downX = lastX = event.clientX;
        downY = lastY = event.clientY;
        velY = 0;
        velX = 0;
        autoSpin = false;
        spinResumeAt = 0;
        settleToLens = false;
        updateTip(null);
        try { stage.setPointerCapture(event.pointerId); } catch (err) {}
    });
    stage.addEventListener('pointermove', (event) => {
        if (dragging) {
            const dx = event.clientX - lastX;
            const dy = event.clientY - lastY;
            lastX = event.clientX;
            lastY = event.clientY;
            if (Math.hypot(event.clientX - downX, event.clientY - downY) > 7) moved = true;
            velY = dx * 0.008;
            velX = dy * 0.005;
            group.rotation.y += velY;
            group.rotation.x = clamp(group.rotation.x + velX, -0.6, 0.8);
            return;
        }
        if (!ready) return;
        const part = pickPart(event.clientX, event.clientY);
        hoverPart = part;
        updateTip(part, event.clientX, event.clientY);
    });
    stage.addEventListener('pointerleave', () => {
        if (dragging) return;
        hoverPart = null;
        updateTip(null);
    });
    function endDrag() {
        if (!dragging) return;
        dragging = false;
        if (moved) suppressClick = true;
        if (!projecting && !reduceMotion) spinResumeAt = performance.now() + 2600;
    }
    stage.addEventListener('pointerup', endDrag);
    stage.addEventListener('pointercancel', endDrag);

    stage.addEventListener('click', (event) => {
        if (suppressClick) {
            suppressClick = false;
            return;
        }
        window.clearTimeout(clickTimer);
        clickTimer = window.setTimeout(() => {
            if (!ready) return;
            const part = pickPart(event.clientX, event.clientY);
            activatePart(part);
        }, 240);
    });
    stage.addEventListener('dblclick', (event) => {
        event.preventDefault();
        window.clearTimeout(clickTimer);
        if (ready) showKodakMoment();
    });
    stage.addEventListener('keydown', (event) => {
        if (event.key === 'Enter' || event.key === ' ') {
            event.preventDefault();
            if (ready) setProjecting(!projecting);
        }
    });

    function resize() {
        const width = canvas.clientWidth || stage.clientWidth || 300;
        const height = canvas.clientHeight || Math.round(width * 5 / 6) || 250;
        renderer.setSize(width, height, false);
        const aspect = width / height;
        camera.aspect = aspect;
        camera.position.z = aspect < 1.15 ? 6.0 / Math.max(0.84, aspect / 1.15) : 6.0;
        camera.updateProjectionMatrix();
    }
    const ro = new ResizeObserver(resize);
    ro.observe(canvas);
    ro.observe(stage);
    resize();

    const lensPosition = new THREE.Vector3();
    const beamDirection = new THREE.Vector3();
    const yAxis = new THREE.Vector3(0, 1, 0);

    function alignBeam(mesh, from, to, radiusScale) {
        beamDirection.subVectors(to, from);
        const len = Math.max(0.01, beamDirection.length());
        mesh.position.copy(from).addScaledVector(beamDirection, 0.5);
        mesh.scale.set(radiusScale, len, radiusScale);
        mesh.quaternion.setFromUnitVectors(yAxis, beamDirection.normalize());
    }

    /* ---- 离屏 / 切后台暂停渲染 ---- */
    let visible = true;
    let pageHidden = document.hidden;
    let looping = false;
    let lastTick = 0;
    let simTime = 0;

    function updateLoopState() {
        const shouldRun = visible && !pageHidden;
        if (shouldRun && !looping) {
            looping = true;
            lastTick = 0;
            renderer.setAnimationLoop(frame);
        } else if (!shouldRun && looping) {
            looping = false;
            renderer.setAnimationLoop(null);
        }
    }
    if ('IntersectionObserver' in window) {
        new IntersectionObserver((entries) => {
            const entry = entries[0];
            visible = !!(entry && entry.isIntersecting);
            updateLoopState();
        }, { threshold: 0.01 }).observe(stage);
    }
    document.addEventListener('visibilitychange', () => {
        pageHidden = document.hidden;
        updateLoopState();
    });

    function frame(now) {
        if (!lastTick) lastTick = now;
        let dt = (now - lastTick) / 1000;
        lastTick = now;
        if (dt > 0.05) dt = 0.05;
        if (dt < 0) dt = 0;
        simTime += dt;

        if (ready) {
            if (!dragging) {
                if (Math.abs(velY) > 0.0001 || Math.abs(velX) > 0.0001) {
                    group.rotation.y += velY * dt * 60;
                    group.rotation.x = clamp(group.rotation.x + velX * dt * 60, -0.6, 0.8);
                    velY *= Math.exp(-dt * 3.4);
                    velX *= Math.exp(-dt * 3.4);
                }
                if (autoSpin && !projecting) group.rotation.y += 0.21 * dt;
                if (spinRemaining > 0) {
                    const step = Math.min(spinRemaining, 6.5 * dt);
                    group.rotation.y += step;
                    spinRemaining -= step;
                }
                if (projecting && settleToLens && spinRemaining === 0) {
                    const delta = Math.atan2(Math.sin(0.62 - group.rotation.y), Math.cos(0.62 - group.rotation.y));
                    group.rotation.y += delta * Math.min(1, 3.6 * dt);
                }
                if (!projecting && spinResumeAt > 0 && now >= spinResumeAt) {
                    spinResumeAt = 0;
                    if (!reduceMotion) autoSpin = true;
                }
            }

            /* 卷轴：放映时转动 + 轻拨后的角动量衰减 */
            const fps = speeds[fpsIndex];
            for (let i = 0; i < reels.length; i += 1) {
                const reel = reels[i];
                const dir = i === 0 ? 1 : -1;
                const target = (projecting && !reduceMotion) ? dir * 3.4 * (fps / 24) : 0;
                reel.velocity = damp(reel.velocity, target, 2.6, dt);
                if (!projecting) reel.velocity *= Math.exp(-dt * 1.1);
                reel.object.rotation[reel.axis] += reel.velocity * dt;
            }

            if (switchNode) switchNode.rotation.x = damp(switchNode.rotation.x, switchBase + (projecting ? 0.38 : 0), 9, dt);
            if (dialSpeedState) dialSpeedState.node.rotation[dialSpeedState.axis] = damp(dialSpeedState.node.rotation[dialSpeedState.axis], dialSpeedState.target, 8, dt);
            if (dialModeState) dialModeState.node.rotation[dialModeState.axis] = damp(dialModeState.node.rotation[dialModeState.axis], dialModeState.target, 8, dt);

            focusPulse = Math.max(0, focusPulse - dt * 2.2);
            if (focusNode && focusBasePos) {
                focusNode.position[focusAxis] = focusBasePos[focusAxis] + Math.sin(focusPulse * Math.PI) * focusAmp;
            }

            if (projecting && !reduceMotion) {
                const interval = 4.8 * (24 / fps);
                if (simTime - lastSlideAt > interval) {
                    advanceSlide();
                }
            }

            group.position.y = reduceMotion ? 0 : Math.sin(simTime * 1.2) * 0.06 + (projecting ? Math.sin(simTime * 17) * 0.003 : 0);
            group.position.x = damp(group.position.x, projecting ? -0.68 : -0.3, 4.2, dt);
            contactShadow.position.x = group.position.x + 0.06;
            lightPool.position.x = group.position.x + 0.06;
            const shadowScale = 1 - (reduceMotion ? 0 : Math.sin(simTime * 1.2) * 0.035);
            contactShadow.scale.set(2.55 * shadowScale, 0.5 * shadowScale, 1);
        }

        projectMix = reduceMotion ? (projecting ? 1 : 0) : damp(projectMix, projecting ? 1 : 0, 4.6, dt);
        const effectsOn = projectMix > 0.012;
        screenGroup.visible = effectsOn;
        beam.visible = effectsOn;
        beamCore.visible = effectsOn;
        flare.visible = effectsOn;
        streak.visible = effectsOn;
        dust.visible = effectsOn;

        exposureBoost = damp(exposureBoost, 0, 3.4, dt);
        renderer.toneMappingExposure = baseExposure + exposureBoost;

        lightPoolMaterial.opacity = projectMix * (0.42 + Math.sin(simTime * 2.2) * 0.03);

        if (effectsOn) {
            screenMaterial.opacity = projectMix;
            backMaterial.opacity = projectMix;
            tapeMaterial.opacity = projectMix;

            slidePulse = Math.max(0, slidePulse - dt * 2.6);
            const cardScale = 0.72 + projectMix * 0.28 + slidePulse * 0.05;
            screenGroup.scale.setScalar(cardScale);
            screenGroup.position.y = 0.58 + (reduceMotion ? 0 : Math.sin(simTime * 1.4) * 0.03);

            /* 快门微闪（24fps 双叶快门 48Hz 的极轻呼吸） */
            const shutter = reduceMotion ? 0 : Math.pow(Math.max(0, Math.sin(simTime * Math.PI * 48)), 10);
            const breathe = 0.94 + Math.sin(simTime * 6.2) * 0.06;

            beamMaterial.uniforms.uTime.value = simTime;
            beamMaterial.uniforms.uOpacity.value = projectMix * 0.34 * breathe;
            beamMaterial.uniforms.uFlicker.value = shutter;

            coreMaterial.uniforms.uTime.value = simTime + 1.7;
            coreMaterial.uniforms.uOpacity.value = projectMix * 0.16 * breathe;
            coreMaterial.uniforms.uFlicker.value = shutter;

            dustMaterial.opacity = projectMix * (0.5 + Math.sin(simTime * 1.9) * 0.08);
            dust.rotation.y = reduceMotion ? 0 : Math.sin(simTime * 0.24) * 0.09;
            dust.position.x = reduceMotion ? 0 : Math.sin(simTime * 0.31) * 0.05;
            dust.position.y = reduceMotion ? 0 : Math.sin(simTime * 0.23 + 1.1) * 0.04;

            if (focusNode) focusNode.getWorldPosition(lensPosition);
            else lensPosition.set(-0.2, 0.2, 0.5);

            alignBeam(beam, lensPosition, screenGroup.position, 1);
            alignBeam(beamCore, lensPosition, screenGroup.position, 0.42);

            flare.position.copy(lensPosition);
            const flareScale = 0.42 + Math.sin(simTime * 5.4) * 0.03;
            flare.scale.set(flareScale, flareScale, 1);
            flareMaterial.opacity = projectMix * (0.8 + Math.sin(simTime * 5.2) * 0.06);

            streak.position.copy(lensPosition);
            streakMaterial.opacity = projectMix * (0.5 + Math.sin(simTime * 5.2 + 0.8) * 0.05);

            lensLight.position.copy(lensPosition);
            lensLight.intensity = projectMix * 1.5;
        } else {
            lensLight.intensity = 0;
        }

        renderer.render(scene, camera);
    }

    updateLoopState();
}
