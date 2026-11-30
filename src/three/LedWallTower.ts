import * as THREE from 'three';
import { LedProjectionMode, StructureConfig } from '../types/config';

/**
 * Central 4-Sided LED Wall Tower (2.50m x 2.50m x 5.00m height)
 * Projects live racing telemetry from the 2 Playseat simulators and live gameplay from the 2 Arcade cabinets
 * onto all 4 outward-facing high-brightness LED screens, linked to the 4 corner Can Towers.
 */
export class LedWallTower {
  public group: THREE.Group;
  public coreGroup: THREE.Group;
  public tubesGroup: THREE.Group;

  private screenCanvas: HTMLCanvasElement;
  private screenCtx: CanvasRenderingContext2D;
  private screenTexture: THREE.CanvasTexture;
  private screenMat!: THREE.MeshStandardMaterial;
  private ambientLights: THREE.PointLight[] = [];
  private lastDrawTime = -1;

  constructor(public config: StructureConfig, maxAnisotropy = 8) {
    this.group = new THREE.Group();
    this.group.name = 'LedWallTower';

    this.coreGroup = new THREE.Group();
    this.coreGroup.name = 'LedWallCore';

    this.tubesGroup = new THREE.Group();
    this.tubesGroup.name = 'LedWallConnectingTubes';

    this.group.add(this.coreGroup);
    this.group.add(this.tubesGroup);

    // Procedural dynamic 2D canvas for live LED wall projection (512x1024 portrait 1:2 aspect ratio)
    this.screenCanvas = document.createElement('canvas');
    this.screenCanvas.width = 512;
    this.screenCanvas.height = 1024;
    this.screenCtx = this.screenCanvas.getContext('2d')!;
    this.screenTexture = new THREE.CanvasTexture(this.screenCanvas);
    this.screenTexture.colorSpace = THREE.SRGBColorSpace;
    this.screenTexture.anisotropy = maxAnisotropy;

    this.build(config);
    this.drawProjection(0);
  }

