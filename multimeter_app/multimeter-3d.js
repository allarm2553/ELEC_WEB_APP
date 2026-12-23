/* =========================================================================
   MULTIMETER INTERACTIVE LAB — DUAL 3D STUDIO ENGINE (Three.js)
   1) Analog Multimeter 3D (Sanwa YX-360TRF Style)
   2) Digital Multimeter 3D (Fluke 87-V True RMS Style)
   Optimized for Retina Macs: baked shadows, paused when hidden/inactive.
   ========================================================================= */
(function () {
  'use strict';

  const VIEW_MODES = { analog: '3d', digital: '3d' };
  const ENGINES = { analog: null, digital: null };

  function roundRect(ctx, x, y, w, h, r) {
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.arcTo(x + w, y, x + w, y + h, r);
    ctx.arcTo(x + w, y + h, x, y + h, r);
    ctx.arcTo(x, y + h, x, y, r);
    ctx.arcTo(x, y, x + w, y, r);
    ctx.closePath();
  }

  function createBtnTex(label, bg, fg) {
    const c = document.createElement('canvas');
    c.width = 256;
    c.height = 128;
    const g = c.getContext('2d');
    g.fillStyle = bg;
    g.fillRect(0, 0, 256, 128);
    g.fillStyle = fg;
    g.font = label.length > 6 ? '800 36px Outfit, sans-serif' : '800 44px Outfit, sans-serif';
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    g.fillText(label, 128, 66);
    const tex = new THREE.CanvasTexture(c);
    tex.anisotropy = 4;
    return tex;
  }

  /* =======================================================================
     SHARED 3D STAGE BOOTSTRAPPER (Lightweight, Baked Shadows, Smart Wheel)
     ======================================================================= */
  function createStudioEngine(key, hostId, tooltipId, camPresets) {
    const host = document.getElementById(hostId);
    if (!host || typeof THREE === 'undefined' || typeof THREE.OrbitControls === 'undefined') {
      return null;
    }

    const w = host.clientWidth || 620;
    const h = host.clientHeight || 640;

    const scene = new THREE.Scene();
    scene.fog = new THREE.FogExp2(0x080e1a, 0.025);

    const camera = new THREE.PerspectiveCamera(35, w / h, 0.1, 100);
    camera.position.set(...camPresets.iso.pos);

    const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, powerPreference: 'default' });
    renderer.setSize(w, h);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.5));
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    renderer.shadowMap.autoUpdate = false;
    renderer.shadowMap.needsUpdate = true;
    renderer.outputEncoding = THREE.sRGBEncoding;
    host.appendChild(renderer.domElement);

    const controls = new THREE.OrbitControls(camera, renderer.domElement);
    controls.target.set(...camPresets.iso.target);
    controls.enableDamping = true;
    controls.dampingFactor = 0.08;
    controls.minDistance = 4.5;
    controls.maxDistance = 20.0;
    controls.maxPolarAngle = Math.PI / 2 - 0.03;
    controls.update();

    // Balanced Studio Lighting
    scene.add(new THREE.AmbientLight(0xdbeafe, 0.56));
    const keyLight = new THREE.DirectionalLight(0xffffff, 0.72);
    keyLight.position.set(5, 11, 9);
    keyLight.castShadow = true;
    keyLight.shadow.mapSize.width = 1024;
    keyLight.shadow.mapSize.height = 1024;
    keyLight.shadow.camera.near = 1;
    keyLight.shadow.camera.far = 30;
    keyLight.shadow.camera.left = -8;
    keyLight.shadow.camera.right = 8;
    keyLight.shadow.camera.top = 10;
    keyLight.shadow.camera.bottom = -6;
    scene.add(keyLight);

    const fillLight = new THREE.DirectionalLight(0x7dd3fc, 0.42);
    fillLight.position.set(-7, 6, 7);
    scene.add(fillLight);

    const rimLight = new THREE.DirectionalLight(0x38bdf8, 0.30);
    rimLight.position.set(0, 7, -8);
    scene.add(rimLight);

    // Lab Bench Grid Floor
    const floor = new THREE.Mesh(
      new THREE.PlaneGeometry(45, 45),
      new THREE.MeshStandardMaterial({ color: 0x0b1424, roughness: 0.85, metalness: 0.12 })
    );
    floor.rotation.x = -Math.PI / 2;
    floor.receiveShadow = true;
    scene.add(floor);

    const grid = new THREE.GridHelper(28, 28, 0x0ea5e9, 0x1e3a5f);
    grid.position.y = 0.005;
    grid.material.opacity = 0.42;
    grid.material.transparent = true;
    scene.add(grid);

    const engine = {
      key,
      host,
      tooltipId,
      camPresets,
      scene,
      camera,
      renderer,
      controls,
      raycaster: new THREE.Raycaster(),
      mouse: new THREE.Vector2(),
      interactables: [],
      probesAttached: true,
      probeGroup: null,
      camTween: null,
      pointerDownPos: { x: 0, y: 0 },
      lastWheelTime: 0,
      lastTexUpdate: 0,
      onUpdate: null
    };

    const domEl = renderer.domElement;

    function getHit(clientX, clientY) {
      const rect = domEl.getBoundingClientRect();
      engine.mouse.x = ((clientX - rect.left) / rect.width) * 2 - 1;
      engine.mouse.y = -((clientY - rect.top) / rect.height) * 2 + 1;
      engine.raycaster.setFromCamera(engine.mouse, camera);
      const hits = engine.raycaster.intersectObjects(engine.interactables, false);
      return hits.length > 0 ? hits[0].object : null;
    }

    function showTip(data, clientX, clientY) {
      const tip = document.getElementById(tooltipId);
      const stage = host.parentElement;
      if (!tip || !stage) return;
      const rect = stage.getBoundingClientRect();
      let x = clientX - rect.left + 14;
      let y = clientY - rect.top - 10;
      if (x + 270 > rect.width) x = clientX - rect.left - 275;
      if (y + 105 > rect.height) y = rect.height - 110;
      if (y < 10) y = 10;
      tip.style.left = x + 'px';
      tip.style.top = y + 'px';
      tip.innerHTML = `
        <div class="meter-3d-tooltip-title">${data.title}</div>
        <div>${data.desc}</div>
        ${data.hint ? `<div class="meter-3d-tooltip-hint">💡 ${data.hint}</div>` : ''}
      `;
      tip.classList.add('visible');
    }

    function hideTip() {
      const tip = document.getElementById(tooltipId);
      if (tip) tip.classList.remove('visible');
    }

    domEl.addEventListener('pointermove', (e) => {
      const hit = getHit(e.clientX, e.clientY);
      if (hit && hit.userData) {
        const isCtrl = hit.userData.kind === 'knob' || hit.userData.kind === 'button';
        controls.enableZoom = !isCtrl;
        host.classList.toggle('hover-knob', hit.userData.kind === 'knob');
        host.classList.toggle('hover-control', hit.userData.kind !== 'knob');
        showTip(hit.userData, e.clientX, e.clientY);
      } else {
        controls.enableZoom = true;
        host.classList.remove('hover-knob', 'hover-control');
        hideTip();
      }
    });

    domEl.addEventListener('pointerdown', (e) => {
      engine.pointerDownPos = { x: e.clientX, y: e.clientY };
      engine.camTween = null;
    });

    domEl.addEventListener('pointerup', (e) => {
      if (Math.hypot(e.clientX - engine.pointerDownPos.x, e.clientY - engine.pointerDownPos.y) > 6) return;
      const hit = getHit(e.clientX, e.clientY);
      if (hit && hit.userData && typeof hit.userData.onClick === 'function') {
        hit.userData.onClick();
      }
    });

    domEl.addEventListener('wheel', (e) => {
      const hit = getHit(e.clientX, e.clientY);
      if (hit && hit.userData && (hit.userData.kind === 'knob' || hit.userData.kind === 'button')) {
        e.preventDefault();
        e.stopPropagation();
        e.stopImmediatePropagation();
        controls.enableZoom = false;
        const now = performance.now();
        if (now - engine.lastWheelTime < 55) return;
        engine.lastWheelTime = now;
        const dir = e.deltaY < 0 ? 1 : -1;
        if (typeof hit.userData.onScroll === 'function') hit.userData.onScroll(dir);
      } else {
        controls.enableZoom = true;
      }
    }, { passive: false, capture: true });

    domEl.addEventListener('pointerleave', () => {
      hideTip();
      controls.enableZoom = true;
    });

    function resize() {
      if (VIEW_MODES[key] !== '3d') return;
      if (host.clientWidth === 0 || host.clientHeight === 0) return;
      camera.aspect = host.clientWidth / host.clientHeight;
      camera.updateProjectionMatrix();
      renderer.setSize(host.clientWidth, host.clientHeight);
    }
    engine.resize = resize;
    window.addEventListener('resize', resize);

    function animate(now) {
      requestAnimationFrame(animate);
      if (document.hidden || VIEW_MODES[key] !== '3d') return;
      if (typeof currentMeterTab !== 'undefined' && currentMeterTab !== key) return;

      if (engine.camTween) {
        camera.position.lerp(engine.camTween.pos, 0.12);
        controls.target.lerp(engine.camTween.target, 0.12);
        if (camera.position.distanceTo(engine.camTween.pos) < 0.03 &&
            controls.target.distanceTo(engine.camTween.target) < 0.03) {
          engine.camTween = null;
        }
      }

      if (!now || now - engine.lastTexUpdate >= 55) {
        if (typeof engine.onUpdate === 'function') engine.onUpdate();
        engine.lastTexUpdate = now || 0;
      }

      controls.update();
      renderer.render(scene, camera);
    }
    requestAnimationFrame(animate);

    return engine;
  }

  /* =======================================================================
     1. BUILD ANALOG MULTIMETER 3D (SANWA YX-360TRF STYLE)
     ======================================================================= */
  function createAnalogFrontTexture() {
    const c = document.createElement('canvas');
    c.width = 1024;
    c.height = 1536;
    const g = c.getContext('2d');

    // Matte Dark Charcoal Sanwa Faceplate
    const grad = g.createLinearGradient(0, 0, 0, c.height);
    grad.addColorStop(0, '#232934');
    grad.addColorStop(1, '#151921');
    g.fillStyle = grad;
    g.fillRect(0, 0, c.width, c.height);

    // Subtle silver outer trim
    g.strokeStyle = '#475569';
    g.lineWidth = 8;
    roundRect(g, 18, 18, c.width - 36, c.height - 36, 36);
    g.stroke();

    // Brand Header
    g.fillStyle = '#e11d48';
    g.font = '800 52px Outfit, sans-serif';
    g.textAlign = 'left';
    g.fillText('SANWA', 64, 92);

    g.fillStyle = '#cbd5e1';
    g.font = '700 32px "JetBrains Mono", monospace';
    g.textAlign = 'right';
    g.fillText('YX-360TRF', c.width - 64, 90);

    // Rotary Dial Markings (Center at x = 440, y = 1010)
    const cx = 440;
    const cy = 1010;
    const rOuter = 260;

    // Color-coded sector arcs around the rotary switch
    function drawArcSector(startDeg, endDeg, color) {
      g.beginPath();
      g.strokeStyle = color;
      g.lineWidth = 14;
      g.arc(cx, cy, rOuter - 48, (startDeg - 90) * Math.PI / 180, (endDeg - 90) * Math.PI / 180);
      g.stroke();
    }
    drawArcSector(-154, -62, '#38bdf8'); // DC V
    drawArcSector(-52, 4, '#ef4444');    // AC V
    drawArcSector(14, 86, '#10b981');    // OHMS
    drawArcSector(96, 154, '#facc15');   // DC mA

    // Section Category Titles
    g.font = '800 24px "JetBrains Mono", monospace';
    g.textAlign = 'center';
    g.fillStyle = '#60a5fa'; g.fillText('DC V', cx - 220, cy - 195);
    g.fillStyle = '#f87171'; g.fillText('AC V', cx - 35, cy - 275);
    g.fillStyle = '#34d399'; g.fillText('Ω (OHMS)', cx + 215, cy - 110);
    g.fillStyle = '#facc15'; g.fillText('DC mA', cx + 190, cy + 225);

    // Draw all 19 DIAL_RANGES labels
    if (typeof DIAL_RANGES !== 'undefined') {
      g.font = '700 22px "JetBrains Mono", monospace';
      DIAL_RANGES.forEach((r) => {
        const rad = (r.angle - 90) * Math.PI / 180;
        const x = cx + (rOuter - 12) * Math.cos(rad);
        const y = cy + (rOuter - 12) * Math.sin(rad);
        const colorMap = { dcv: '#93c5fd', acv: '#fca5a5', ohms: '#6ee7b7', dca: '#fde047' };
        g.fillStyle = colorMap[r.color] || '#f8fafc';
        g.fillText(r.display, x, y + 7);
      });
    }

    // 0-Ω ADJ Label (Right side)
    g.fillStyle = '#34d399';
    g.font = '800 24px "JetBrains Mono", monospace';
    g.textAlign = 'center';
    g.fillText('0-Ω ADJ', 855, 865);

    // Probe Jacks Labels (Bottom)
    g.fillStyle = '#94a3b8';
    g.font = '800 28px "JetBrains Mono", monospace';
    g.fillText('− COM', 270, 1455);
    g.fillStyle = '#f87171';
    g.fillText('+ (V·Ω·mA)', 720, 1455);

    const tex = new THREE.CanvasTexture(c);
    tex.anisotropy = 8;
    return tex;
  }

  function initAnalog3D() {
    if (ENGINES.analog) return;
    const camPresets = {
      iso:   { pos: [3.2, 6.2, 11.4], target: [0.0, 4.1, 0.3] },
      front: { pos: [0.0, 4.3, 12.2], target: [0.0, 4.2, 0.3] },
      face:  { pos: [0.0, 6.1, 6.6],  target: [0.0, 5.75, 0.9] },
      dial:  { pos: [0.1, 3.0, 7.2],  target: [0.1, 2.7, 0.9] }
    };

    const eng = createStudioEngine('analog', 'analog-3d-host', 'analog-3d-tooltip', camPresets);
    if (!eng) {
      setMeterViewMode('analog', '2d');
      return;
    }
    ENGINES.analog = eng;

    const root = new THREE.Group();
    // Tilt the multimeter slightly backward like resting on its lab kickstand
    root.position.set(0, 4.35, 0);
    root.rotation.x = -0.22;
    eng.scene.add(root);

    const W = 5.4, H = 8.1, D = 1.55;
    const frontZ = D / 2 + 0.015;
    const uv2local = (u, v, zOff = 0) => new THREE.Vector3((u - 0.5) * W, (0.5 - v) * H, frontZ + zOff);

    // Protective dark case
    const caseMesh = new THREE.Mesh(
      new THREE.BoxGeometry(W, H, D),
      new THREE.MeshStandardMaterial({ color: 0x1e2430, roughness: 0.52, metalness: 0.15 })
    );
    caseMesh.castShadow = true;
    caseMesh.receiveShadow = true;
    root.add(caseMesh);

    // Rear Kickstand
    const stand = new THREE.Mesh(
      new THREE.BoxGeometry(2.8, 3.6, 0.18),
      new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.7 })
    );
    stand.position.set(0, -1.6, -D / 2 - 0.75);
    stand.rotation.x = 0.42;
    stand.castShadow = true;
    root.add(stand);

    // Front Silkscreen Faceplate
    const facePlate = new THREE.Mesh(
      new THREE.PlaneGeometry(W - 0.12, H - 0.12),
      new THREE.MeshStandardMaterial({ map: createAnalogFrontTexture(), roughness: 0.48, metalness: 0.08 })
    );
    facePlate.position.z = frontZ;
    root.add(facePlate);

    // Recessed Analog Meter Window Frame + Live CanvasTexture from #meter-canvas
    const frameW = W * 0.86, frameH = H * 0.34;
    const bezel = new THREE.Mesh(
      new THREE.BoxGeometry(frameW + 0.16, frameH + 0.16, 0.14),
      new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.35, metalness: 0.3 })
    );
    bezel.position.copy(uv2local(0.5, 0.27, 0.05));
    root.add(bezel);

    const srcCanvas = document.getElementById('meter-canvas');
    const dialTex = new THREE.CanvasTexture(srcCanvas);
    dialTex.minFilter = THREE.LinearFilter;
    dialTex.magFilter = THREE.LinearFilter;
    dialTex.anisotropy = 8;

    const meterScreen = new THREE.Mesh(
      new THREE.PlaneGeometry(frameW, frameH),
      new THREE.MeshBasicMaterial({ map: dialTex })
    );
    meterScreen.position.copy(uv2local(0.5, 0.27, 0.125));
    meterScreen.userData = {
      kind: 'screen',
      title: 'หน้าปัดเข็มสเกลกระจก (Mirror Scale)',
      desc: 'สเกลเขียว (Ω) อ่านจากขวาไปซ้าย • สเกลน้ำเงิน (DC V,A) และสเกลแดง (AC V) อ่านจากซ้ายไปขวา',
      hint: 'คลิกเพื่อซูมดูเข็มและสเกลชัดๆ',
      onClick: () => setMeterCam('analog', 'face')
    };
    root.add(meterScreen);
    eng.interactables.push(meterScreen);

    // 3D Rotary Range Selector Knob (centered at u = 440/1024 = 0.43, v = 1010/1536 = 0.657)
    const dialGroup = new THREE.Group();
    dialGroup.position.copy(uv2local(0.43, 0.657, 0.02));
    root.add(dialGroup);

    const dialRot = new THREE.Group();
    dialGroup.add(dialRot);

    const dialBase = new THREE.Mesh(
      new THREE.CylinderGeometry(0.86, 0.94, 0.26, 36),
      new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.38, metalness: 0.28 })
    );
    dialBase.rotation.x = Math.PI / 2;
    dialBase.position.z = 0.13;
    dialBase.castShadow = true;
    dialRot.add(dialBase);

    // Central raised thumb bar + red pointer tip
    const thumbBar = new THREE.Mesh(
      new THREE.BoxGeometry(0.28, 1.56, 0.28),
      new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.32, metalness: 0.3 })
    );
    thumbBar.position.z = 0.28;
    thumbBar.castShadow = true;
    dialRot.add(thumbBar);

    const redPointer = new THREE.Mesh(
      new THREE.BoxGeometry(0.11, 0.48, 0.08),
      new THREE.MeshStandardMaterial({ color: 0xf43f5e, emissive: 0xe11d48, emissiveIntensity: 0.4 })
    );
    redPointer.position.set(0, 0.56, 0.41);
    dialRot.add(redPointer);

    const dialHit = new THREE.Mesh(
      new THREE.CylinderGeometry(1.15, 1.15, 0.55, 20),
      new THREE.MeshBasicMaterial({ visible: false })
    );
    dialHit.rotation.x = Math.PI / 2;
    dialHit.position.z = 0.22;
    dialHit.userData = {
      kind: 'knob',
      title: 'ปุ่มหมุนเลือกย่านวัด (Rotary Range Switch)',
      desc: 'เลือกย่านวัด DC V, AC V, Ω (x1 ถึง x10k) และ DC mA ทั้งหมด 19 ย่านวัด',
      hint: 'Scroll ขึ้น/ลง = หมุนเปลี่ยนย่านวัด • คลิก = ขยับย่านถัดไป',
      onScroll: (dir) => {
        if (typeof DIAL_RANGES === 'undefined' || typeof selectRange !== 'function') return;
        const next = Math.max(0, Math.min(DIAL_RANGES.length - 1, state.selectedRangeIndex + dir));
        if (next !== state.selectedRangeIndex) selectRange(next);
      },
      onClick: () => {
        if (typeof DIAL_RANGES === 'undefined' || typeof selectRange !== 'function') return;
        selectRange((state.selectedRangeIndex + 1) % DIAL_RANGES.length);
      }
    };
    dialGroup.add(dialHit);
    eng.interactables.push(dialHit);

    // 3D 0-Ω ADJ Thumbwheel Knob (u = 0.835, v = 0.625)
    const adjGroup = new THREE.Group();
    adjGroup.position.copy(uv2local(0.835, 0.625, 0.02));
    root.add(adjGroup);

    const adjRot = new THREE.Group();
    adjGroup.add(adjRot);

    const adjCyl = new THREE.Mesh(
      new THREE.CylinderGeometry(0.38, 0.42, 0.30, 24),
      new THREE.MeshStandardMaterial({ color: 0x065f46, roughness: 0.4, metalness: 0.2 })
    );
    adjCyl.rotation.x = Math.PI / 2;
    adjCyl.position.z = 0.15;
    adjCyl.castShadow = true;
    adjRot.add(adjCyl);

    const adjNotch = new THREE.Mesh(
      new THREE.BoxGeometry(0.06, 0.24, 0.06),
      new THREE.MeshStandardMaterial({ color: 0x6ee7b7, emissive: 0x10b981, emissiveIntensity: 0.4 })
    );
    adjNotch.position.set(0, 0.12, 0.30);
    adjRot.add(adjNotch);

    const adjHit = new THREE.Mesh(
      new THREE.CylinderGeometry(0.48, 0.48, 0.45, 16),
      new THREE.MeshBasicMaterial({ visible: false })
    );
    adjHit.rotation.x = Math.PI / 2;
    adjHit.position.z = 0.18;
    adjHit.userData = {
      kind: 'knob',
      title: 'ปุ่มปรับศูนย์โอห์ม (0-Ω ADJ)',
      desc: 'ใช้ปรับเข็มให้ชี้ตรงเลข 0 Ω พอดีเมื่อช็อตปลายสายวัดในย่านวัดความต้านทาน',
      hint: 'Scroll = ปรับศูนย์โอห์ม • คลิก = รีเซ็ต 0.0%',
      onScroll: (dir) => {
        if (typeof state === 'undefined') return;
        state.ohmOffsetPct = Math.max(-15, Math.min(15, +(state.ohmOffsetPct + dir * 1.5).toFixed(1)));
        const disp = document.getElementById('adj-value-display');
        if (disp) disp.innerText = `${state.ohmOffsetPct.toFixed(1)}% Offset`;
        if (typeof calculateTargetNeedle === 'function') calculateTargetNeedle();
        if (typeof playClickTone === 'function') playClickTone();
      },
      onClick: () => {
        if (typeof state === 'undefined') return;
        state.ohmOffsetPct = 0.0;
        const disp = document.getElementById('adj-value-display');
        if (disp) disp.innerText = '0.0% Offset';
        if (typeof calculateTargetNeedle === 'function') calculateTargetNeedle();
      }
    };
    adjGroup.add(adjHit);
    eng.interactables.push(adjHit);

    // 3D Banana Jacks (COM black, + red)
    addBananaJack(root, uv2local(0.265, 0.895, 0.02), 0x111827, 'ช่องเสียบสายดำ (− COM)', 'ขั้วร่วมกราวด์สำหรับเสียบสายวัดสีดำ', eng);
    addBananaJack(root, uv2local(0.705, 0.895, 0.02), 0xdc2626, 'ช่องเสียบสายแดง (+ V·Ω·mA)', 'ขั้วบวกสำหรับเสียบสายวัดสีแดงวัดแรงดัน ความต้านทาน และกระแส', eng);

    // Toggleable 3D Test Probe Cables
    eng.probeGroup = new THREE.Group();
    root.add(eng.probeGroup);
    addTestLead(eng.probeGroup, uv2local(0.265, 0.895, 0.16), 0x1e242c, -1.1);
    addTestLead(eng.probeGroup, uv2local(0.705, 0.895, 0.16), 0xdc2626, 1.1);

    // Sync Live Texture & Knob Angles
    eng.onUpdate = () => {
      dialTex.needsUpdate = true;
      if (typeof DIAL_RANGES !== 'undefined' && typeof state !== 'undefined') {
        const r = DIAL_RANGES[state.selectedRangeIndex];
        if (r) {
          const targetRad = -r.angle * (Math.PI / 180);
          dialRot.rotation.z += (targetRad - dialRot.rotation.z) * 0.35;
        }
        adjRot.rotation.z = -(state.ohmOffsetPct / 15) * 1.4;
      }
    };
  }

  /* =======================================================================
     2. BUILD DIGITAL MULTIMETER 3D (FLUKE 87-V TRUE RMS STYLE)
     ======================================================================= */
  function createDigitalFrontTexture() {
    const c = document.createElement('canvas');
    c.width = 1024;
    c.height = 1660;
    const g = c.getContext('2d');

    // Dark Slate Fluke Inner Faceplate
    const grad = g.createLinearGradient(0, 0, 0, c.height);
    grad.addColorStop(0, '#263040');
    grad.addColorStop(1, '#151c27');
    g.fillStyle = grad;
    g.fillRect(0, 0, c.width, c.height);

    // Brand Header
    g.fillStyle = '#f59e0b';
    g.font = '900 54px Outfit, sans-serif';
    g.textAlign = 'left';
    g.fillText('FLUKE', 66, 92);

    g.fillStyle = '#e2e8f0';
    g.font = '800 38px "JetBrains Mono", monospace';
    g.fillText('87-V', 260, 90);

    g.fillStyle = '#94a3b8';
    g.font = '700 22px "JetBrains Mono", monospace';
    g.textAlign = 'right';
    g.fillText('TRUE RMS MULTIMETER', c.width - 66, 86);

    // Rotary Dial Markings (center x = 512, y = 1055)
    const cx = 512;
    const cy = 1055;
    const r = 250;

    // Subtle dial ring
    g.beginPath();
    g.strokeStyle = 'rgba(245, 158, 11, 0.35)';
    g.lineWidth = 5;
    g.arc(cx, cy, r - 48, 0, Math.PI * 2);
    g.stroke();

    if (typeof DMM_FUNCTIONS !== 'undefined') {
      g.font = '800 28px "JetBrains Mono", monospace';
      g.textAlign = 'center';
      DMM_FUNCTIONS.forEach((fn) => {
        const rad = (fn.angle - 90) * Math.PI / 180;
        const x = cx + r * Math.cos(rad);
        const y = cy + r * Math.sin(rad);
        g.fillStyle = fn.id === 'off' ? '#94a3b8' : (fn.id === '10a' || fn.id === 'ma' ? '#fca5a5' : '#fde68a');
        g.fillText(fn.label, x, y + 8);
      });
    }

    // Bottom 4 Jack Labels
    g.font = '800 26px "JetBrains Mono", monospace';
    g.textAlign = 'center';
    g.fillStyle = '#f87171'; g.fillText('10A', 175, 1568);
    g.fillStyle = '#fb923c'; g.fillText('mA µA', 395, 1568);
    g.fillStyle = '#cbd5e1'; g.fillText('COM', 625, 1568);
    g.fillStyle = '#facc15'; g.fillText('V Ω Hz', 845, 1568);

    g.font = '600 17px "JetBrains Mono", monospace';
    g.fillStyle = '#94a3b8';
    g.fillText('CAT III 1000V  •  CAT IV 600V  •  FUSED', 512, 1620);

    const tex = new THREE.CanvasTexture(c);
    tex.anisotropy = 8;
    return tex;
  }

  function initDigital3D() {
    if (ENGINES.digital) return;
    const camPresets = {
      iso:   { pos: [3.2, 6.2, 11.8], target: [0.0, 4.2, 0.3] },
      front: { pos: [0.0, 4.4, 12.6], target: [0.0, 4.3, 0.3] },
      lcd:   { pos: [0.0, 6.5, 6.4],  target: [0.0, 6.3, 0.9] },
      dial:  { pos: [0.0, 3.2, 7.6],  target: [0.0, 3.0, 0.9] }
    };

    const eng = createStudioEngine('digital', 'digital-3d-host', 'digital-3d-tooltip', camPresets);
    if (!eng) {
      setMeterViewMode('digital', '2d');
      return;
    }
    ENGINES.digital = eng;

    const root = new THREE.Group();
    root.position.set(0, 4.5, 0);
    root.rotation.x = -0.22;
    eng.scene.add(root);

    const W = 5.1, H = 8.4, D = 1.65;
    const frontZ = D / 2 + 0.015;
    const uv2local = (u, v, zOff = 0) => new THREE.Vector3((u - 0.5) * W, (0.5 - v) * H, frontZ + zOff);

    // Iconic Fluke Yellow Protective Rubber Holster (outer wrap)
    const holsterMat = new THREE.MeshStandardMaterial({ color: 0xf59e0b, roughness: 0.62, metalness: 0.05 });
    const holster = new THREE.Mesh(new THREE.BoxGeometry(W + 0.34, H + 0.34, D - 0.12), holsterMat);
    holster.position.z = -0.04;
    holster.castShadow = true;
    holster.receiveShadow = true;
    root.add(holster);

    // Dark Slate Inner Body
    const body = new THREE.Mesh(
      new THREE.BoxGeometry(W, H, D),
      new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.48, metalness: 0.18 })
    );
    body.castShadow = true;
    root.add(body);

    // Rear Tilt Stand
    const stand = new THREE.Mesh(
      new THREE.BoxGeometry(2.6, 3.8, 0.18),
      new THREE.MeshStandardMaterial({ color: 0xd97706, roughness: 0.65 })
    );
    stand.position.set(0, -1.7, -D / 2 - 0.78);
    stand.rotation.x = 0.42;
    stand.castShadow = true;
    root.add(stand);

    // Front Faceplate
    const facePlate = new THREE.Mesh(
      new THREE.PlaneGeometry(W - 0.1, H - 0.1),
      new THREE.MeshStandardMaterial({ map: createDigitalFrontTexture(), roughness: 0.48, metalness: 0.08 })
    );
    facePlate.position.z = frontZ;
    root.add(facePlate);

    // Live Digital LCD CanvasTexture (640 x 320)
    const lcdCanvas = document.createElement('canvas');
    lcdCanvas.width = 640;
    lcdCanvas.height = 320;
    const lcdCtx = lcdCanvas.getContext('2d');
    const lcdTex = new THREE.CanvasTexture(lcdCanvas);
    lcdTex.minFilter = THREE.LinearFilter;
    lcdTex.magFilter = THREE.LinearFilter;
    lcdTex.anisotropy = 8;

    const lcdW = W * 0.84, lcdH = H * 0.255;
    const lcdBezel = new THREE.Mesh(
      new THREE.BoxGeometry(lcdW + 0.16, lcdH + 0.16, 0.12),
      new THREE.MeshStandardMaterial({ color: 0x090f1a, roughness: 0.35 })
    );
    lcdBezel.position.copy(uv2local(0.5, 0.215, 0.04));
    root.add(lcdBezel);

    const lcdMesh = new THREE.Mesh(
      new THREE.PlaneGeometry(lcdW, lcdH),
      new THREE.MeshBasicMaterial({ map: lcdTex })
    );
    lcdMesh.position.copy(uv2local(0.5, 0.215, 0.105));
    lcdMesh.userData = {
      kind: 'screen',
      title: 'หน้าจอ LCD ดิจิทัล True RMS',
      desc: 'แสดงตัวเลขดิจิทัลความละเอียดสูง สถานะ AUTO/HOLD/REL/MIN-MAX และแถบ Bargraph 40 ช่อง',
      hint: 'คลิกเพื่อซูมดูจอ LCD ชัดๆ',
      onClick: () => setMeterCam('digital', 'lcd')
    };
    root.add(lcdMesh);
    eng.interactables.push(lcdMesh);

    // 6 Interactive 3D Push Buttons (2 rows x 3 cols)
    const dmmBtns = [
      { label: 'SELECT', u: 0.22, v: 0.39, bg: '#facc15', fg: '#1e293b', title: 'ปุ่ม SELECT (สีเหลือง)', desc: 'สลับฟังก์ชันรอง เช่น DC/AC หรือ Ω / เสียงบี๊บ / ไดโอด', fn: () => typeof dmmPressSelect === 'function' && dmmPressSelect() },
      { label: 'RANGE',  u: 0.50, v: 0.39, bg: '#334155', fg: '#f8fafc', title: 'ปุ่ม RANGE', desc: 'สลับโหมดปรับย่านอัตโนมัติ (AUTO) กับแบบกำหนดเอง', fn: () => typeof dmmPressRange === 'function' && dmmPressRange() },
      { label: 'HOLD',   u: 0.78, v: 0.39, bg: '#334155', fg: '#f8fafc', title: 'ปุ่ม HOLD', desc: 'ค้างตัวเลขที่วัดได้บนหน้าจอ LCD เพื่อจดบันทึกค่า', fn: () => typeof dmmPressHold === 'function' && dmmPressHold() },
      { label: 'MIN/MAX',u: 0.22, v: 0.455, bg: '#334155', fg: '#f8fafc', title: 'ปุ่ม MIN/MAX', desc: 'บันทึกค่าสูงสุดและต่ำสุดระหว่างการวัดสัญญาณ', fn: () => typeof dmmPressMinMax === 'function' && dmmPressMinMax() },
      { label: 'REL Δ',  u: 0.50, v: 0.455, bg: '#334155', fg: '#f8fafc', title: 'ปุ่ม REL Δ (หักลบค่าเริ่มต้น)', desc: 'ตั้งค่าอ้างอิงศูนย์เพื่อหักลบความต้านทานสายวัด', fn: () => typeof dmmPressRel === 'function' && dmmPressRel() },
      { label: 'LIGHT',  u: 0.78, v: 0.455, bg: '#0284c7', fg: '#ffffff', title: 'ปุ่ม LIGHT (ไฟหน้าจอ)', desc: 'เปิด/ปิดไฟ Backlight สีเขียวมรกตของหน้าจอ LCD', fn: () => typeof dmmToggleBacklight === 'function' && dmmToggleBacklight() }
    ];

    dmmBtns.forEach((b) => {
      const sideMat = new THREE.MeshStandardMaterial({ color: new THREE.Color(b.bg).multiplyScalar(0.8), roughness: 0.45 });
      const faceMat = new THREE.MeshStandardMaterial({ map: createBtnTex(b.label, b.bg, b.fg), roughness: 0.38 });
      const mesh = new THREE.Mesh(new THREE.BoxGeometry(1.18, 0.38, 0.16), [sideMat, sideMat, sideMat, sideMat, faceMat, sideMat]);
      const p = uv2local(b.u, b.v, 0.08);
      mesh.position.copy(p);
      mesh.castShadow = true;
      mesh.userData = {
        kind: 'button',
        title: b.title,
        desc: b.desc,
        hint: 'คลิกเพื่อกดปุ่ม',
        onClick: () => {
          mesh.position.z = p.z - 0.06;
          setTimeout(() => { mesh.position.z = p.z; }, 120);
          b.fn();
        }
      };
      root.add(mesh);
      eng.interactables.push(mesh);
    });

    // 3D Rotary Function Selector Knob (center u = 0.50, v = 1055/1660 = 0.636)
    const dialGroup = new THREE.Group();
    dialGroup.position.copy(uv2local(0.50, 0.636, 0.02));
    root.add(dialGroup);

    const dialRot = new THREE.Group();
    dialGroup.add(dialRot);

    const dialCyl = new THREE.Mesh(
      new THREE.CylinderGeometry(0.82, 0.90, 0.28, 36),
      new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.38, metalness: 0.25 })
    );
    dialCyl.rotation.x = Math.PI / 2;
    dialCyl.position.z = 0.14;
    dialCyl.castShadow = true;
    dialRot.add(dialCyl);

    const ridge = new THREE.Mesh(
      new THREE.BoxGeometry(0.28, 1.50, 0.26),
      new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.35 })
    );
    ridge.position.z = 0.29;
    ridge.castShadow = true;
    dialRot.add(ridge);

    const yellowPtr = new THREE.Mesh(
      new THREE.BoxGeometry(0.11, 0.45, 0.08),
      new THREE.MeshStandardMaterial({ color: 0xfacc15, emissive: 0xf59e0b, emissiveIntensity: 0.45 })
    );
    yellowPtr.position.set(0, 0.52, 0.41);
    dialRot.add(yellowPtr);

    const dialHit = new THREE.Mesh(
      new THREE.CylinderGeometry(1.12, 1.12, 0.55, 20),
      new THREE.MeshBasicMaterial({ visible: false })
    );
    dialHit.rotation.x = Math.PI / 2;
    dialHit.position.z = 0.22;
    dialHit.userData = {
      kind: 'knob',
      title: 'ปุ่มหมุนเลือกโหมดวัดดิจิทัล (Rotary Selector)',
      desc: 'เลือกย่านวัด OFF, V~, V⎓, mV⎓, Ω/Continuity/Diode, Capacitance, Hz, mA และ 10A',
      hint: 'Scroll ขึ้น/ลง = หมุนเลือกโหมด • คลิก = ขยับโหมดถัดไป',
      onScroll: (dir) => {
        if (typeof DMM_FUNCTIONS === 'undefined' || typeof dmmSelectFunction !== 'function') return;
        const next = Math.max(0, Math.min(DMM_FUNCTIONS.length - 1, dmmState.rotaryIndex + dir));
        if (next !== dmmState.rotaryIndex) dmmSelectFunction(next);
      },
      onClick: () => {
        if (typeof dmmStepNextRotary === 'function') dmmStepNextRotary();
      }
    };
    dialGroup.add(dialHit);
    eng.interactables.push(dialHit);

    // 4 Banana Jacks (10A, mA, COM, V Ω Hz)
    const jackPos = {
      '10a': uv2local(0.171, 0.892, 0.02),
      'ma':  uv2local(0.386, 0.892, 0.02),
      'com': uv2local(0.610, 0.892, 0.02),
      'v':   uv2local(0.825, 0.892, 0.02)
    };
    addBananaJack(root, jackPos['10a'], 0xdc2626, 'ช่องเสียบ 10A FUSED', 'ใช้สำหรับวัดกระแสสูงไม่เกิน 10A เท่านั้น', eng);
    addBananaJack(root, jackPos['ma'],  0xea580c, 'ช่องเสียบ mA / µA', 'ใช้สำหรับวัดกระแสต่ำไม่เกิน 400 mA', eng);
    addBananaJack(root, jackPos['com'], 0x111827, 'ช่องเสียบ COM (สีดำ)', 'ขั้วร่วม (Ground) เสียบสายสีดำเสมอ', eng);
    addBananaJack(root, jackPos['v'],   0xdc2626, 'ช่องเสียบ V · Ω · Hz (สีแดง)', 'ขั้วบวกสำหรับวัดแรงดัน ความต้านทาน ไดโอด ความจุ และความถี่', eng);

    // Toggleable 3D Test Leads (Black in COM + Red auto-switches jack!)
    eng.probeGroup = new THREE.Group();
    root.add(eng.probeGroup);
    addTestLead(eng.probeGroup, jackPos['com'].clone().add(new THREE.Vector3(0, 0, 0.14)), 0x1e242c, -0.4);

    const redLeadGroups = {
      'v':   new THREE.Group(),
      'ma':  new THREE.Group(),
      '10a': new THREE.Group()
    };
    addTestLead(redLeadGroups['v'],   jackPos['v'].clone().add(new THREE.Vector3(0, 0, 0.14)),   0xdc2626, 0.9);
    addTestLead(redLeadGroups['ma'],  jackPos['ma'].clone().add(new THREE.Vector3(0, 0, 0.14)),  0xdc2626, -0.8);
    addTestLead(redLeadGroups['10a'], jackPos['10a'].clone().add(new THREE.Vector3(0, 0, 0.14)), 0xdc2626, -1.3);
    Object.values(redLeadGroups).forEach((grp) => eng.probeGroup.add(grp));

    // Render Live Digital LCD & Sync Dial/Red Probe Jack
    eng.onUpdate = () => {
      if (typeof DMM_FUNCTIONS === 'undefined' || typeof dmmState === 'undefined') return;
      const fn = DMM_FUNCTIONS[dmmState.rotaryIndex];

      // Smooth rotary dial angle
      const targetRad = -fn.angle * (Math.PI / 180);
      dialRot.rotation.z += (targetRad - dialRot.rotation.z) * 0.35;

      // Auto-place 3D red probe cable into active jack
      const activeRed = fn.id === '10a' ? '10a' : (fn.id === 'ma' ? 'ma' : 'v');
      redLeadGroups['v'].visible = activeRed === 'v';
      redLeadGroups['ma'].visible = activeRed === 'ma';
      redLeadGroups['10a'].visible = activeRed === '10a';

      // Draw Live DMM LCD Canvas
      const Wl = 640, Hl = 320;
      if (fn.id === 'off') {
        lcdCtx.fillStyle = '#0a1219';
        lcdCtx.fillRect(0, 0, Wl, Hl);
        lcdCtx.fillStyle = 'rgba(148, 163, 184, 0.22)';
        lcdCtx.font = '700 34px "JetBrains Mono", monospace';
        lcdCtx.textAlign = 'center';
        lcdCtx.fillText('OFF', Wl / 2, Hl / 2 + 12);
        lcdTex.needsUpdate = true;
        return;
      }

      // Backlight background
      lcdCtx.fillStyle = dmmState.backlight ? '#0e3642' : '#1b2626';
      lcdCtx.fillRect(0, 0, Wl, Hl);

      // Subtle inner LCD border
      lcdCtx.strokeStyle = dmmState.backlight ? 'rgba(110, 231, 183, 0.25)' : 'rgba(255,255,255,0.08)';
      lcdCtx.lineWidth = 4;
      lcdCtx.strokeRect(8, 8, Wl - 16, Hl - 16);

      // Top Annunciators
      lcdCtx.font = '800 22px "JetBrains Mono", monospace';
      lcdCtx.textAlign = 'left';
      const activeCol = dmmState.backlight ? '#6ee7b7' : '#9ca3af';
      const dimCol = 'rgba(110, 231, 183, 0.14)';

      lcdCtx.fillStyle = dmmState.autoRange ? activeCol : dimCol; lcdCtx.fillText('AUTO', 26, 44);
      lcdCtx.fillStyle = dmmState.hold ? '#fbbf24' : dimCol;      lcdCtx.fillText('HOLD', 105, 44);
      lcdCtx.fillStyle = dmmState.relActive ? activeCol : dimCol; lcdCtx.fillText('REL Δ', 185, 44);
      lcdCtx.fillStyle = dmmState.minMaxMode !== 'OFF' ? '#fbbf24' : dimCol;
      lcdCtx.fillText(dmmState.minMaxMode !== 'OFF' ? dmmState.minMaxMode : 'MIN/MAX', 278, 44);

      const modeTxt = (document.getElementById('lcd-badge-mode') || {}).innerText || 'DC';
      lcdCtx.textAlign = 'right';
      lcdCtx.fillStyle = activeCol;
      lcdCtx.fillText(modeTxt + '  🔋', Wl - 26, 44);

      // Main Digital Digits
      const digits = (document.getElementById('dmm-main-digits') || {}).innerText || '0.000';
      const unit = (document.getElementById('dmm-main-unit') || {}).innerText || 'V';

      lcdCtx.fillStyle = dmmState.backlight ? '#a7f3d0' : '#cbd5e1';
      lcdCtx.font = '800 116px "JetBrains Mono", monospace';
      lcdCtx.textAlign = 'right';
      lcdCtx.fillText(digits, Wl - 125, 198);

      lcdCtx.fillStyle = dmmState.backlight ? '#34d399' : '#94a3b8';
      lcdCtx.font = '800 44px "JetBrains Mono", monospace';
      lcdCtx.textAlign = 'left';
      lcdCtx.fillText(unit, Wl - 110, 194);

      // 40-Segment Analog Bargraph at bottom
      const barY = 266;
      const segW = (Wl - 64) / 40;
      for (let i = 0; i < 40; i++) {
        const segEl = document.getElementById(`dmm-bar-seg-${i}`);
        const isOn = segEl && segEl.classList.contains('active');
        lcdCtx.fillStyle = isOn ? (dmmState.backlight ? '#34d399' : '#94a3b8') : 'rgba(110, 231, 183, 0.12)';
        lcdCtx.fillRect(32 + i * segW, barY, segW - 3, 24);
      }

      lcdTex.needsUpdate = true;
    };
  }

  /* =======================================================================
     SHARED 3D BANANA JACKS & CURVED TEST LEADS
     ======================================================================= */
  function addBananaJack(parent, pos, ringHex, title, desc, engine) {
    const grp = new THREE.Group();
    grp.position.copy(pos);

    const ring = new THREE.Mesh(
      new THREE.CylinderGeometry(0.28, 0.30, 0.10, 24),
      new THREE.MeshStandardMaterial({ color: ringHex, roughness: 0.35, metalness: 0.2 })
    );
    ring.rotation.x = Math.PI / 2;
    ring.position.z = 0.05;
    grp.add(ring);

    const hole = new THREE.Mesh(
      new THREE.CylinderGeometry(0.15, 0.15, 0.12, 18),
      new THREE.MeshStandardMaterial({ color: 0x05070a, roughness: 0.8 })
    );
    hole.rotation.x = Math.PI / 2;
    hole.position.z = 0.06;
    grp.add(hole);

    ring.userData = { kind: 'info', title, desc, hint: 'กดปุ่ม "สายวัด 3D" ด้านบนเพื่อเสียบ/ถอดสายวัด' };
    engine.interactables.push(ring);
    parent.add(grp);
  }

  function addTestLead(parent, startPos, colorHex, xDrift) {
    const mat = new THREE.MeshStandardMaterial({ color: colorHex, roughness: 0.55, metalness: 0.12 });
    const plug = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.16, 0.55, 18), mat);
    plug.rotation.x = Math.PI / 2;
    plug.position.set(startPos.x, startPos.y, startPos.z + 0.16);
    plug.castShadow = true;
    parent.add(plug);

    const curve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(startPos.x, startPos.y, startPos.z + 0.42),
      new THREE.Vector3(startPos.x + xDrift * 0.25, startPos.y - 0.35, startPos.z + 1.1),
      new THREE.Vector3(startPos.x + xDrift * 0.75, startPos.y - 1.25, startPos.z + 1.85),
      new THREE.Vector3(startPos.x + xDrift * 1.35, startPos.y - 1.55, startPos.z + 2.8)
    ]);
    const cable = new THREE.Mesh(new THREE.TubeGeometry(curve, 28, 0.065, 10, false), mat);
    cable.castShadow = true;
    parent.add(cable);
  }

  /* =======================================================================
     PUBLIC GLOBAL CONTROLS
     ======================================================================= */
  window.setMeterViewMode = function (which, mode) {
    VIEW_MODES[which] = mode;
    const stage = document.getElementById(`${which}-3d-stage`);
    const dev2d = document.getElementById(`${which}-2d-device`);
    const tools = document.getElementById(`${which}-3d-tools`);
    const b3d = document.getElementById(`${which}-mode-3d`);
    const b2d = document.getElementById(`${which}-mode-2d`);

    if (mode === '3d') {
      if (stage) stage.classList.remove('hidden-view');
      if (dev2d) dev2d.classList.add('hidden-view');
      if (tools) tools.style.display = 'flex';
      if (b3d) b3d.classList.add('active');
      if (b2d) b2d.classList.remove('active');
      if (which === 'analog') initAnalog3D();
      else initDigital3D();
      if (ENGINES[which]) setTimeout(ENGINES[which].resize, 30);
    } else {
      if (stage) stage.classList.add('hidden-view');
      if (dev2d) dev2d.classList.remove('hidden-view');
      if (tools) tools.style.display = 'none';
      if (b3d) b3d.classList.remove('active');
      if (b2d) b2d.classList.add('active');
    }
  };

  window.setMeterCam = function (which, preset) {
    const eng = ENGINES[which];
    if (!eng || !eng.camPresets[preset]) return;
    const p = eng.camPresets[preset];
    eng.camTween = {
      pos: new THREE.Vector3(...p.pos),
      target: new THREE.Vector3(...p.target)
    };
    const bar = document.getElementById(`${which}-cam-bar`);
    if (bar) {
      bar.querySelectorAll('.meter-cam-btn').forEach((b) => {
        b.classList.toggle('active', b.getAttribute('data-cam') === preset);
      });
    }
  };

  window.toggleMeter3DProbes = function (which) {
    const eng = ENGINES[which];
    if (!eng || !eng.probeGroup) return;
    eng.probesAttached = !eng.probesAttached;
    eng.probeGroup.visible = eng.probesAttached;
    eng.renderer.shadowMap.needsUpdate = true;
    const btn = document.getElementById(`${which}-btn-probes`);
    if (btn) btn.classList.toggle('active', eng.probesAttached);
    if (typeof playClickTone === 'function') playClickTone();
  };

  window.onMeterTabChanged = function (tabId) {
    if (tabId === 'analog' && VIEW_MODES.analog === '3d') {
      if (!ENGINES.analog) initAnalog3D();
      setTimeout(() => ENGINES.analog && ENGINES.analog.resize(), 40);
    } else if (tabId === 'digital' && VIEW_MODES.digital === '3d') {
      if (!ENGINES.digital) initDigital3D();
      setTimeout(() => ENGINES.digital && ENGINES.digital.resize(), 40);
    }
  };

  window.addEventListener('DOMContentLoaded', () => {
    setTimeout(() => {
      initAnalog3D();
    }, 120);
  });
})();
