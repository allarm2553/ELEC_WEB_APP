/* =========================================================================
   TEKTRONIX TDS 2024 — INTERACTIVE 3D OSCILLOSCOPE STUDIO ENGINE (Three.js)
   ========================================================================= */
(function () {
  'use strict';

  const STATE_3D = {
    initialized: false,
    viewMode: '3d',
    probesAttached: true,
    tooltipsEnabled: true,
    scene: null,
    camera: null,
    renderer: null,
    controls: null,
    raycaster: null,
    mouse: null,
    interactables: [],
    knobs: {},
    leds: {},
    buttons: {},
    probeGroup: null,
    lcdCanvas: null,
    lcdCtx: null,
    lcdTexture: null,
    lcdMesh: null,
    hoveredObj: null,
    animId: null,
    camTween: null,
    pointerDownPos: { x: 0, y: 0 },
    lastLcdUpdate: 0
  };

  // Chassis geometry constants
  const CHASSIS_W = 10.6;
  const CHASSIS_H = 5.2;
  const CHASSIS_D = 4.0;
  const CHASSIS_Y = 2.95; // sits on tilt feet above studio floor (y = 0)
  const FRONT_W = 10.15;
  const FRONT_H = 4.78;
  const FRONT_Z = CHASSIS_D / 2 + 0.02;

  function uvToWorld(u, v, zOffset = 0) {
    return new THREE.Vector3(
      (u - 0.5) * FRONT_W,
      CHASSIS_Y + (0.5 - v) * FRONT_H,
      FRONT_Z + zOffset
    );
  }

  // Camera Presets (framed cleanly with studio floor & full chassis visible)
  const CAM_PRESETS = {
    iso:        { pos: [3.2, 4.9, 15.2],   target: [0.0, 2.65, 0.2] },
    front:      { pos: [0.0, 2.85, 15.6],  target: [0.0, 2.85, 0.4] },
    lcd:        { pos: [-2.45, 3.05, 7.6], target: [-2.45, 3.0, 2.0] },
    lcd_knobs:  { pos: [-0.25, 3.1, 11.2], target: [-0.25, 2.9, 1.4] },
    vertical:   { pos: [1.45, 2.55, 7.6],  target: [1.45, 2.45, 2.0] },
    horizontal: { pos: [3.05, 2.55, 7.4],  target: [3.05, 2.45, 2.0] },
    trigger:    { pos: [4.2, 2.55, 7.4],   target: [4.2, 2.45, 2.0] }
  };

  /* =======================================================================
     1. FRONT PANEL SILKSCREEN TEXTURE (2048 x 1024)
     ======================================================================= */
  function createFrontPanelTexture() {
    const c = document.createElement('canvas');
    c.width = 2048;
    c.height = 1024;
    const g = c.getContext('2d');

    const px = (u) => u * c.width;
    const py = (v) => v * c.height;

    // Warm Matte Tektronix Cream-Gray Front Panel (balanced for studio lighting)
    const grad = g.createLinearGradient(0, 0, 0, c.height);
    grad.addColorStop(0, '#d5d9d1');
    grad.addColorStop(0.5, '#c8cdc4');
    grad.addColorStop(1, '#bcc2b8');
    g.fillStyle = grad;
    g.fillRect(0, 0, c.width, c.height);

    // Subtle border frame
    g.strokeStyle = '#9ea49b';
    g.lineWidth = 6;
    g.strokeRect(14, 14, c.width - 28, c.height - 28);

    // Top Header Divider
    g.strokeStyle = '#b4bab0';
    g.lineWidth = 3;
    g.beginPath();
    g.moveTo(px(0.03), py(0.115));
    g.lineTo(px(0.97), py(0.115));
    g.stroke();

    // Tektronix Logo & Model
    g.fillStyle = '#002b88';
    g.font = '800 54px Outfit, sans-serif';
    g.textAlign = 'left';
    g.fillText('Tektronix', px(0.038), py(0.082));

    // Tektronix blue notch triangle
    g.fillStyle = '#0284c7';
    g.beginPath();
    g.moveTo(px(0.168), py(0.048));
    g.lineTo(px(0.181), py(0.048));
    g.lineTo(px(0.1745), py(0.068));
    g.closePath();
    g.fill();

    g.fillStyle = '#1e293b';
    g.font = '800 40px "JetBrains Mono", monospace';
    g.fillText('TDS 2024', px(0.195), py(0.082));

    g.fillStyle = '#475569';
    g.font = '600 22px Outfit, sans-serif';
    g.fillText('DIGITAL STORAGE OSCILLOSCOPE  •  200 MHz  •  2 GS/s', px(0.32), py(0.078));

    g.textAlign = 'right';
    g.fillStyle = '#334155';
    g.font = '700 24px "JetBrains Mono", monospace';
    g.fillText('CAT II 300V • 200 MHz', px(0.965), py(0.072));
    g.fillStyle = '#64748b';
    g.font = '600 17px "JetBrains Mono", monospace';
    g.fillText('DUAL-TRACE 3D LAB SIMULATOR', px(0.965), py(0.10));

    // Helper for section boxes
    function drawSectionBox(u1, v1, u2, v2, title, accent = '#334155') {
      const x = px(u1), y = py(v1), w = px(u2 - u1), h = py(v2 - v1);
      g.fillStyle = 'rgba(255, 255, 255, 0.35)';
      g.strokeStyle = '#9aa198';
      g.lineWidth = 3;
      roundRect(g, x, y, w, h, 16);
      g.fill();
      g.stroke();

      // Header pill
      g.fillStyle = '#dde1da';
      const titleW = Math.min(w - 24, title.length * 14 + 34);
      g.fillRect(x + w / 2 - titleW / 2, y - 14, titleW, 28);
      g.fillStyle = accent;
      g.font = '800 21px Outfit, sans-serif';
      g.textAlign = 'center';
      g.fillText(title, x + w / 2, y + 7);
    }

    // Section Boxes on Right Panel
    drawSectionBox(0.540, 0.145, 0.608, 0.335, 'MULTI', '#7e22ce');
    drawSectionBox(0.620, 0.145, 0.968, 0.335, 'MENUS & ACQUISITION', '#1e293b');
    drawSectionBox(0.545, 0.365, 0.735, 0.825, 'VERTICAL', '#0f172a');
    drawSectionBox(0.748, 0.365, 0.855, 0.825, 'HORIZONTAL', '#0f172a');
    drawSectionBox(0.868, 0.365, 0.965, 0.825, 'TRIGGER', '#6b21a8');

    // Multipurpose Knob Sub-label
    g.textAlign = 'center';
    g.fillStyle = '#7e22ce';
    g.font = '800 15px "JetBrains Mono", monospace';
    g.fillText('↻ CURSOR', px(0.574), py(0.188));
    g.fillStyle = '#475569';
    g.font = '700 13px "JetBrains Mono", monospace';
    g.fillText('PUSH C1/C2', px(0.574), py(0.320));

    // Bottom BNC Bar Frame
    g.fillStyle = 'rgba(203, 213, 225, 0.45)';
    g.strokeStyle = '#9aa198';
    g.lineWidth = 3;
    roundRect(g, px(0.545), py(0.845), px(0.42), py(0.115), 14);
    g.fill();
    g.stroke();

    // Vertical Labels
    g.textAlign = 'center';
    g.font = '800 18px Outfit, sans-serif';
    g.fillStyle = '#b45309';
    g.fillText('POSITION', px(0.595), py(0.405));
    g.fillText('VOLTS/DIV', px(0.595), py(0.606));

    g.fillStyle = '#0369a1';
    g.fillText('POSITION', px(0.685), py(0.405));
    g.fillText('VOLTS/DIV', px(0.685), py(0.606));

    // Horizontal Labels
    g.fillStyle = '#334155';
    g.fillText('◀ POSITION ▶', px(0.801), py(0.405));
    g.fillText('SEC/DIV', px(0.801), py(0.606));

    // Trigger Labels
    g.fillStyle = '#7e22ce';
    g.fillText('LEVEL', px(0.916), py(0.408));
    g.fillStyle = '#475569';
    g.font = '700 15px "JetBrains Mono", monospace';
    g.fillText('SOURCE', px(0.916), py(0.625));
    g.fillText('SLOPE', px(0.916), py(0.715));

    // Bottom Left Labels (Power & Probe Comp)
    g.textAlign = 'left';
    g.fillStyle = '#334155';
    g.font = '800 22px Outfit, sans-serif';
    g.fillText('POWER', px(0.125), py(0.912));

    g.textAlign = 'left';
    g.fillStyle = '#334155';
    g.font = '800 19px "JetBrains Mono", monospace';
    g.fillText('PROBE COMP', px(0.41), py(0.892));
    g.fillStyle = '#b45309';
    g.font = '700 17px "JetBrains Mono", monospace';
    g.fillText('~ 5V @ 1kHz', px(0.41), py(0.922));

    // BNC Labels
    g.textAlign = 'center';
    g.font = '800 20px "JetBrains Mono", monospace';
    g.fillStyle = '#b45309';
    g.fillText('CH 1', px(0.605), py(0.946));
    g.fillStyle = '#0369a1';
    g.fillText('CH 2', px(0.715), py(0.946));
    g.fillStyle = '#334155';
    g.fillText('EXT TRIG', px(0.822), py(0.946));

    // Ratings beside BNC
    g.textAlign = 'right';
    g.fillStyle = '#475569';
    g.font = '700 16px "JetBrains Mono", monospace';
    g.fillText('1MΩ // 20pF', px(0.955), py(0.892));
    g.fillStyle = '#b91c1c';
    g.font = '800 17px "JetBrains Mono", monospace';
    g.fillText('300V CAT II', px(0.955), py(0.922));

    const tex = new THREE.CanvasTexture(c);
    tex.anisotropy = 8;
    tex.needsUpdate = true;
    return tex;
  }

  function roundRect(ctx, x, y, w, h, r) {
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.arcTo(x + w, y, x + w, y + h, r);
    ctx.arcTo(x + w, y + h, x, y + h, r);
    ctx.arcTo(x, y + h, x, y, r);
    ctx.arcTo(x, y, x + w, y, r);
    ctx.closePath();
  }

  /* =======================================================================
     2. BUTTON LABEL TEXTURE HELPER
     ======================================================================= */
  function createButtonLabelTexture(lines, bgColor, textColor, borderColor = null) {
    const c = document.createElement('canvas');
    c.width = 256;
    c.height = 128;
    const g = c.getContext('2d');

    g.fillStyle = bgColor;
    g.fillRect(0, 0, c.width, c.height);

    if (borderColor) {
      g.strokeStyle = borderColor;
      g.lineWidth = 10;
      g.strokeRect(5, 5, c.width - 10, c.height - 10);
    }

    g.fillStyle = textColor;
    g.textAlign = 'center';
    g.textBaseline = 'middle';

    if (Array.isArray(lines)) {
      g.font = '800 42px Outfit, sans-serif';
      g.fillText(lines[0], 128, 46);
      g.font = '700 28px Outfit, sans-serif';
      g.fillText(lines[1], 128, 90);
    } else {
      const fontSize = lines.length > 7 ? 36 : (lines.length > 5 ? 42 : 48);
      g.font = `800 ${fontSize}px Outfit, sans-serif`;
      g.fillText(lines, 128, 66);
    }

    const tex = new THREE.CanvasTexture(c);
    tex.anisotropy = 4;
    return tex;
  }

  /* =======================================================================
     3. LIVE COMPOSITE LCD TEXTURE (Header + Live #scope-canvas + Footer)
     ======================================================================= */
  function initLiveLcdTexture() {
    STATE_3D.lcdCanvas = document.createElement('canvas');
    STATE_3D.lcdCanvas.width = 800;
    STATE_3D.lcdCanvas.height = 480;
    STATE_3D.lcdCtx = STATE_3D.lcdCanvas.getContext('2d');
    STATE_3D.lcdTexture = new THREE.CanvasTexture(STATE_3D.lcdCanvas);
    STATE_3D.lcdTexture.minFilter = THREE.LinearFilter;
    STATE_3D.lcdTexture.magFilter = THREE.LinearFilter;
    STATE_3D.lcdTexture.anisotropy = 8;
  }

  function updateLiveLcdTexture() {
    if (!STATE_3D.lcdCtx || !STATE_3D.lcdTexture) return;
    const g = STATE_3D.lcdCtx;
    const W = 800;
    const H = 480;

    if (typeof isInstrumentOn !== 'undefined' && !isInstrumentOn) {
      g.fillStyle = '#05080f';
      g.fillRect(0, 0, W, H);
      g.fillStyle = 'rgba(148, 163, 184, 0.25)';
      g.font = '700 24px "JetBrains Mono", monospace';
      g.textAlign = 'center';
      g.fillText('POWER OFF — กดปุ่ม POWER เพื่อเปิดเครื่อง', W / 2, H / 2);
      STATE_3D.lcdTexture.needsUpdate = true;
      return;
    }

    // Background
    g.fillStyle = '#071122';
    g.fillRect(0, 0, W, H);

    // Top Tek Header Bar (0..38px)
    g.fillStyle = '#002677';
    g.fillRect(0, 0, W, 38);

    g.font = '800 20px Outfit, sans-serif';
    g.fillStyle = '#38bdf8';
    g.textAlign = 'left';
    g.fillText('Tek', 14, 26);

    const trigEl = document.getElementById('tek-trig-status');
    const trigText = trigEl ? trigEl.textContent.trim() : "Trig'd";
    const isStopped = (typeof isAcquiring !== 'undefined' && !isAcquiring);

    g.fillStyle = isStopped ? '#dc2626' : '#15803d';
    roundRect(g, 62, 7, 108, 24, 5);
    g.fill();
    g.fillStyle = '#ffffff';
    g.font = '700 15px "JetBrains Mono", monospace';
    g.textAlign = 'center';
    g.fillText(isStopped ? 'STOP' : trigText, 116, 24);

    const mPosEl = document.getElementById('tek-m-pos');
    g.fillStyle = '#e2e8f0';
    g.font = '700 16px "JetBrains Mono", monospace';
    g.textAlign = 'right';
    g.fillText(mPosEl ? mPosEl.textContent : 'M Pos: 0.00s', W - 16, 25);

    // Draw Live #scope-canvas in middle (y = 38..438)
    const srcCanvas = document.getElementById('scope-canvas');
    if (srcCanvas && srcCanvas.width > 0 && srcCanvas.height > 0) {
      g.drawImage(srcCanvas, 0, 38, W, 400);
    }

    // Bottom Tek Footer Readout Bar (438..480px)
    g.fillStyle = '#001c55';
    g.fillRect(0, 438, W, 42);
    g.strokeStyle = 'rgba(56, 189, 248, 0.35)';
    g.lineWidth = 2;
    g.beginPath();
    g.moveTo(0, 439);
    g.lineTo(W, 439);
    g.stroke();

    const ch1Txt = (document.getElementById('screen-ch1-scale') || {}).textContent || 'CH1: 1V/Div';
    const ch2Txt = (document.getElementById('screen-ch2-scale') || {}).textContent || 'CH2: 1V/Div';
    const tbTxt  = (document.getElementById('screen-tb-scale') || {}).textContent || 'M: 1ms/Div';
    const trgTxt = (document.getElementById('screen-trigger-info') || {}).textContent || 'TRG: CH1 0.0V';
    const frqTxt = (document.getElementById('screen-freq-counter') || {}).textContent || '1.000 kHz';

    g.font = '700 16px "JetBrains Mono", monospace';
    g.textAlign = 'left';

    g.fillStyle = '#fbbf24';
    g.fillText(ch1Txt, 14, 465);

    g.fillStyle = '#38bdf8';
    g.fillText(ch2Txt, 168, 465);

    g.fillStyle = '#f8fafc';
    g.fillText(tbTxt, 322, 465);

    g.fillStyle = '#c084fc';
    g.fillText(trgTxt, 468, 465);

    g.fillStyle = '#34d399';
    g.textAlign = 'right';
    g.fillText(frqTxt, W - 14, 465);

    STATE_3D.lcdTexture.needsUpdate = true;
  }

  /* =======================================================================
     4. BUILD 3D TEKTRONIX TDS 2024 MODEL
     ======================================================================= */
  function buildOscilloscopeModel(scene) {
    const scopeRoot = new THREE.Group();
    scene.add(scopeRoot);

    // Materials
    const caseMat = new THREE.MeshStandardMaterial({
      color: 0xd9ddd5,
      roughness: 0.55,
      metalness: 0.08
    });
    const caseDarkMat = new THREE.MeshStandardMaterial({
      color: 0xb7bcb3,
      roughness: 0.65,
      metalness: 0.1
    });
    const bezelMat = new THREE.MeshStandardMaterial({
      color: 0x1e293b,
      roughness: 0.42,
      metalness: 0.25
    });
    const rubberMat = new THREE.MeshStandardMaterial({
      color: 0x1f242c,
      roughness: 0.85,
      metalness: 0.05
    });
    const metalMat = new THREE.MeshStandardMaterial({
      color: 0xd1d5db,
      roughness: 0.25,
      metalness: 0.88
    });

    // 1. Main Chassis Body
    const bodyGeo = new THREE.BoxGeometry(CHASSIS_W, CHASSIS_H, CHASSIS_D);
    const bodyMesh = new THREE.Mesh(bodyGeo, caseMat);
    bodyMesh.position.set(0, CHASSIS_Y, 0);
    bodyMesh.castShadow = true;
    bodyMesh.receiveShadow = true;
    scopeRoot.add(bodyMesh);

    // Rear housing taper block
    const rearGeo = new THREE.BoxGeometry(CHASSIS_W - 0.5, CHASSIS_H - 0.4, 0.7);
    const rearMesh = new THREE.Mesh(rearGeo, caseDarkMat);
    rearMesh.position.set(0, CHASSIS_Y, -CHASSIS_D / 2 - 0.3);
    scopeRoot.add(rearMesh);

    // Top Carrying Handle
    const handleGroup = new THREE.Group();
    const handleBar = new THREE.Mesh(new THREE.BoxGeometry(4.2, 0.22, 0.42), rubberMat);
    handleBar.position.set(0, CHASSIS_Y + CHASSIS_H / 2 + 0.42, -0.2);
    handleGroup.add(handleBar);
    [-1.95, 1.95].forEach((hx) => {
      const post = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.45, 0.4), caseDarkMat);
      post.position.set(hx, CHASSIS_Y + CHASSIS_H / 2 + 0.22, -0.2);
      handleGroup.add(post);
    });
    scopeRoot.add(handleGroup);

    // Side Ventilation Slots (left & right)
    [-CHASSIS_W / 2 - 0.01, CHASSIS_W / 2 + 0.01].forEach((sx) => {
      for (let i = 0; i < 6; i++) {
        const vent = new THREE.Mesh(new THREE.BoxGeometry(0.03, 0.14, 1.8), rubberMat);
        vent.position.set(sx, CHASSIS_Y - 0.9 + i * 0.36, -0.2);
        scopeRoot.add(vent);
      }
    });

    // Rubber Tilt Feet on Bottom
    [
      [-3.9, 1.25], [3.9, 1.25],
      [-3.9, -1.25], [3.9, -1.25]
    ].forEach(([fx, fz]) => {
      const foot = new THREE.Mesh(new THREE.BoxGeometry(0.85, 0.36, 0.6), rubberMat);
      foot.position.set(fx, 0.18, fz);
      foot.castShadow = true;
      scopeRoot.add(foot);
    });

    // 2. Front Panel Silkscreen Plate
    const frontTex = createFrontPanelTexture();
    const frontMat = new THREE.MeshStandardMaterial({
      map: frontTex,
      roughness: 0.48,
      metalness: 0.05
    });
    const frontPlate = new THREE.Mesh(new THREE.PlaneGeometry(FRONT_W, FRONT_H), frontMat);
    frontPlate.position.set(0, CHASSIS_Y, FRONT_Z);
    scopeRoot.add(frontPlate);

    // 3. Recessed Screen Bezel & Live LCD Screen
    const bezelCenter = uvToWorld(0.278, 0.48, 0.04);
    const bezelW = FRONT_W * 0.485;
    const bezelH = FRONT_H * 0.69;
    const bezelMesh = new THREE.Mesh(new THREE.BoxGeometry(bezelW, bezelH, 0.12), bezelMat);
    bezelMesh.position.copy(bezelCenter);
    scopeRoot.add(bezelMesh);

    // Iconic Tektronix Blue Screen Inner Frame
    const blueFrameMat = new THREE.MeshStandardMaterial({
      color: 0x002b88,
      roughness: 0.35,
      metalness: 0.2
    });
    const blueFrameCenter = uvToWorld(0.258, 0.48, 0.105);
    const blueFrame = new THREE.Mesh(
      new THREE.BoxGeometry(FRONT_W * 0.425, FRONT_H * 0.64, 0.03),
      blueFrameMat
    );
    blueFrame.position.copy(blueFrameCenter);
    scopeRoot.add(blueFrame);

    // Live LCD Plane
    initLiveLcdTexture();
    const lcdW = FRONT_W * 0.405;
    const lcdH = FRONT_H * 0.605;
    const lcdMat = new THREE.MeshBasicMaterial({ map: STATE_3D.lcdTexture });
    const lcdMesh = new THREE.Mesh(new THREE.PlaneGeometry(lcdW, lcdH), lcdMat);
    lcdMesh.position.copy(uvToWorld(0.258, 0.48, 0.125));
    lcdMesh.userData = {
      id: 'lcd_screen',
      kind: 'screen',
      title: 'หน้าจอแสดงผล Color TFT LCD (10×8 ช่อง)',
      desc: 'แสดงรูปคลื่นสัญญาณ CH1 (เหลือง), CH2 (ฟ้า), Math, ตารางกริด 10×8 Divisions และค่าสเกล Volts/Div, Sec/Div แบบเรียลไทม์',
      hint: 'คลิกเพื่อซูมดูหน้าจอ LCD ชัดๆ',
      onClick: () => set3DCameraPreset('lcd')
    };
    scopeRoot.add(lcdMesh);
    STATE_3D.lcdMesh = lcdMesh;
    STATE_3D.interactables.push(lcdMesh);

    // 4. 5 Bezel Softkeys (Right edge of LCD bezel)
    for (let i = 1; i <= 5; i++) {
      const vPos = 0.22 + (i - 1) * 0.13;
      addTactileButton(scopeRoot, {
        id: `softkey_${i}`,
        u: 0.495,
        v: vPos,
        w: 0.30,
        h: 0.34,
        d: 0.16,
        zBase: 0.08,
        bgColor: '#475569',
        textColor: '#e2e8f0',
        label: `F${i}`,
        title: `ปุ่มเมนูข้างจอ Softkey F${i}`,
        desc: 'ปุ่มเลือกเมนูย่อยข้างหน้าจอ LCD ของเครื่อง Tektronix',
        hint: 'คลิกเพื่อกดปุ่ม Softkey',
        onClick: () => { if (typeof handleSoftkey === 'function') handleSoftkey(i); }
      });
    }

    // 5. Power Button + Glowing LED + Probe Comp Terminals
    addTactileButton(scopeRoot, {
      id: 'btn_power',
      u: 0.082,
      v: 0.902,
      w: 0.42,
      h: 0.34,
      d: 0.16,
      bgColor: '#cbd5e1',
      textColor: '#0f172a',
      label: '⏻',
      title: 'สวิตช์เปิด-ปิดเครื่อง (POWER)',
      desc: 'กดเพื่อเปิดหรือปิดระบบจ่ายไฟของเครื่องออสซิลโลสโคป',
      hint: 'คลิกเพื่อเปิด/ปิดเครื่อง',
      onClick: () => { if (typeof togglePower === 'function') togglePower(); }
    });
    STATE_3D.leds.power = addLedIndicator(scopeRoot, 0.116, 0.902, 0x22c55e);

    // Probe Comp Hook & Ground Lug
    const compHook = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.22, 0.18), metalMat);
    compHook.position.copy(uvToWorld(0.382, 0.885, 0.09));
    compHook.userData = {
      id: 'probe_comp',
      kind: 'info',
      title: 'ขั้วทดสอบโพรบ (PROBE COMP ~5V @ 1kHz)',
      desc: 'จุดจ่ายสัญญาณคลื่นสี่เหลี่ยมมาตรฐาน 5Vp-p ความถี่ 1 kHz ใช้สำหรับปรับชดเชยสายโพรบ 10X',
      hint: 'ดูรายละเอียดการปรับโพรบได้ในแท็บ 4'
    };
    scopeRoot.add(compHook);
    STATE_3D.interactables.push(compHook);

    const compGnd = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.14, 0.14), rubberMat);
    compGnd.position.copy(uvToWorld(0.382, 0.922, 0.07));
    scopeRoot.add(compGnd);

    // 5b. MULTIPURPOSE / CURSOR ROTARY KNOB (Iconic Tektronix Top-Left Control Knob)
    STATE_3D.activeMultiCursor = 'c1';
    {
      const multiGroup = new THREE.Group();
      const pos = uvToWorld(0.574, 0.252, 0.02);
      multiGroup.position.copy(pos);

      const skirtMat = new THREE.MeshStandardMaterial({
        color: 0xc084fc,
        emissive: 0xc084fc,
        emissiveIntensity: 0.25,
        roughness: 0.35,
        metalness: 0.2
      });
      const skirt = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.30, 0.08, 28), skirtMat);
      skirt.rotation.x = Math.PI / 2;
      skirt.position.z = 0.04;
      multiGroup.add(skirt);

      const rotGroup = new THREE.Group();
      rotGroup.position.z = 0.21;

      const knobMat = new THREE.MeshStandardMaterial({ color: 0xe2e8f0, roughness: 0.32, metalness: 0.25 });
      const cyl = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.24, 0.32, 24), knobMat);
      cyl.rotation.x = Math.PI / 2;
      cyl.castShadow = true;
      rotGroup.add(cyl);

      const cap = new THREE.Mesh(
        new THREE.CylinderGeometry(0.18, 0.18, 0.04, 24),
        new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.28 })
      );
      cap.rotation.x = Math.PI / 2;
      cap.position.z = 0.17;
      rotGroup.add(cap);

      const ptr = new THREE.Mesh(
        new THREE.BoxGeometry(0.05, 0.14, 0.05),
        new THREE.MeshStandardMaterial({ color: 0x7e22ce })
      );
      ptr.position.set(0, 0.07, 0.185);
      rotGroup.add(ptr);

      multiGroup.add(rotGroup);
      scopeRoot.add(multiGroup);

      const hitMesh = new THREE.Mesh(
        new THREE.CylinderGeometry(0.34, 0.34, 0.52, 16),
        new THREE.MeshBasicMaterial({ visible: false })
      );
      hitMesh.rotation.x = Math.PI / 2;
      hitMesh.position.z = 0.21;
      hitMesh.userData = {
        id: 'multipurpose_knob',
        kind: 'knob',
        rotGroup: rotGroup,
        skirtMat: skirtMat,
        title: 'ลูกบิดอเนกประสงค์ (MULTIPURPOSE / CURSOR)',
        desc: 'ใช้หมุนเลื่อนตำแหน่งเส้น Cursor C1 (ม่วง) และ C2 (ชมพู) บนหน้าจอ LCD อย่างละเอียดเหมือนเครื่อง Tektronix จริง',
        hint: 'Scroll = เลื่อนเส้น Cursor • คลิกกดปุ่ม = สลับ C1 / C2',
        onScroll: (dir) => {
          if (typeof state === 'undefined' || !state.cursors) return;
          if (!state.cursors.enabled && typeof toggleCursors === 'function') {
            toggleCursors();
          }
          const isY = state.cursors.type === 'Y';
          const maxVal = isY ? 380 : 680;
          const stepPx = isY ? 6 : 10;
          const key = STATE_3D.activeMultiCursor || 'c1';
          // In Y mode, scrolling up moves cursor UP (smaller y pixel); in X mode, scrolling up moves cursor RIGHT
          const delta = isY ? (-dir * stepPx) : (dir * stepPx);
          state.cursors[key] = Math.max(0, Math.min(maxVal, state.cursors[key] + delta));
          rotGroup.rotation.z -= dir * 0.28;
          if (typeof updateCursorLabels === 'function') updateCursorLabels();
          if (typeof drawOscilloscope === 'function' && isInstrumentOn) drawOscilloscope();
          if (typeof playBeep === 'function') playBeep(dir > 0 ? 780 : 660, 0.02, 'triangle');
          sync3DStatesFromApp();
        },
        onClick: () => {
          if (typeof state === 'undefined' || !state.cursors) return;
          if (!state.cursors.enabled && typeof toggleCursors === 'function') {
            toggleCursors();
          } else {
            STATE_3D.activeMultiCursor = (STATE_3D.activeMultiCursor === 'c1') ? 'c2' : 'c1';
          }
          const isC1 = STATE_3D.activeMultiCursor === 'c1';
          const col = isC1 ? 0xc084fc : 0xf472b6;
          skirtMat.color.setHex(col);
          skirtMat.emissive.setHex(col);
          rotGroup.position.z = 0.16;
          setTimeout(() => { rotGroup.position.z = 0.21; }, 120);
          if (typeof playBeep === 'function') playBeep(isC1 ? 880 : 1040, 0.04, 'sine');
          sync3DStatesFromApp();
        }
      };
      multiGroup.add(hitMesh);
      STATE_3D.interactables.push(hitMesh);
    }

    // 6. MENUS & ACQUISITION Buttons (2 rows x 4 cols)
    const menuDefs = [
      { id: 'measure', u: 0.665, v: 0.21, label: 'MEASURE', bg: '#e2e8f0', fg: '#0f172a', title: 'ปุ่ม MEASURE', desc: 'เปิด/ปิดแผงวัดค่าสัญญาณอัตโนมัติ (Vpp, Vrms, Frequency, Period) บนหน้าจอ LCD', fn: () => typeof toggleModal === 'function' && toggleModal('measure') },
      { id: 'cursor',  u: 0.752, v: 0.21, label: 'CURSOR',  bg: '#e2e8f0', fg: '#0f172a', title: 'ปุ่ม CURSOR', desc: 'เปิด/ปิดเส้นเคอร์เซอร์วัดระยะเวลาและแรงดันบนหน้าจอ LCD', fn: () => typeof toggleCursors === 'function' && toggleCursors() },
      { id: 'acquire', u: 0.839, v: 0.21, label: 'ACQUIRE', bg: '#e2e8f0', fg: '#0f172a', title: 'ปุ่ม ACQUIRE', desc: 'ตั้งค่าโหมดการสุ่มสัญญาณ (Sample, Peak Detect, Average)', fn: () => typeof toggleModal === 'function' && toggleModal('acquire') },
      { id: 'display', u: 0.925, v: 0.21, label: 'DISPLAY', bg: '#e2e8f0', fg: '#0f172a', title: 'ปุ่ม DISPLAY', desc: 'ปรับตั้งค่าการแสดงผลหน้าจอและ Persistence', fn: () => typeof toggleModal === 'function' && toggleModal('display') },
      { id: 'utility', u: 0.665, v: 0.285, label: 'UTILITY', bg: '#e2e8f0', fg: '#0f172a', title: 'ปุ่ม UTILITY', desc: 'ตั้งค่าระบบเครื่องและตรวจสอบสถานะการทำงาน', fn: () => typeof toggleModal === 'function' && toggleModal('utility') },
      { id: 'default', u: 0.752, v: 0.285, label: 'DEFAULT', bg: '#e2e8f0', fg: '#0f172a', title: 'ปุ่ม DEFAULT SETUP', desc: 'รีเซ็ตค่าทั้งหมดของออสซิลโลสโคปกลับสู่ค่าโรงงานเริ่มต้น', fn: () => typeof resetDefaultSetup === 'function' && resetDefaultSetup() },
      { id: 'autoset', u: 0.839, v: 0.285, label: 'AUTOSET', bg: '#1e293b', fg: '#ffffff', title: 'ปุ่ม AUTOSET', desc: 'ปรับสเกล Volts/Div, Sec/Div และ Trigger ให้อัตโนมัติเพื่อให้เห็นคลื่นสัญญาณชัดเจนทันที', fn: () => typeof autoSetOscilloscope === 'function' && autoSetOscilloscope() },
      { id: 'runstop', u: 0.925, v: 0.285, label: 'RUN/STOP', bg: '#dcfce7', fg: '#14532d', title: 'ปุ่ม RUN / STOP', desc: 'กดเพื่อหยุดภาพคลื่นชั่วคราว (Freeze) เพื่ออ่านค่า หรือกดอีกครั้งเพื่อให้คลื่นวิ่งต่อ', fn: () => typeof toggleRunStop === 'function' && toggleRunStop() }
    ];

    menuDefs.forEach((b) => {
      addTactileButton(scopeRoot, {
        id: b.id,
        u: b.u,
        v: b.v,
        w: 0.78,
        h: 0.27,
        d: 0.14,
        bgColor: b.bg,
        textColor: b.fg,
        label: b.label,
        title: b.title,
        desc: b.desc,
        hint: 'คลิกเพื่อกดปุ่ม',
        onClick: b.fn
      });
    });
    STATE_3D.leds.runstop = addLedIndicator(scopeRoot, 0.955, 0.268, 0x22c55e, 0.16);

    // 7. VERTICAL SYSTEM (CH1 Yellow, CH2 Cyan, MATH, XY)
    addRotaryKnob(scopeRoot, {
      id: 'ch1_pos',
      inputId: 'ch1-pos-knob',
      u: 0.595,
      v: 0.465,
      radius: 0.22,
      height: 0.30,
      skirtColor: 0xfbbf24,
      step: 0.2,
      resetVal: 0,
      title: 'ลูกบิด CH1 POSITION',
      desc: 'เลื่อนตำแหน่งเส้นคลื่น CH1 (สีเหลือง) ขึ้น-ลงในแนวตั้ง',
      hint: 'Scroll = หมุนปรับ • คลิก = รีเซ็ตกลับ 0 Div'
    });

    addTactileButton(scopeRoot, {
      id: 'ch1_menu',
      u: 0.595,
      v: 0.555,
      w: 0.72,
      h: 0.28,
      d: 0.14,
      bgColor: '#facc15',
      textColor: '#422006',
      label: ['CH 1', 'MENU'],
      title: 'ปุ่มเปิด/ปิด CH 1 (สีเหลือง)',
      desc: 'เปิดหรือปิดการแสดงผลเส้นคลื่นสัญญาณแชนแนล 1',
      hint: 'คลิกเพื่อเปิด/ปิด CH1',
      onClick: () => { if (typeof toggleChannel === 'function') toggleChannel(1); }
    });

    addRotaryKnob(scopeRoot, {
      id: 'ch1_scale',
      inputId: 'ch1-scale-knob',
      u: 0.595,
      v: 0.692,
      radius: 0.28,
      height: 0.34,
      skirtColor: 0xfbbf24,
      step: 1,
      title: 'ลูกบิด CH1 VOLTS/DIV',
      desc: 'ปรับอัตราขยายแนวตั้ง (แรงดันต่อ 1 ช่องตาราง) ของแชนแนล 1',
      hint: 'Scroll ขึ้น/ลง = ปรับสเกล Volts/Div'
    });

    addRotaryKnob(scopeRoot, {
      id: 'ch2_pos',
      inputId: 'ch2-pos-knob',
      u: 0.685,
      v: 0.465,
      radius: 0.22,
      height: 0.30,
      skirtColor: 0x38bdf8,
      step: 0.2,
      resetVal: 0,
      title: 'ลูกบิด CH2 POSITION',
      desc: 'เลื่อนตำแหน่งเส้นคลื่น CH2 (สีฟ้า) ขึ้น-ลงในแนวตั้ง',
      hint: 'Scroll = หมุนปรับ • คลิก = รีเซ็ตกลับ 0 Div'
    });

    addTactileButton(scopeRoot, {
      id: 'ch2_menu',
      u: 0.685,
      v: 0.555,
      w: 0.72,
      h: 0.28,
      d: 0.14,
      bgColor: '#38bdf8',
      textColor: '#082f49',
      label: ['CH 2', 'MENU'],
      title: 'ปุ่มเปิด/ปิด CH 2 (สีฟ้า)',
      desc: 'เปิดหรือปิดการแสดงผลเส้นคลื่นสัญญาณแชนแนล 2',
      hint: 'คลิกเพื่อเปิด/ปิด CH2',
      onClick: () => { if (typeof toggleChannel === 'function') toggleChannel(2); }
    });

    addRotaryKnob(scopeRoot, {
      id: 'ch2_scale',
      inputId: 'ch2-scale-knob',
      u: 0.685,
      v: 0.692,
      radius: 0.28,
      height: 0.34,
      skirtColor: 0x38bdf8,
      step: 1,
      title: 'ลูกบิด CH2 VOLTS/DIV',
      desc: 'ปรับอัตราขยายแนวตั้ง (แรงดันต่อ 1 ช่องตาราง) ของแชนแนล 2',
      hint: 'Scroll ขึ้น/ลง = ปรับสเกล Volts/Div'
    });

    addTactileButton(scopeRoot, {
      id: 'btn_math',
      u: 0.595,
      v: 0.782,
      w: 0.72,
      h: 0.23,
      d: 0.14,
      bgColor: '#f43f5e',
      textColor: '#ffffff',
      label: 'MATH',
      title: 'ปุ่ม MATH (CH1 + CH2)',
      desc: 'เปิด/ปิดเส้นคลื่นผลรวมทางคณิตศาสตร์ CH1 + CH2 (สีชมพูแดง)',
      hint: 'คลิกเพื่อเปิด/ปิดโหมด MATH',
      onClick: () => { if (typeof toggleMathMode === 'function') toggleMathMode(); }
    });

    addTactileButton(scopeRoot, {
      id: 'btn_xy',
      u: 0.685,
      v: 0.782,
      w: 0.72,
      h: 0.23,
      d: 0.14,
      bgColor: '#e2e8f0',
      textColor: '#0f172a',
      label: 'XY',
      title: 'ปุ่มโหมด X-Y (Lissajous)',
      desc: 'สลับระหว่างโหมดเวลา (Y-T) และโหมด X-Y สำหรับดูรูปลิสซาจูส์วัดผลต่างเฟส',
      hint: 'คลิกเพื่อสลับโหมด X-Y',
      onClick: () => { if (typeof toggleXYMode === 'function') toggleXYMode(); }
    });

    // 8. HORIZONTAL SYSTEM
    addRotaryKnob(scopeRoot, {
      id: 'tb_pos',
      inputId: 'tb-pos-knob',
      u: 0.801,
      v: 0.465,
      radius: 0.22,
      height: 0.30,
      skirtColor: 0x94a3b8,
      step: 0.2,
      resetVal: 0,
      title: 'ลูกบิด HORIZONTAL POSITION',
      desc: 'เลื่อนตำแหน่งรูปคลื่นไปทางซ้าย-ขวาตามแกนเวลา (Time Axis)',
      hint: 'Scroll = หมุนปรับ • คลิก = รีเซ็ตกลับ 0'
    });

    addTactileButton(scopeRoot, {
      id: 'btn_set_zero',
      u: 0.776,
      v: 0.555,
      w: 0.44,
      h: 0.21,
      d: 0.13,
      bgColor: '#e2e8f0',
      textColor: '#1e293b',
      label: 'ZERO',
      title: 'ปุ่ม SET ZERO',
      desc: 'รีเซ็ตตำแหน่งแนวนอน (Horizontal Position) กลับสู่กึ่งกลาง 0.0 s',
      hint: 'คลิกเพื่อรีเซ็ตแกนเวลา',
      onClick: () => { if (typeof setZeroHPos === 'function') setZeroHPos(); }
    });

    addTactileButton(scopeRoot, {
      id: 'btn_horiz_menu',
      u: 0.826,
      v: 0.555,
      w: 0.44,
      h: 0.21,
      d: 0.13,
      bgColor: '#e2e8f0',
      textColor: '#1e293b',
      label: 'MENU',
      title: 'ปุ่ม HORIZONTAL MENU',
      desc: 'เปิดเมนูตั้งค่าฐานเวลา (Timebase)',
      hint: 'คลิกเพื่อเปิดเมนู Horizontal',
      onClick: () => { if (typeof toggleModal === 'function') toggleModal('horiz'); }
    });

    addRotaryKnob(scopeRoot, {
      id: 'tb_scale',
      inputId: 'tb-scale-knob',
      u: 0.801,
      v: 0.692,
      radius: 0.30,
      height: 0.35,
      skirtColor: 0x64748b,
      step: 1,
      title: 'ลูกบิด SEC/DIV (Timebase)',
      desc: 'ปรับฐานเวลาต่อ 1 ช่องแนวนอน เพื่อขยายหรือย่อความกว้างของลูกคลื่น',
      hint: 'Scroll ขึ้น/ลง = ปรับสเกลเวลา Sec/Div'
    });

    // 9. TRIGGER SYSTEM
    addRotaryKnob(scopeRoot, {
      id: 'trg_level',
      inputId: 'trg-level-knob',
      u: 0.916,
      v: 0.465,
      radius: 0.22,
      height: 0.30,
      skirtColor: 0xa855f7,
      step: 0.2,
      resetVal: 0,
      title: 'ลูกบิด TRIGGER LEVEL',
      desc: 'ปรับระดับแรงดันทริกเกอร์เพื่อล็อคภาพคลื่นให้นิ่งไม่วิ่งไหลไปมา',
      hint: 'Scroll = หมุนปรับ • คลิก = รีเซ็ตกลับ 0V'
    });

    addTactileButton(scopeRoot, {
      id: 'btn_set_50',
      u: 0.892,
      v: 0.555,
      w: 0.40,
      h: 0.21,
      d: 0.13,
      bgColor: '#f3e8ff',
      textColor: '#6b21a8',
      label: '50%',
      title: 'ปุ่ม SET TO 50%',
      desc: 'ตั้งระดับ Trigger Level ไว้ที่กึ่งกลางความสูงของสัญญาณโดยอัตโนมัติ',
      hint: 'คลิกเพื่อล็อคทริกเกอร์ 50%',
      onClick: () => { if (typeof setTrig50 === 'function') setTrig50(); }
    });

    addTactileButton(scopeRoot, {
      id: 'btn_force_trg',
      u: 0.940,
      v: 0.555,
      w: 0.40,
      h: 0.21,
      d: 0.13,
      bgColor: '#e2e8f0',
      textColor: '#1e293b',
      label: 'FORCE',
      title: 'ปุ่ม FORCE TRIGGER',
      desc: 'บังคับให้เครื่องจับภาพคลื่นทันทีแม้สัญญาณยังไม่ถึงระดับทริกเกอร์',
      hint: 'คลิกเพื่อ Force Trigger',
      onClick: () => { if (typeof forceTrigger === 'function') forceTrigger(); }
    });

    addTactileButton(scopeRoot, {
      id: 'btn_trg_src',
      u: 0.916,
      v: 0.665,
      w: 0.72,
      h: 0.21,
      d: 0.13,
      bgColor: '#ede9fe',
      textColor: '#5b21b6',
      label: 'SRC CH1/2',
      title: 'ปุ่มสลับแหล่งทริกเกอร์ (SRC)',
      desc: 'สลับแหล่งสัญญาณทริกเกอร์ระหว่าง CH1 และ CH2',
      hint: 'คลิกเพื่อสลับ CH1 / CH2',
      onClick: () => {
        const sel = document.getElementById('trg-source-select');
        if (sel) {
          sel.value = sel.value === '1' ? '2' : '1';
          if (typeof updateTriggerConfig === 'function') updateTriggerConfig();
        }
      }
    });

    addTactileButton(scopeRoot, {
      id: 'btn_trg_slope',
      u: 0.916,
      v: 0.755,
      w: 0.72,
      h: 0.21,
      d: 0.13,
      bgColor: '#ede9fe',
      textColor: '#5b21b6',
      label: '↗ / ↘',
      title: 'ปุ่มสลับขอบทริกเกอร์ (SLOPE)',
      desc: 'สลับการทริกเกอร์ระหว่างขอบขาขึ้น (Rising ↗) และขอบขาลง (Falling ↘)',
      hint: 'คลิกเพื่อสลับ Rising / Falling',
      onClick: () => {
        const sel = document.getElementById('trg-slope-select');
        if (sel) {
          sel.value = sel.value === 'RISING' ? 'FALLING' : 'RISING';
          if (typeof updateTriggerConfig === 'function') updateTriggerConfig();
        }
      }
    });

    // 10. BNC Connectors (CH1, CH2, EXT TRIG)
    addBncConnector(scopeRoot, 0.605, 0.89, 0xfacc15, 'ขั้วต่อ BNC แชนแนล 1 (CH 1)', 'ช่องรับสัญญาณอินพุต CH1 ความต้านทานอินพุต 1MΩ // 20pF (รองรับแรงดันสูงสุด 300V CAT II)');
    addBncConnector(scopeRoot, 0.715, 0.89, 0x38bdf8, 'ขั้วต่อ BNC แชนแนล 2 (CH 2)', 'ช่องรับสัญญาณอินพุต CH2 ความต้านทานอินพุต 1MΩ // 20pF (รองรับแรงดันสูงสุด 300V CAT II)');
    addBncConnector(scopeRoot, 0.822, 0.89, 0x64748b, 'ขั้วต่อ BNC ทริกเกอร์ภายนอก (EXT TRIG)', 'ช่องรับสัญญาณทริกเกอร์จากภายนอกเพื่อซิงค์เวลาของคลื่น');

    // 11. Toggleable 3D Probe Cables (CH1 Yellow & CH2 Cyan)
    STATE_3D.probeGroup = new THREE.Group();
    scopeRoot.add(STATE_3D.probeGroup);
    addProbeCable(STATE_3D.probeGroup, 0.605, 0.89, 0xfacc15, -0.55);
    addProbeCable(STATE_3D.probeGroup, 0.715, 0.89, 0x38bdf8, 0.55);
  }

  function addTactileButton(parent, cfg) {
    const tex = createButtonLabelTexture(cfg.label, cfg.bgColor, cfg.textColor);
    const sideMat = new THREE.MeshStandardMaterial({
      color: new THREE.Color(cfg.bgColor).multiplyScalar(0.82),
      roughness: 0.45,
      metalness: 0.1
    });
    const faceMat = new THREE.MeshStandardMaterial({
      map: tex,
      roughness: 0.4,
      metalness: 0.08
    });
    const mats = [sideMat, sideMat, sideMat, sideMat, faceMat, sideMat];
    const mesh = new THREE.Mesh(new THREE.BoxGeometry(cfg.w, cfg.h, cfg.d), mats);
    const pos = uvToWorld(cfg.u, cfg.v, (cfg.zBase || 0) + cfg.d / 2);
    mesh.position.copy(pos);
    mesh.castShadow = true;
    mesh.userData = {
      id: cfg.id,
      kind: 'button',
      baseZ: pos.z,
      title: cfg.title,
      desc: cfg.desc,
      hint: cfg.hint || 'คลิกเพื่อกดปุ่ม',
      onClick: () => {
        // Tactile press animation
        mesh.position.z = pos.z - 0.06;
        setTimeout(() => { mesh.position.z = pos.z; }, 130);
        if (cfg.onClick) cfg.onClick();
        sync3DStatesFromApp();
      }
    };
    parent.add(mesh);
    STATE_3D.buttons[cfg.id] = mesh;
    STATE_3D.interactables.push(mesh);
    return mesh;
  }

  function addLedIndicator(parent, u, v, colorHex, zOffset = 0.05) {
    const mat = new THREE.MeshStandardMaterial({
      color: colorHex,
      emissive: colorHex,
      emissiveIntensity: 1.4,
      roughness: 0.2
    });
    const led = new THREE.Mesh(new THREE.SphereGeometry(0.055, 16, 16), mat);
    led.position.copy(uvToWorld(u, v, zOffset));
    parent.add(led);
    return led;
  }

  function addRotaryKnob(parent, cfg) {
    const group = new THREE.Group();
    const pos = uvToWorld(cfg.u, cfg.v, 0.02);
    group.position.copy(pos);

    // Colored Skirt Ring
    const skirtMat = new THREE.MeshStandardMaterial({
      color: cfg.skirtColor,
      roughness: 0.4,
      metalness: 0.15
    });
    const skirt = new THREE.Mesh(
      new THREE.CylinderGeometry(cfg.radius * 1.16, cfg.radius * 1.24, 0.08, 28),
      skirtMat
    );
    skirt.rotation.x = Math.PI / 2;
    skirt.position.z = 0.04;
    group.add(skirt);

    // Rotating Knob Body
    const rotGroup = new THREE.Group();
    rotGroup.position.z = cfg.height / 2 + 0.05;

    const knobMat = new THREE.MeshStandardMaterial({
      color: 0xe2e8f0,
      roughness: 0.35,
      metalness: 0.22
    });
    const capMat = new THREE.MeshStandardMaterial({
      color: 0xf8fafc,
      roughness: 0.3,
      metalness: 0.15
    });
    const cyl = new THREE.Mesh(
      new THREE.CylinderGeometry(cfg.radius * 0.9, cfg.radius, cfg.height, 24),
      knobMat
    );
    cyl.rotation.x = Math.PI / 2;
    cyl.castShadow = true;
    rotGroup.add(cyl);

    // Top Cap
    const cap = new THREE.Mesh(
      new THREE.CylinderGeometry(cfg.radius * 0.78, cfg.radius * 0.78, 0.04, 24),
      capMat
    );
    cap.rotation.x = Math.PI / 2;
    cap.position.z = cfg.height / 2 + 0.01;
    rotGroup.add(cap);

    // Pointer Indicator Notch
    const ptrMat = new THREE.MeshStandardMaterial({
      color: 0x0f172a,
      roughness: 0.4
    });
    const ptr = new THREE.Mesh(
      new THREE.BoxGeometry(0.05, cfg.radius * 0.65, 0.05),
      ptrMat
    );
    ptr.position.set(0, cfg.radius * 0.32, cfg.height / 2 + 0.025);
    rotGroup.add(ptr);

    group.add(rotGroup);
    parent.add(group);

    // Hit Target Cylinder (invisible slightly larger collider for easy scrolling)
    const hitMat = new THREE.MeshBasicMaterial({ visible: false });
    const hitMesh = new THREE.Mesh(
      new THREE.CylinderGeometry(cfg.radius * 1.35, cfg.radius * 1.35, cfg.height + 0.2, 16),
      hitMat
    );
    hitMesh.rotation.x = Math.PI / 2;
    hitMesh.position.z = cfg.height / 2 + 0.05;
    hitMesh.userData = {
      id: cfg.id,
      kind: 'knob',
      inputId: cfg.inputId,
      step: cfg.step || 1,
      resetVal: cfg.resetVal,
      rotGroup: rotGroup,
      title: cfg.title,
      desc: cfg.desc,
      hint: cfg.hint,
      onScroll: (dir) => {
        const input = document.getElementById(cfg.inputId);
        if (!input) return;
        const min = parseFloat(input.min);
        const max = parseFloat(input.max);
        const cur = parseFloat(input.value);
        const next = Math.min(max, Math.max(min, +(cur + dir * cfg.step).toFixed(2)));
        if (next !== cur) {
          input.value = next;
          if (typeof updateKnobs === 'function') updateKnobs();
          if (typeof playBeep === 'function') playBeep(dir > 0 ? 740 : 620, 0.025, 'triangle');
          sync3DStatesFromApp();
        }
      },
      onClick: () => {
        if (cfg.resetVal === undefined) return;
        const input = document.getElementById(cfg.inputId);
        if (!input) return;
        input.value = cfg.resetVal;
        if (typeof updateKnobs === 'function') updateKnobs();
        if (typeof playBeep === 'function') playBeep(920, 0.04, 'sine');
        sync3DStatesFromApp();
      }
    };
    group.add(hitMesh);

    STATE_3D.knobs[cfg.id] = { rotGroup, inputId: cfg.inputId };
    STATE_3D.interactables.push(hitMesh);
  }

  function addBncConnector(parent, u, v, ringColor, title, desc) {
    const group = new THREE.Group();
    group.position.copy(uvToWorld(u, v, 0.01));

    const metalMat = new THREE.MeshStandardMaterial({ color: 0xd1d5db, roughness: 0.22, metalness: 0.9 });
    const ringMat = new THREE.MeshStandardMaterial({ color: ringColor, roughness: 0.35, metalness: 0.2 });
    const darkMat = new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.7 });

    // Colored base ring
    const ring = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.26, 0.08, 24), ringMat);
    ring.rotation.x = Math.PI / 2;
    ring.position.z = 0.04;
    group.add(ring);

    // Metallic BNC barrel
    const barrel = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.17, 0.34, 24), metalMat);
    barrel.rotation.x = Math.PI / 2;
    barrel.position.z = 0.2;
    barrel.castShadow = true;
    group.add(barrel);

    // Inner dark socket
    const socket = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.09, 0.04, 16), darkMat);
    socket.rotation.x = Math.PI / 2;
    socket.position.z = 0.36;
    group.add(socket);

    // Center gold pin
    const pin = new THREE.Mesh(
      new THREE.CylinderGeometry(0.025, 0.025, 0.1, 12),
      new THREE.MeshStandardMaterial({ color: 0xfacc15, metalness: 0.95, roughness: 0.2 })
    );
    pin.rotation.x = Math.PI / 2;
    pin.position.z = 0.36;
    group.add(pin);

    barrel.userData = {
      id: `bnc_${u}`,
      kind: 'info',
      title: title,
      desc: desc,
      hint: 'คลิกปุ่ม "สายโพรบ 3D" ด้านบนเพื่อเสียบ/ถอดสายโพรบ'
    };
    STATE_3D.interactables.push(barrel);
    parent.add(group);
  }

  function addProbeCable(parent, u, v, accentColor, xDrift) {
    const start = uvToWorld(u, v, 0.32);

    // Black BNC Boot Plug
    const bootMat = new THREE.MeshStandardMaterial({ color: 0x1e242c, roughness: 0.65, metalness: 0.15 });
    const accentMat = new THREE.MeshStandardMaterial({ color: accentColor, roughness: 0.35, metalness: 0.1 });

    const plug = new THREE.Mesh(new THREE.CylinderGeometry(0.19, 0.17, 0.52, 20), bootMat);
    plug.rotation.x = Math.PI / 2;
    plug.position.set(start.x, start.y, start.z + 0.16);
    plug.castShadow = true;
    parent.add(plug);

    const band = new THREE.Mesh(new THREE.CylinderGeometry(0.195, 0.195, 0.1, 20), accentMat);
    band.rotation.x = Math.PI / 2;
    band.position.set(start.x, start.y, start.z + 0.36);
    parent.add(band);

    // Curved Coaxial Cable draping down to studio floor
    const curve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(start.x, start.y, start.z + 0.42),
      new THREE.Vector3(start.x + xDrift * 0.25, start.y - 0.12, start.z + 1.05),
      new THREE.Vector3(start.x + xDrift * 0.65, 0.38, start.z + 1.75),
      new THREE.Vector3(start.x + xDrift * 1.15, 0.08, start.z + 2.65),
      new THREE.Vector3(start.x + xDrift * 1.65, 0.08, start.z + 3.65)
    ]);

    const tubeGeo = new THREE.TubeGeometry(curve, 36, 0.068, 12, false);
    const cableMat = new THREE.MeshStandardMaterial({ color: 0x181e27, roughness: 0.7, metalness: 0.1 });
    const cable = new THREE.Mesh(tubeGeo, cableMat);
    cable.castShadow = true;
    parent.add(cable);
  }

  /* =======================================================================
     5. SYNC 3D KNOBS & LEDS WITH LIVE APP STATE
     ======================================================================= */
  function sync3DStatesFromApp() {
    if (!STATE_3D.initialized) return;

    // Sync Knob Rotations
    Object.values(STATE_3D.knobs).forEach((k) => {
      const input = document.getElementById(k.inputId);
      if (!input || !k.rotGroup) return;
      const min = parseFloat(input.min);
      const max = parseFloat(input.max);
      const val = parseFloat(input.value);
      const norm = (val - min) / (max - min);
      // Rotate from +135 deg to -135 deg
      k.rotGroup.rotation.z = (0.5 - norm) * (Math.PI * 1.5);
    });

    // Sync Power LED
    if (STATE_3D.leds.power) {
      const on = typeof isInstrumentOn === 'undefined' ? true : isInstrumentOn;
      STATE_3D.leds.power.material.color.setHex(on ? 0x22c55e : 0x475569);
      STATE_3D.leds.power.material.emissive.setHex(on ? 0x22c55e : 0x000000);
      STATE_3D.leds.power.material.emissiveIntensity = on ? 1.6 : 0;
    }

    // Sync RUN/STOP LED
    if (STATE_3D.leds.runstop) {
      const running = typeof isAcquiring === 'undefined' ? true : isAcquiring;
      const on = typeof isInstrumentOn === 'undefined' ? true : isInstrumentOn;
      const col = !on ? 0x334155 : (running ? 0x22c55e : 0xef4444);
      STATE_3D.leds.runstop.material.color.setHex(col);
      STATE_3D.leds.runstop.material.emissive.setHex(on ? col : 0x000000);
      STATE_3D.leds.runstop.material.emissiveIntensity = on ? 1.6 : 0;
    }

    // Sync CH1 / CH2 / MATH / XY / MEASURE / CURSOR Button Emissive Glow
    if (typeof state !== 'undefined') {
      setBtnGlow('ch1_menu', state.ch1Enable, 0xfacc15, 0.28);
      setBtnGlow('ch2_menu', state.ch2Enable, 0x38bdf8, 0.28);
      setBtnGlow('btn_math', typeof mathMode !== 'undefined' && mathMode, 0xf43f5e, 0.35);
      setBtnGlow('btn_xy', state.xyMode, 0x38bdf8, 0.32);
      setBtnGlow('measure', typeof measureOverlayEnabled !== 'undefined' && measureOverlayEnabled, 0x38bdf8, 0.45);
      setBtnGlow('cursor', state.cursors && state.cursors.enabled, 0x38bdf8, 0.40);

      // Sync Floating 3D Cursor Control HUD
      const curHud = document.getElementById('osc-3d-cursor-hud');
      if (curHud && state.cursors) {
        curHud.classList.toggle('visible', !!state.cursors.enabled);
        if (state.cursors.enabled) {
          const isY = state.cursors.type === 'Y';
          const btnY = document.getElementById('btn-3d-cur-y');
          const btnX = document.getElementById('btn-3d-cur-x');
          if (btnY) btnY.classList.toggle('active', isY);
          if (btnX) btnX.classList.toggle('active', !isY);

          const maxVal = isY ? 380 : 680;
          const s1 = document.getElementById('hud-c1-slider');
          const s2 = document.getElementById('hud-c2-slider');
          if (s1) { s1.max = maxVal; s1.value = Math.round(state.cursors.c1); }
          if (s2) { s2.max = maxVal; s2.value = Math.round(state.cursors.c2); }

          const deltaEl = document.getElementById('hud-cursor-delta');
          if (deltaEl) {
            const diffTxt = (document.getElementById('c-diff-val') || {}).innerText || '';
            const freqEl = document.getElementById('c-freq-val');
            const freqTxt = (!isY && freqEl && freqEl.innerText) ? ` (${freqEl.innerText})` : '';
            deltaEl.textContent = (isY ? 'ΔV = ' : 'Δt = ') + diffTxt + freqTxt;
          }
        }
      }
    }
  }

  function setBtnGlow(id, active, hexColor, intensity) {
    const mesh = STATE_3D.buttons[id];
    if (!mesh || !Array.isArray(mesh.material)) return;
    const faceMat = mesh.material[4];
    if (faceMat) {
      faceMat.emissive = new THREE.Color(active ? hexColor : 0x000000);
      faceMat.emissiveIntensity = active ? intensity : 0;
    }
  }

  /* =======================================================================
     6. STUDIO SCENE, LIGHTING, RAYCASTING & RENDER LOOP
     ======================================================================= */
  function init3DOscilloscope() {
    if (STATE_3D.initialized) return;
    const host = document.getElementById('osc-3d-canvas-host');
    if (!host) return;

    // Fallback gracefully to 2D if Three.js CDN failed to load
    if (typeof THREE === 'undefined' || typeof THREE.OrbitControls === 'undefined') {
      console.warn('Three.js not loaded, falling back to 2D Tektronix panel.');
      setOscViewMode('2d');
      return;
    }

    const w = host.clientWidth || 960;
    const h = host.clientHeight || 580;

    // Scene
    const scene = new THREE.Scene();
    scene.fog = new THREE.FogExp2(0x070d18, 0.022);
    STATE_3D.scene = scene;

    // Camera
    const camera = new THREE.PerspectiveCamera(34, w / h, 0.1, 100);
    camera.position.set(...CAM_PRESETS.iso.pos);
    STATE_3D.camera = camera;

    // Renderer (optimized for Retina Mac GPUs: capped DPR + static baked shadows)
    const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, powerPreference: 'default' });
    renderer.setSize(w, h);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.5));
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    renderer.shadowMap.autoUpdate = false;
    renderer.shadowMap.needsUpdate = true;
    renderer.outputEncoding = THREE.sRGBEncoding;
    host.appendChild(renderer.domElement);
    STATE_3D.renderer = renderer;

    // OrbitControls
    const controls = new THREE.OrbitControls(camera, renderer.domElement);
    controls.target.set(...CAM_PRESETS.iso.target);
    controls.enableDamping = true;
    controls.dampingFactor = 0.07;
    controls.minDistance = 4.2;
    controls.maxDistance = 19.0;
    controls.maxPolarAngle = Math.PI / 2 - 0.03;
    controls.update();
    STATE_3D.controls = controls;

    // Studio Lighting (balanced for crisp 3D depth without overexposure)
    scene.add(new THREE.AmbientLight(0xdbeafe, 0.52));

    const keyLight = new THREE.DirectionalLight(0xffffff, 0.68);
    keyLight.position.set(6, 11, 9);
    keyLight.castShadow = true;
    keyLight.shadow.mapSize.width = 1024;
    keyLight.shadow.mapSize.height = 1024;
    keyLight.shadow.camera.near = 1;
    keyLight.shadow.camera.far = 30;
    keyLight.shadow.camera.left = -9;
    keyLight.shadow.camera.right = 9;
    keyLight.shadow.camera.top = 9;
    keyLight.shadow.camera.bottom = -9;
    scene.add(keyLight);

    const fillLight = new THREE.DirectionalLight(0x7dd3fc, 0.42);
    fillLight.position.set(-8, 6, 7);
    scene.add(fillLight);

    const rimLight = new THREE.DirectionalLight(0x38bdf8, 0.35);
    rimLight.position.set(0, 7, -9);
    scene.add(rimLight);

    // Lab Studio Grid Floor
    const floorMat = new THREE.MeshStandardMaterial({
      color: 0x0b1424,
      roughness: 0.85,
      metalness: 0.15
    });
    const floor = new THREE.Mesh(new THREE.PlaneGeometry(50, 50), floorMat);
    floor.rotation.x = -Math.PI / 2;
    floor.receiveShadow = true;
    scene.add(floor);

    const gridHelper = new THREE.GridHelper(32, 32, 0x0ea5e9, 0x1e3a5f);
    gridHelper.position.y = 0.005;
    gridHelper.material.opacity = 0.45;
    gridHelper.material.transparent = true;
    scene.add(gridHelper);

    // Build Tektronix 3D Instrument
    buildOscilloscopeModel(scene);

    // Raycaster & Interaction Events
    STATE_3D.raycaster = new THREE.Raycaster();
    STATE_3D.mouse = new THREE.Vector2();

    const domEl = renderer.domElement;

    domEl.addEventListener('pointermove', onPointerMove);
    domEl.addEventListener('pointerdown', (e) => {
      STATE_3D.pointerDownPos = { x: e.clientX, y: e.clientY };
      STATE_3D.camTween = null; // user manual orbit cancels preset tween

      // Direct 3D LCD Cursor Dragging
      if (typeof state !== 'undefined' && state.cursors && state.cursors.enabled && STATE_3D.lcdMesh) {
        const lcdHit = getLcdCursorHit(e.clientX, e.clientY);
        if (lcdHit) {
          const val = state.cursors.type === 'Y' ? lcdHit.scopeY : lcdHit.scopeX;
          const d1 = Math.abs(val - state.cursors.c1);
          const d2 = Math.abs(val - state.cursors.c2);
          if (Math.min(d1, d2) <= 38) {
            STATE_3D.draggingCursor = (d1 <= d2) ? 'c1' : 'c2';
            if (STATE_3D.controls) STATE_3D.controls.enabled = false;
            state.cursors[STATE_3D.draggingCursor] = val;
            if (typeof updateCursorLabels === 'function') updateCursorLabels();
            if (typeof drawOscilloscope === 'function' && isInstrumentOn) drawOscilloscope();
            sync3DStatesFromApp();
            return;
          }
        }
      }
    });
    domEl.addEventListener('pointerup', onPointerUp);
    domEl.addEventListener('wheel', onWheelKnob, { passive: false, capture: true });
    domEl.addEventListener('pointerleave', () => {
      hideTooltip();
      STATE_3D.draggingCursor = null;
      if (STATE_3D.controls) {
        STATE_3D.controls.enabled = true;
        STATE_3D.controls.enableZoom = true;
      }
    });

    window.addEventListener('resize', resize3DStage);

    STATE_3D.initialized = true;
    sync3DStatesFromApp();
    animate3D();
  }

  function getHitObject(clientX, clientY) {
    const domEl = STATE_3D.renderer.domElement;
    const rect = domEl.getBoundingClientRect();
    STATE_3D.mouse.x = ((clientX - rect.left) / rect.width) * 2 - 1;
    STATE_3D.mouse.y = -((clientY - rect.top) / rect.height) * 2 + 1;
    STATE_3D.raycaster.setFromCamera(STATE_3D.mouse, STATE_3D.camera);
    const hits = STATE_3D.raycaster.intersectObjects(STATE_3D.interactables, false);
    return hits.length > 0 ? hits[0].object : null;
  }

  function getLcdCursorHit(clientX, clientY) {
    if (!STATE_3D.lcdMesh || !STATE_3D.renderer) return null;
    const domEl = STATE_3D.renderer.domElement;
    const rect = domEl.getBoundingClientRect();
    STATE_3D.mouse.x = ((clientX - rect.left) / rect.width) * 2 - 1;
    STATE_3D.mouse.y = -((clientY - rect.top) / rect.height) * 2 + 1;
    STATE_3D.raycaster.setFromCamera(STATE_3D.mouse, STATE_3D.camera);
    const hits = STATE_3D.raycaster.intersectObject(STATE_3D.lcdMesh, false);
    if (hits.length === 0 || !hits[0].uv) return null;

    const uv = hits[0].uv;
    const lcdX = uv.x * 800;
    const lcdY = (1 - uv.y) * 480;
    if (lcdY < 34 || lcdY > 442) return null;

    return {
      scopeX: Math.max(0, Math.min(680, (lcdX / 800) * 680)),
      scopeY: Math.max(0, Math.min(380, ((lcdY - 38) / 400) * 380))
    };
  }

  function onPointerMove(e) {
    const host = document.getElementById('osc-3d-canvas-host');

    // Active 3D LCD cursor drag
    if (STATE_3D.draggingCursor && typeof state !== 'undefined' && state.cursors) {
      const lcdHit = getLcdCursorHit(e.clientX, e.clientY);
      if (lcdHit) {
        const val = state.cursors.type === 'Y' ? lcdHit.scopeY : lcdHit.scopeX;
        state.cursors[STATE_3D.draggingCursor] = val;
        if (typeof updateCursorLabels === 'function') updateCursorLabels();
        if (typeof drawOscilloscope === 'function' && isInstrumentOn) drawOscilloscope();
        sync3DStatesFromApp();
      }
      hideTooltip();
      return;
    }

    const hit = getHitObject(e.clientX, e.clientY);
    STATE_3D.hoveredObj = hit;

    if (host) {
      host.classList.remove('hover-cursor-y', 'hover-cursor-x');
    }

    // Highlight cursor drag handle when hovering near C1/C2 on 3D LCD
    if (hit === STATE_3D.lcdMesh && typeof state !== 'undefined' && state.cursors && state.cursors.enabled) {
      const lcdHit = getLcdCursorHit(e.clientX, e.clientY);
      if (lcdHit) {
        const val = state.cursors.type === 'Y' ? lcdHit.scopeY : lcdHit.scopeX;
        const near = Math.min(Math.abs(val - state.cursors.c1), Math.abs(val - state.cursors.c2)) <= 32;
        if (near && host) {
          host.classList.add(state.cursors.type === 'Y' ? 'hover-cursor-y' : 'hover-cursor-x');
          host.classList.remove('hover-control', 'hover-knob');
          hideTooltip();
          return;
        }
      }
    }

    if (hit && hit.userData) {
      const isControl = (hit.userData.kind === 'knob' || hit.userData.kind === 'button');
      if (STATE_3D.controls) STATE_3D.controls.enableZoom = !isControl;
      if (host) {
        host.classList.toggle('hover-knob', hit.userData.kind === 'knob');
        host.classList.toggle('hover-control', hit.userData.kind !== 'knob');
      }
      if (STATE_3D.tooltipsEnabled) {
        showTooltip(hit.userData, e.clientX, e.clientY);
      } else {
        hideTooltip();
      }
    } else {
      if (STATE_3D.controls) STATE_3D.controls.enableZoom = true;
      if (host) {
        host.classList.remove('hover-knob', 'hover-control');
      }
      hideTooltip();
    }
  }

  function onPointerUp(e) {
    if (STATE_3D.draggingCursor) {
      STATE_3D.draggingCursor = null;
      if (STATE_3D.controls) STATE_3D.controls.enabled = true;
      return;
    }

    const dx = e.clientX - STATE_3D.pointerDownPos.x;
    const dy = e.clientY - STATE_3D.pointerDownPos.y;
    if (Math.hypot(dx, dy) > 6) return; // was a drag/orbit, not a click

    const hit = getHitObject(e.clientX, e.clientY);
    if (hit && hit.userData && typeof hit.userData.onClick === 'function') {
      hit.userData.onClick();
    }
  }

  let lastKnobWheelTime = 0;

  function onWheelKnob(e) {
    const hit = getHitObject(e.clientX, e.clientY);
    if (hit && hit.userData && (hit.userData.kind === 'knob' || hit.userData.kind === 'button')) {
      // Block OrbitControls zoom and page scroll whenever pointer is over any knob/button
      e.preventDefault();
      e.stopPropagation();
      e.stopImmediatePropagation();
      if (STATE_3D.controls) STATE_3D.controls.enableZoom = false;

      const now = performance.now();
      if (now - lastKnobWheelTime < 45) return; // smooth trackpad/wheel cadence
      lastKnobWheelTime = now;

      const dir = e.deltaY < 0 ? 1 : -1;
      if (hit.userData.kind === 'knob' && typeof hit.userData.onScroll === 'function') {
        hit.userData.onScroll(dir);
      } else if ((hit.userData.id === 'btn_trg_src' || hit.userData.id === 'btn_trg_slope') && typeof hit.userData.onClick === 'function') {
        hit.userData.onClick();
      }
    } else {
      if (STATE_3D.controls) STATE_3D.controls.enableZoom = true;
    }
  }

  function showTooltip(data, clientX, clientY) {
    const tip = document.getElementById('osc-3d-tooltip');
    const stage = document.getElementById('osc-3d-stage');
    if (!tip || !stage) return;

    const rect = stage.getBoundingClientRect();
    let x = clientX - rect.left + 16;
    let y = clientY - rect.top - 12;
    if (x + 285 > rect.width) x = clientX - rect.left - 290;
    if (y + 110 > rect.height) y = rect.height - 115;
    if (y < 10) y = 10;

    tip.style.left = `${x}px`;
    tip.style.top = `${y}px`;
    tip.innerHTML = `
      <div class="osc-3d-tooltip-title">${data.title}</div>
      <div>${data.desc}</div>
      ${data.hint ? `<div class="osc-3d-tooltip-hint">💡 ${data.hint}</div>` : ''}
    `;
    tip.classList.add('visible');
  }

  function hideTooltip() {
    const tip = document.getElementById('osc-3d-tooltip');
    if (tip) tip.classList.remove('visible');
  }

  function resize3DStage() {
    if (!STATE_3D.initialized || STATE_3D.viewMode !== '3d') return;
    const host = document.getElementById('osc-3d-canvas-host');
    if (!host || host.clientWidth === 0 || host.clientHeight === 0) return;
    STATE_3D.camera.aspect = host.clientWidth / host.clientHeight;
    STATE_3D.camera.updateProjectionMatrix();
    STATE_3D.renderer.setSize(host.clientWidth, host.clientHeight);
  }

  function animate3D(now) {
    STATE_3D.animId = requestAnimationFrame(animate3D);
    // Pause WebGL rendering completely when hidden, in 2D mode, or on another tab
    if (document.hidden || STATE_3D.viewMode !== '3d') return;
    if (typeof currentOscTab !== 'undefined' && currentOscTab !== 'sim') return;

    // Smooth camera preset tweening
    if (STATE_3D.camTween) {
      const t = STATE_3D.camTween;
      STATE_3D.camera.position.lerp(t.pos, 0.12);
      STATE_3D.controls.target.lerp(t.target, 0.12);
      if (STATE_3D.camera.position.distanceTo(t.pos) < 0.03 &&
          STATE_3D.controls.target.distanceTo(t.target) < 0.03) {
        STATE_3D.camTween = null;
      }
    }

    // Refresh live LCD texture at ~15fps (low GPU texture upload overhead)
    if (!now || now - STATE_3D.lastLcdUpdate >= 66) {
      updateLiveLcdTexture();
      sync3DStatesFromApp();
      STATE_3D.lastLcdUpdate = now || 0;
    }

    STATE_3D.controls.update();
    STATE_3D.renderer.render(STATE_3D.scene, STATE_3D.camera);
  }

  /* =======================================================================
     7. PUBLIC GLOBAL CONTROLS (Mode Switch, Camera Presets, Probes, Tooltips)
     ======================================================================= */
  window.setOscViewMode = function (mode) {
    STATE_3D.viewMode = mode;
    const stage3d = document.getElementById('osc-3d-stage');
    const chassis2d = document.getElementById('tek-2d-chassis');
    const tools3d = document.getElementById('osc-3d-tools');
    const btn3d = document.getElementById('btn-mode-3d');
    const btn2d = document.getElementById('btn-mode-2d');

    if (mode === '3d') {
      if (stage3d) stage3d.classList.remove('hidden-view');
      if (chassis2d) chassis2d.classList.add('hidden-view');
      if (tools3d) tools3d.style.display = 'flex';
      if (btn3d) btn3d.classList.add('active');
      if (btn2d) btn2d.classList.remove('active');
      if (!STATE_3D.initialized) {
        init3DOscilloscope();
      } else {
        setTimeout(resize3DStage, 30);
      }
    } else {
      if (stage3d) stage3d.classList.add('hidden-view');
      if (chassis2d) chassis2d.classList.remove('hidden-view');
      if (tools3d) tools3d.style.display = 'none';
      if (btn3d) btn3d.classList.remove('active');
      if (btn2d) btn2d.classList.add('active');
    }
  };

  window.set3DCameraPreset = function (presetKey, btnEl) {
    const p = CAM_PRESETS[presetKey];
    if (!p || !STATE_3D.initialized) return;

    STATE_3D.camTween = {
      pos: new THREE.Vector3(...p.pos),
      target: new THREE.Vector3(...p.target)
    };

    document.querySelectorAll('.osc-cam-btn').forEach((b) => {
      b.classList.toggle('active', b.getAttribute('data-cam') === presetKey);
    });
  };

  window.toggle3DProbes = function () {
    STATE_3D.probesAttached = !STATE_3D.probesAttached;
    if (STATE_3D.probeGroup) {
      STATE_3D.probeGroup.visible = STATE_3D.probesAttached;
      if (STATE_3D.renderer) STATE_3D.renderer.shadowMap.needsUpdate = true;
    }
    const btn = document.getElementById('btn-3d-probes');
    if (btn) {
      btn.classList.toggle('active', STATE_3D.probesAttached);
      btn.innerHTML = STATE_3D.probesAttached
        ? '<i class="fa-solid fa-plug"></i> <span>สายโพรบ 3D: เสียบอยู่</span>'
        : '<i class="fa-solid fa-plug-circle-xmark"></i> <span>สายโพรบ 3D: ถอดออก</span>';
    }
    if (typeof playBeep === 'function') playBeep(STATE_3D.probesAttached ? 780 : 480, 0.05, 'sine');
  };

  window.toggle3DTooltips = function () {
    STATE_3D.tooltipsEnabled = !STATE_3D.tooltipsEnabled;
    if (!STATE_3D.tooltipsEnabled) hideTooltip();
    const btn = document.getElementById('btn-3d-tooltips');
    if (btn) {
      btn.classList.toggle('active', STATE_3D.tooltipsEnabled);
      btn.innerHTML = STATE_3D.tooltipsEnabled
        ? '<i class="fa-solid fa-comment-dots"></i> <span>คำอธิบายปุ่ม: เปิด</span>'
        : '<i class="fa-solid fa-comment-slash"></i> <span>คำอธิบายปุ่ม: ปิด</span>';
    }
  };

  window.resizeOsc3D = resize3DStage;

  // Boot 3D Oscilloscope on DOMContentLoaded
  window.addEventListener('DOMContentLoaded', () => {
    setTimeout(() => {
      init3DOscilloscope();
    }, 120);
  });
})();