  private build(config: StructureConfig) {
    this.coreGroup.clear();
    this.tubesGroup.clear();
    this.ambientLights = [];

    const W = config.ledWallWidth || 2.5; // 2.50 m
    const H = config.ledWallHeight || 5.0; // 5.00 m
    const isNight = config.environmentMode === 'night';

    const frameMat = new THREE.MeshStandardMaterial({
      color: 0x0f172a,
      metalness: 0.9,
      roughness: 0.28,
    });
    const trimMat = new THREE.MeshStandardMaterial({
      color: 0x334155,
      metalness: 0.88,
      roughness: 0.22,
    });
    const accentLedMat = new THREE.MeshBasicMaterial({
      color: 0x38bdf8,
    });

    // 1. Heavy Steel Ground Plinth (flush at Y = 0)
    const plinthH = 0.16;
    const plinth = new THREE.Mesh(
      new THREE.BoxGeometry(W + 0.18, plinthH, W + 0.18),
      frameMat
    );
    plinth.position.y = plinthH / 2;
    plinth.castShadow = true;
    plinth.receiveShadow = true;
    this.coreGroup.add(plinth);

    // Base LED Perimeter Halo Strip
    const baseStrip = new THREE.Mesh(
      new THREE.BoxGeometry(W + 0.20, 0.025, W + 0.20),
      accentLedMat
    );
    baseStrip.position.y = plinthH + 0.012;
    this.coreGroup.add(baseStrip);

    // 2. 4 Structural Corner Truss Columns (H = 5.00m)
    const colSize = 0.15;
    const colGeo = new THREE.BoxGeometry(colSize, H, colSize);
    const halfSpan = W / 2 - colSize / 2;

    [
      [-1, -1],
      [-1, 1],
      [1, -1],
      [1, 1],
    ].forEach(([sx, sz]) => {
      const col = new THREE.Mesh(colGeo, frameMat);
      col.position.set(sx * halfSpan, H / 2, sz * halfSpan);
      col.castShadow = true;
      col.receiveShadow = true;
      this.coreGroup.add(col);
    });

    // 3. Top Structural Crown Header & Cap (Y = 4.86m to 5.00m)
    const crownH = 0.16;
    const crown = new THREE.Mesh(
      new THREE.BoxGeometry(W + 0.08, crownH, W + 0.08),
      frameMat
    );
    crown.position.y = H - crownH / 2;
    crown.castShadow = true;
    this.coreGroup.add(crown);

    const topCap = new THREE.Mesh(
      new THREE.BoxGeometry(W - 0.12, 0.04, W - 0.12),
      trimMat
    );
    topCap.position.y = H + 0.01;
    this.coreGroup.add(topCap);

    // Top Crimson/Cyan LED Crown Ring
    const topLedRing = new THREE.Mesh(
      new THREE.BoxGeometry(W + 0.10, 0.024, W + 0.10),
      new THREE.MeshBasicMaterial({ color: 0xf43f5e })
    );
    topLedRing.position.y = H - 0.03;
    this.coreGroup.add(topLedRing);

    // 4. Inner Structural Backing Core
    const coreBox = new THREE.Mesh(
      new THREE.BoxGeometry(W - 0.18, H - 0.34, W - 0.18),
      trimMat
    );
    coreBox.position.y = H / 2;
    coreBox.castShadow = true;
    coreBox.receiveShadow = true;
    this.coreGroup.add(coreBox);

    // 5. 4 Giant Outward-Facing LED Wall Screens (North, South, East, West)
    const screenW = W - 0.22; // 2.28m crisp LED area framed by corner trusses
    const screenH = H - 0.34; // 4.66m active screen height
    const screenY = plinthH + 0.02 + screenH / 2;
    const faceOffset = W / 2 - 0.04;

    this.screenMat = new THREE.MeshStandardMaterial({
      map: this.screenTexture,
      emissiveMap: this.screenTexture,
      emissive: new THREE.Color(0xffffff),
      emissiveIntensity: isNight ? 1.55 : 1.05,
      roughness: 0.22,
      metalness: 0.15,
    });

    const screenGeo = new THREE.PlaneGeometry(screenW, screenH);
    const faces = [
      { pos: [0, screenY, faceOffset], rotY: 0 }, // South (+Z)
      { pos: [0, screenY, -faceOffset], rotY: Math.PI }, // North (-Z)
      { pos: [faceOffset, screenY, 0], rotY: Math.PI / 2 }, // East (+X - facing Playseats)
      { pos: [-faceOffset, screenY, 0], rotY: -Math.PI / 2 }, // West (-X - behind Arcades)
    ];

    faces.forEach((f) => {
      const screen = new THREE.Mesh(screenGeo, this.screenMat);
      screen.position.set(f.pos[0], f.pos[1], f.pos[2]);
      screen.rotation.y = f.rotY;
      this.coreGroup.add(screen);

      // Subtle outward glow light from each screen face
      const pLight = new THREE.PointLight(
        0x38bdf8,
        isNight ? 2.4 : 0.4,
        7.5
      );
      pLight.position.set(
        f.pos[0] + Math.sin(f.rotY) * 0.6,
        screenY,
        f.pos[2] + Math.cos(f.rotY) * 0.6
      );
      this.coreGroup.add(pLight);
      this.ambientLights.push(pLight);
    });

    // 6. 4 Structural Connecting Tubes linking LED Tower Top Corners -> 4 Corner Can Towers
    const halfPavilionW = config.totalWidth / 2 - config.towerDiameter / 2;
    const canTopConnectY = config.totalHeight - 0.42;
    const towerCornerY = H - 0.12;
    const up = new THREE.Vector3(0, 1, 0);

    const tubeMat = new THREE.MeshStandardMaterial({
      color: 0x334155,
      metalness: 0.92,
      roughness: 0.22,
    });
    const collarMat = new THREE.MeshStandardMaterial({
      color: 0x0f172a,
      metalness: 0.94,
      roughness: 0.26,
    });

    [
      [-1, 1],
      [1, 1],
      [1, -1],
      [-1, -1],
    ].forEach(([sx, sz]) => {
      const start = new THREE.Vector3(
        sx * (W / 2 - 0.06),
        towerCornerY,
        sz * (W / 2 - 0.06)
      );
      const end = new THREE.Vector3(
        sx * halfPavilionW,
        canTopConnectY,
        sz * halfPavilionW
      );

      const dir = new THREE.Vector3().subVectors(end, start);
      const len = dir.length();
      const unitDir = dir.clone().normalize();
      const quat = new THREE.Quaternion().setFromUnitVectors(up, unitDir);

      const pipe = new THREE.Mesh(
        new THREE.CylinderGeometry(0.064, 0.064, len, 18),
        tubeMat
      );
      pipe.position.copy(start).addScaledVector(dir, 0.5);
      pipe.quaternion.copy(quat);
      pipe.castShadow = true;
      this.tubesGroup.add(pipe);

      const startCollar = new THREE.Mesh(
        new THREE.CylinderGeometry(0.10, 0.10, 0.16, 16),
        collarMat
      );
      startCollar.position.copy(start).addScaledVector(unitDir, 0.08);
      startCollar.quaternion.copy(quat);
      this.tubesGroup.add(startCollar);

      const canR = config.towerDiameter / 2;
      const horizDist = Math.hypot(end.x - start.x, end.z - start.z);
      const frac = Math.max(0.1, 1 - canR / Math.max(0.1, horizDist));
      const hitPt = new THREE.Vector3().lerpVectors(start, end, frac);

      const endCollar = new THREE.Mesh(
        new THREE.CylinderGeometry(0.11, 0.11, 0.18, 16),
        collarMat
      );
      endCollar.position.copy(hitPt);
      endCollar.quaternion.copy(quat);
      this.tubesGroup.add(endCollar);
    });
  }

  public animate(timeMs: number) {
    // Redraw dynamic LED wall content at ~24 FPS for smooth live telemetry without taxing CPU
    if (timeMs - this.lastDrawTime < 42) return;
    this.lastDrawTime = timeMs;
    this.drawProjection(timeMs * 0.001);
  }

  private drawProjection(t: number) {
    const ctx = this.screenCtx;
    const W = this.screenCanvas.width; // 512
    const H = this.screenCanvas.height; // 1024
    const mode: LedProjectionMode = this.config.ledProjectionMode || 'split_gaming';

    // Deep pitch-black LED base
    ctx.fillStyle = '#030712';
    ctx.fillRect(0, 0, W, H);

    if (mode === 'playseat_live') {
      this.drawPlayseatPanel(ctx, 0, 0, W, H, t, false);
    } else if (mode === 'arcade_live') {
      this.drawArcadePanel(ctx, 0, 0, W, H, t, false);
    } else if (mode === 'brand_visualizer') {
      this.drawVisualizerPanel(ctx, W, H, t);
    } else {
      // 'split_gaming': Top Half = Live Playseat Telemetry & Circuit, Bottom Half = Live Arcade Duel
      this.drawPlayseatPanel(ctx, 0, 0, W, H * 0.5 - 6, t, true);

      // Divider neon bar
      ctx.fillStyle = '#0ea5e9';
      ctx.fillRect(0, H * 0.5 - 6, W, 12);
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(0, H * 0.5 - 1, W, 2);

      this.drawArcadePanel(ctx, 0, H * 0.5 + 6, W, H * 0.5 - 6, t, true);
    }

    // Fine LED cabinet grid & scanlines across the whole 2.5x5m display
    ctx.strokeStyle = 'rgba(0, 0, 0, 0.35)';
    ctx.lineWidth = 2;
    for (let x = 128; x < W; x += 128) {
      ctx.beginPath();
      ctx.moveTo(x, 0);
      ctx.lineTo(x, H);
      ctx.stroke();
    }
    for (let y = 128; y < H; y += 128) {
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(W, y);
      ctx.stroke();
    }

    this.screenTexture.needsUpdate = true;
  }

  private drawPlayseatPanel(
    ctx: CanvasRenderingContext2D,
    ox: number,
    oy: number,
    W: number,
    H: number,
    t: number,
    compact: boolean
  ) {
    ctx.save();
    ctx.beginPath();
    ctx.rect(ox, oy, W, H);
    ctx.clip();

    // Horizon sky gradient
    const sky = ctx.createLinearGradient(0, oy, 0, oy + H * 0.55);
    sky.addColorStop(0, '#020617');
    sky.addColorStop(0.6, '#0c1938');
    sky.addColorStop(1, '#1d4ed8');
    ctx.fillStyle = sky;
    ctx.fillRect(ox, oy, W, H * 0.55);

    // Asphalt ground
    const roadBg = ctx.createLinearGradient(0, oy + H * 0.55, 0, oy + H);
    roadBg.addColorStop(0, '#090d16');
    roadBg.addColorStop(1, '#1e293b');
    ctx.fillStyle = roadBg;
    ctx.fillRect(ox, oy + H * 0.55, W, H * 0.45);

    // Perspective racing track curving smoothly
    const horizonY = oy + H * 0.54;
    const curveShift = Math.sin(t * 1.4) * 75;
    const vpX = ox + W / 2 + curveShift;

    ctx.fillStyle = '#1e293b';
    ctx.beginPath();
    ctx.moveTo(vpX - 18, horizonY);
    ctx.lineTo(vpX + 18, horizonY);
    ctx.lineTo(ox + W + 40, oy + H);
    ctx.lineTo(ox - 40, oy + H);
    ctx.closePath();
    ctx.fill();

    // Animated red/white curbs & dashed center line
    const stripes = 9;
    const phase = (t * 6.5) % 1;
    for (let i = 0; i < stripes; i++) {
      const f0 = Math.pow((i + phase) / stripes, 1.8);
      const f1 = Math.pow((i + phase + 0.55) / stripes, 1.8);
      if (f1 > 1.05) continue;
      const y0 = horizonY + f0 * (oy + H - horizonY);
      const y1 = horizonY + Math.min(1, f1) * (oy + H - horizonY);

      const halfW0 = 18 + f0 * (W * 0.52);
      const halfW1 = 18 + Math.min(1, f1) * (W * 0.52);
      const cx0 = vpX + (ox + W / 2 - vpX) * f0;
      const cx1 = vpX + (ox + W / 2 - vpX) * Math.min(1, f1);

      ctx.fillStyle = i % 2 === 0 ? '#ef4444' : '#f8fafc';
      // Left curb
      ctx.beginPath();
      ctx.moveTo(cx0 - halfW0 - 14 * f0, y0);
      ctx.lineTo(cx0 - halfW0, y0);
      ctx.lineTo(cx1 - halfW1, y1);
      ctx.lineTo(cx1 - halfW1 - 14 * f1, y1);
      ctx.closePath();
      ctx.fill();

      // Right curb
      ctx.beginPath();
      ctx.moveTo(cx0 + halfW0, y0);
      ctx.lineTo(cx0 + halfW0 + 14 * f0, y0);
      ctx.lineTo(cx1 + halfW1 + 14 * f1, y1);
      ctx.lineTo(cx1 + halfW1, y1);
      ctx.closePath();
      ctx.fill();

      // Center racing line
      ctx.fillStyle = 'rgba(56, 189, 248, 0.85)';
      ctx.beginPath();
      ctx.moveTo(cx0 - 3 * f0, y0);
      ctx.lineTo(cx0 + 3 * f0, y0);
      ctx.lineTo(cx1 + 4 * f1, y1);
      ctx.lineTo(cx1 - 4 * f1, y1);
      ctx.closePath();
      ctx.fill();
    }

    // Header badge: PLAYSEAT LIVE FEED
    ctx.fillStyle = 'rgba(2, 6, 23, 0.82)';
    ctx.fillRect(ox + 18, oy + 18, W - 36, compact ? 52 : 68);
    ctx.strokeStyle = '#38bdf8';
    ctx.lineWidth = 2;
    ctx.strokeRect(ox + 18, oy + 18, W - 36, compact ? 52 : 68);

    ctx.fillStyle = '#38bdf8';
    ctx.font = `bold ${compact ? 18 : 22}px "JetBrains Mono", monospace`;
    ctx.textAlign = 'left';
    ctx.fillText('● PLAYSEAT SIM LIVE', ox + 32, oy + (compact ? 42 : 50));

    const speed = Math.round(256 + Math.sin(t * 2.2) * 32);
    ctx.fillStyle = '#facc15';
    ctx.textAlign = 'right';
    ctx.fillText(`${speed} KM/H`, ox + W - 32, oy + (compact ? 42 : 50));

    if (!compact) {
      ctx.fillStyle = '#94a3b8';
      ctx.font = '15px "JetBrains Mono", monospace';
      ctx.textAlign = 'left';
      ctx.fillText('SIM 01 vs SIM 02 · MONZA GP', ox + 32, oy + 74);
    }

    // Telemetry RPM shift-bar near bottom
    const barY = oy + H - 46;
    const rpmFrac = 0.65 + 0.3 * Math.sin(t * 3.1);
    ctx.fillStyle = 'rgba(15, 23, 42, 0.85)';
    ctx.fillRect(ox + 28, barY, W - 56, 22);
    const segs = 16;
    const segW = (W - 68) / segs;
    for (let s = 0; s < segs; s++) {
      const lit = s / segs <= rpmFrac;
      ctx.fillStyle = !lit
        ? '#1e293b'
        : s < 9
        ? '#22c55e'
        : s < 13
        ? '#f59e0b'
        : '#ef4444';
      ctx.fillRect(ox + 34 + s * segW, barY + 4, segW - 4, 14);
    }

    ctx.restore();
  }

  private drawArcadePanel(
    ctx: CanvasRenderingContext2D,
    ox: number,
    oy: number,
    W: number,
    H: number,
    t: number,
    compact: boolean
  ) {
    ctx.save();
    ctx.beginPath();
    ctx.rect(ox, oy, W, H);
    ctx.clip();

    // Retro synthwave purple/navy backdrop
    const bg = ctx.createLinearGradient(0, oy, 0, oy + H);
    bg.addColorStop(0, '#1e0b36');
    bg.addColorStop(0.55, '#09071a');
    bg.addColorStop(1, '#2e1065');
    ctx.fillStyle = bg;
    ctx.fillRect(ox, oy, W, H);

    // Animated synthwave grid floor
    const gridTop = oy + H * 0.62;
    ctx.strokeStyle = 'rgba(236, 72, 153, 0.45)';
    ctx.lineWidth = 2;
    const shiftY = (t * 48) % 36;
    for (let gy = gridTop + shiftY; gy < oy + H; gy += 36) {
      ctx.beginPath();
      ctx.moveTo(ox, gy);
      ctx.lineTo(ox + W, gy);
      ctx.stroke();
    }
    for (let gx = -W; gx <= W * 2; gx += 64) {
      ctx.beginPath();
      ctx.moveTo(ox + W / 2 + (gx - W / 2) * 0.25, gridTop);
      ctx.lineTo(ox + gx, oy + H);
      ctx.stroke();
    }

    // Header banner: ARCADE LIVE ARENA
    ctx.fillStyle = 'rgba(15, 7, 36, 0.85)';
    ctx.fillRect(ox + 18, oy + 16, W - 36, compact ? 48 : 64);
    ctx.strokeStyle = '#ec4899';
    ctx.lineWidth = 2;
    ctx.strokeRect(ox + 18, oy + 16, W - 36, compact ? 48 : 64);

    ctx.fillStyle = '#f472b6';
    ctx.font = `bold ${compact ? 18 : 22}px "JetBrains Mono", monospace`;
    ctx.textAlign = 'left';
    ctx.fillText('● ARCADE LIVE DUEL', ox + 32, oy + (compact ? 45 : 54));

    const score = 94200 + Math.floor(t * 150) % 5000;
    ctx.fillStyle = '#22d3ee';
    ctx.textAlign = 'right';
    ctx.fillText(`HI ${score}`, ox + W - 32, oy + (compact ? 45 : 54));

    // Pixel Space-Invader / Cyber Arcade sprites moving across screen
    const centerY = oy + H * 0.38;
    for (let row = 0; row < 3; row++) {
      for (let col = 0; col < 5; col++) {
        const ax = ox + 75 + col * 84 + Math.sin(t * 2.4 + row) * 28;
        const ay = centerY - 50 + row * 46;
        ctx.fillStyle = row === 0 ? '#22d3ee' : row === 1 ? '#ec4899' : '#facc15';
        ctx.fillRect(ax - 14, ay - 10, 28, 16);
        ctx.fillRect(ax - 20, ay - 2, 40, 8);
        ctx.fillStyle = '#030712';
        ctx.fillRect(ax - 8, ay - 6, 4, 4);
        ctx.fillRect(ax + 4, ay - 6, 4, 4);
      }
    }

    // Laser shots moving upward
    const shotY = oy + H * 0.78 - ((t * 280) % (H * 0.5));
    ctx.fillStyle = '#38bdf8';
    ctx.fillRect(ox + W * 0.35, shotY, 6, 22);
    ctx.fillStyle = '#f43f5e';
    ctx.fillRect(ox + W * 0.65, shotY + 60 > oy + H ? shotY - 100 : shotY + 60, 6, 22);

    // P1 / P2 Health/Combo bars
    ctx.fillStyle = '#f43f5e';
    ctx.fillRect(ox + 28, oy + H - 40, (W - 76) * 0.48, 14);
    ctx.fillStyle = '#22d3ee';
    ctx.fillRect(ox + W / 2 + 10, oy + H - 40, (W - 76) * 0.48, 14);

    ctx.restore();
  }

  private drawVisualizerPanel(
    ctx: CanvasRenderingContext2D,
    W: number,
    H: number,
    t: number
  ) {
    const grad = ctx.createLinearGradient(0, 0, 0, H);
    grad.addColorStop(0, '#020617');
    grad.addColorStop(0.5, '#001e6c');
    grad.addColorStop(1, '#020617');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, W, H);

    // Equalizer bars
    const bars = 16;
    const bw = W / bars;
    for (let i = 0; i < bars; i++) {
      const h = 140 + Math.abs(Math.sin(t * 3.5 + i * 0.55)) * 420;
      ctx.fillStyle = i % 2 === 0 ? '#38bdf8' : '#f43f5e';
      ctx.fillRect(i * bw + 6, H / 2 - h / 2, bw - 12, h);
    }

    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 34px "Plus Jakarta Sans", sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('STRUKTURA ARENA', W / 2, 110);
    ctx.font = 'bold 20px "JetBrains Mono", monospace';
    ctx.fillStyle = '#38bdf8';
    ctx.fillText('4-SIDED LED WALL · 2.50 x 5.00 M', W / 2, 150);
  }

  public update(config: StructureConfig) {
    this.config = config;
    const isNight = config.environmentMode === 'night';
    if (this.screenMat) {
      this.screenMat.emissiveIntensity = isNight ? 1.55 : 1.05;
    }
    this.ambientLights.forEach((l) => {
      l.intensity = isNight ? 2.4 : 0.4;
    });
    this.drawProjection(this.lastDrawTime * 0.001);
  }

  public setExplodedOffset(factor: number) {
    this.tubesGroup.position.y = factor * 2.2;
  }

  public dispose() {
    this.screenTexture.dispose();
    this.group.traverse((obj) => {
      if ((obj as THREE.Mesh).isMesh) {
        const mesh = obj as THREE.Mesh;
        mesh.geometry?.dispose();
        if (Array.isArray(mesh.material)) {
          mesh.material.forEach((m) => m.dispose());
        } else {
          mesh.material?.dispose();
        }
      }
    });
  }
}
