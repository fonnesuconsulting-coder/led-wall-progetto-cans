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

  private barCanvas: HTMLCanvasElement;
  private barCtx: CanvasRenderingContext2D;
  private barTexture: THREE.CanvasTexture;

  private eastCanvas: HTMLCanvasElement;
  private eastCtx: CanvasRenderingContext2D;
  private eastTexture: THREE.CanvasTexture;

  private westCanvas: HTMLCanvasElement;
  private westCtx: CanvasRenderingContext2D;
  private westTexture: THREE.CanvasTexture;

  private faceMaterials: THREE.MeshStandardMaterial[] = [];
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

    const makeCanvasTex = (w: number, h: number) => {
      const canvas = document.createElement('canvas');
      canvas.width = w;
      canvas.height = h;
      const ctx = canvas.getContext('2d')!;
      const texture = new THREE.CanvasTexture(canvas);
      texture.colorSpace = THREE.SRGBColorSpace;
      texture.anisotropy = maxAnisotropy;
      return { canvas, ctx, texture };
    };

    const bar = makeCanvasTex(512, 512);
    this.barCanvas = bar.canvas;
    this.barCtx = bar.ctx;
    this.barTexture = bar.texture;

    const east = makeCanvasTex(512, 1024);
    this.eastCanvas = east.canvas;
    this.eastCtx = east.ctx;
    this.eastTexture = east.texture;

    const west = makeCanvasTex(512, 1024);
    this.westCanvas = west.canvas;
    this.westCtx = west.ctx;
    this.westTexture = west.texture;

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
    const alcoveMat = new THREE.MeshStandardMaterial({
      color: 0x0b1120,
      metalness: 0.65,
      roughness: 0.48,
    });
    const accentLedMat = new THREE.MeshBasicMaterial({
      color: 0x38bdf8,
    });

    // Determine which sides have bar counters:
    // On bar sides, LED wall is cut to upper half (Y = 2.54..4.84m) and lower half is recessed for 2 fridges inside
    const hasBarSouth = config.showBarCounters;
    const hasBarNorth =
      config.showBarCounters &&
      (config.barCounterPlacement === 'front_and_back' ||
        config.barCounterPlacement === 'four_sides');
    const hasBarEast =
      config.showBarCounters && config.barCounterPlacement === 'four_sides';
    const hasBarWest =
      config.showBarCounters && config.barCounterPlacement === 'four_sides';

    const splitY = H * 0.484; // 2.42m soffit underside (clears 2.16m fridges cleanly)
    const beamH = 0.12; // 2.42m .. 2.54m horizontal steel divider beam
    const upperBottomY = splitY + beamH; // 2.54m

    // 1. Ground Plinth: corner column bases + side plinth rails on non-bar sides (leaving bar fridge alcoves flush at Y = 0)
    const plinthH = 0.16;
    const colSize = 0.15;
    const halfSpan = W / 2 - colSize / 2;

    if (!hasBarSouth && !hasBarNorth && !hasBarEast && !hasBarWest) {
      const plinth = new THREE.Mesh(
        new THREE.BoxGeometry(W + 0.18, plinthH, W + 0.18),
        frameMat
      );
      plinth.position.y = plinthH / 2;
      plinth.castShadow = true;
      plinth.receiveShadow = true;
      this.coreGroup.add(plinth);

      const baseStrip = new THREE.Mesh(
        new THREE.BoxGeometry(W + 0.20, 0.025, W + 0.20),
        accentLedMat
      );
      baseStrip.position.y = plinthH + 0.012;
      this.coreGroup.add(baseStrip);
    } else {
      // Corner shoes under the 4 truss columns
      const shoeGeo = new THREE.BoxGeometry(colSize + 0.16, plinthH, colSize + 0.16);
      [
        [-1, -1],
        [-1, 1],
        [1, -1],
        [1, 1],
      ].forEach(([sx, sz]) => {
        const shoe = new THREE.Mesh(shoeGeo, frameMat);
        shoe.position.set(sx * halfSpan, plinthH / 2, sz * halfSpan);
        shoe.castShadow = true;
        shoe.receiveShadow = true;
        this.coreGroup.add(shoe);
      });

      // Side plinth + cyan LED halo along non-bar sides (East & West)
      const railSpan = W - colSize * 2;
      if (!hasBarEast) {
        const eastRail = new THREE.Mesh(
          new THREE.BoxGeometry(0.24, plinthH, railSpan),
          frameMat
        );
        eastRail.position.set(W / 2 - 0.03, plinthH / 2, 0);
        eastRail.castShadow = true;
        eastRail.receiveShadow = true;
        this.coreGroup.add(eastRail);

        const eastLed = new THREE.Mesh(
          new THREE.BoxGeometry(0.25, 0.024, railSpan),
          accentLedMat
        );
        eastLed.position.set(W / 2 - 0.03, plinthH + 0.012, 0);
        this.coreGroup.add(eastLed);
      }
      if (!hasBarWest) {
        const westRail = new THREE.Mesh(
          new THREE.BoxGeometry(0.24, plinthH, railSpan),
          frameMat
        );
        westRail.position.set(-W / 2 + 0.03, plinthH / 2, 0);
        westRail.castShadow = true;
        westRail.receiveShadow = true;
        this.coreGroup.add(westRail);

        const westLed = new THREE.Mesh(
          new THREE.BoxGeometry(0.25, 0.024, railSpan),
          accentLedMat
        );
        westLed.position.set(-W / 2 + 0.03, plinthH + 0.012, 0);
        this.coreGroup.add(westLed);
      }
    }

    // 2. 4 Structural Corner Truss Columns (H = 5.00m)
    const colGeo = new THREE.BoxGeometry(colSize, H, colSize);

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

    // 3. Top Structural Crown Header & Cap (Y = 4.84m to 5.00m)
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

    // Top Crimson LED Crown Ring
    const topLedRing = new THREE.Mesh(
      new THREE.BoxGeometry(W + 0.10, 0.024, W + 0.10),
      new THREE.MeshBasicMaterial({ color: 0xf43f5e })
    );
    topLedRing.position.y = H - 0.03;
    this.coreGroup.add(topLedRing);

    // 4. Inner Structural Backing Core
    // Upper half (above splitY) spans full width & depth so all 4 upper LED faces are solid
    const upperCoreH = H - crownH - splitY;
    const upperCoreBox = new THREE.Mesh(
      new THREE.BoxGeometry(W - 0.18, upperCoreH, W - 0.18),
      trimMat
    );
    upperCoreBox.position.y = splitY + upperCoreH / 2;
    upperCoreBox.castShadow = true;
    upperCoreBox.receiveShadow = true;
    this.coreGroup.add(upperCoreBox);

    // Lower half spine (recessed inward along bar sides to create fridge alcoves)
    const lowerCoreW = hasBarEast || hasBarWest ? 1.12 : W - 0.18;
    const lowerCoreD = hasBarSouth || hasBarNorth ? 1.12 : W - 0.18;
    const lowerCoreBox = new THREE.Mesh(
      new THREE.BoxGeometry(lowerCoreW, splitY, lowerCoreD),
      alcoveMat
    );
    lowerCoreBox.position.y = splitY / 2;
    lowerCoreBox.castShadow = true;
    lowerCoreBox.receiveShadow = true;
    this.coreGroup.add(lowerCoreBox);

    // Full-height side backing plates behind East/West full-height screens when South/North are recessed
    if ((hasBarSouth || hasBarNorth) && !hasBarEast) {
      const eastBack = new THREE.Mesh(
        new THREE.BoxGeometry(0.10, splitY, W - 0.20),
        trimMat
      );
      eastBack.position.set(W / 2 - 0.12, splitY / 2, 0);
      eastBack.castShadow = true;
      eastBack.receiveShadow = true;
      this.coreGroup.add(eastBack);
    }
    if ((hasBarSouth || hasBarNorth) && !hasBarWest) {
      const westBack = new THREE.Mesh(
        new THREE.BoxGeometry(0.10, splitY, W - 0.20),
        trimMat
      );
      westBack.position.set(-W / 2 + 0.12, splitY / 2, 0);
      westBack.castShadow = true;
      westBack.receiveShadow = true;
      this.coreGroup.add(westBack);
    }

    // Horizontal steel divider beams + LED trim separating lower fridge alcove from upper LED Wall
    const dividerBeamLen = W - colSize * 2;
    const addBarSideDivider = (posX: number, posZ: number, rotY: number) => {
      const beam = new THREE.Mesh(
        new THREE.BoxGeometry(dividerBeamLen, beamH, 0.16),
        frameMat
      );
      beam.position.set(posX, splitY + beamH / 2, posZ);
      beam.rotation.y = rotY;
      beam.castShadow = true;
      this.coreGroup.add(beam);

      const ledLine = new THREE.Mesh(
        new THREE.BoxGeometry(dividerBeamLen, 0.022, 0.022),
        accentLedMat
      );
      ledLine.position.set(
        posX + Math.sin(rotY) * 0.082,
        splitY + beamH * 0.5,
        posZ + Math.cos(rotY) * 0.082
      );
      ledLine.rotation.y = rotY;
      this.coreGroup.add(ledLine);
    };

    const faceEdgeZ = W / 2 - 0.06;
    if (hasBarSouth) addBarSideDivider(0, faceEdgeZ, 0);
    if (hasBarNorth) addBarSideDivider(0, -faceEdgeZ, Math.PI);
    if (hasBarEast) addBarSideDivider(faceEdgeZ, 0, Math.PI / 2);
    if (hasBarWest) addBarSideDivider(-faceEdgeZ, 0, -Math.PI / 2);

    this.faceMaterials = [];

    // 5. 4 Outward-Facing LED Wall Screens
    // - Bar sides: upper half only (Y = 2.54m .. 4.84m, H = 2.30m) above the 2 tucked fridges
    // - Gaming sides (East / West): full height (Y = 0.18m .. 4.84m, H = 4.66m)
    const screenW = W - 0.22; // 2.28m crisp LED area framed by corner trusses
    const fullScreenH = H - 0.34; // 4.66m
    const fullScreenY = plinthH + 0.02 + fullScreenH / 2;
    const upperScreenH = H - crownH - upperBottomY; // 2.30m
    const upperScreenY = upperBottomY + upperScreenH / 2; // 3.69m
    const faceOffset = W / 2 - 0.04;

    const createFaceMat = (tex: THREE.CanvasTexture) =>
      new THREE.MeshStandardMaterial({
        map: tex,
        emissiveMap: tex,
        emissive: new THREE.Color(0xffffff),
        emissiveIntensity: isNight ? 1.55 : 1.05,
        roughness: 0.22,
        metalness: 0.15,
      });

    const showGaming =
      config.showGamingZones && config.ledProjectionMode !== 'brand_visualizer';

    const fullScreenGeo = new THREE.PlaneGeometry(screenW, fullScreenH);
    const upperScreenGeo = new THREE.PlaneGeometry(screenW, upperScreenH);

    const faces = [
      {
        pos: [0, hasBarSouth ? upperScreenY : fullScreenY, faceOffset],
        rotY: 0,
        geo: hasBarSouth ? upperScreenGeo : fullScreenGeo,
        tex: !hasBarSouth && showGaming ? this.eastTexture : this.barTexture,
        lightHex: !hasBarSouth && showGaming ? 0x38bdf8 : 0x38bdf8,
      }, // South (+Z)
      {
        pos: [0, hasBarNorth ? upperScreenY : fullScreenY, -faceOffset],
        rotY: Math.PI,
        geo: hasBarNorth ? upperScreenGeo : fullScreenGeo,
        tex: !hasBarNorth && showGaming ? this.westTexture : this.barTexture,
        lightHex: !hasBarNorth && showGaming ? 0xec4899 : 0x38bdf8,
      }, // North (-Z)
      {
        pos: [faceOffset, hasBarEast ? upperScreenY : fullScreenY, 0],
        rotY: Math.PI / 2,
        geo: hasBarEast ? upperScreenGeo : fullScreenGeo,
        tex: !hasBarEast && showGaming ? this.eastTexture : this.barTexture,
        lightHex: !hasBarEast && showGaming ? 0x38bdf8 : 0xf59e0b,
      }, // East (+X - facing Playseats)
      {
        pos: [-faceOffset, hasBarWest ? upperScreenY : fullScreenY, 0],
        rotY: -Math.PI / 2,
        geo: hasBarWest ? upperScreenGeo : fullScreenGeo,
        tex: !hasBarWest && showGaming ? this.westTexture : this.barTexture,
        lightHex: !hasBarWest && showGaming ? 0xec4899 : 0xf59e0b,
      }, // West (-X - facing Buzzer Podiums)
    ];

    faces.forEach((f) => {
      const mat = createFaceMat(f.tex);
      this.faceMaterials.push(mat);

      const screen = new THREE.Mesh(f.geo, mat);
      screen.position.set(f.pos[0], f.pos[1], f.pos[2]);
      screen.rotation.y = f.rotY;
      this.coreGroup.add(screen);

      // Subtle outward glow light from each screen face
      const pLight = new THREE.PointLight(
        f.lightHex,
        isNight ? 2.4 : 0.4,
        7.5
      );
      pLight.position.set(
        f.pos[0] + Math.sin(f.rotY) * 0.6,
        f.pos[1],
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

  private drawCabinetGrid(ctx: CanvasRenderingContext2D, W: number, H: number) {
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
  }

  private drawProjection(t: number) {
    const mode: LedProjectionMode = this.config.ledProjectionMode || 'split_gaming';

    // 1. Bar-Facing Sides (South / North): Upper-Half Bar & Beverage Lounge Visual (512x512 square)
    const barW = this.barCanvas.width;
    const barH = this.barCanvas.height;
    this.drawBarLoungePanel(this.barCtx, barW, barH, t);
    this.drawCabinetGrid(this.barCtx, barW, barH);
    this.barTexture.needsUpdate = true;

    // 2. East Side (+X - Playseat Simulators, 512x1024 full height)
    const eastW = this.eastCanvas.width;
    const eastH = this.eastCanvas.height;
    this.eastCtx.fillStyle = '#030712';
    this.eastCtx.fillRect(0, 0, eastW, eastH);
    if (mode === 'arcade_live') {
      this.drawArcadePanel(this.eastCtx, 0, 0, eastW, eastH, t, false);
    } else if (mode === 'brand_visualizer') {
      this.drawBarLoungePanel(this.eastCtx, eastW, eastH, t);
    } else {
      // 'split_gaming' or 'playseat_live' -> Live Playseat Racing feed facing the 2 Playseats
      this.drawPlayseatPanel(this.eastCtx, 0, 0, eastW, eastH, t, false);
    }
    this.drawCabinetGrid(this.eastCtx, eastW, eastH);
    this.eastTexture.needsUpdate = true;

    // 3. West Side (-X - Buzzer Podiums, 512x1024 full height)
    const westW = this.westCanvas.width;
    const westH = this.westCanvas.height;
    this.westCtx.fillStyle = '#030712';
    this.westCtx.fillRect(0, 0, westW, westH);
    if (mode === 'playseat_live') {
      this.drawPlayseatPanel(this.westCtx, 0, 0, westW, westH, t, false);
    } else if (mode === 'brand_visualizer') {
      this.drawBarLoungePanel(this.westCtx, westW, westH, t);
    } else {
      // 'split_gaming' or 'arcade_live' -> Live Bizz Buzzer feed on West side
      this.drawArcadePanel(this.westCtx, 0, 0, westW, westH, t, false);
    }
    this.drawCabinetGrid(this.westCtx, westW, westH);
    this.westTexture.needsUpdate = true;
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

    // Deep slate/violet interactive game-show backdrop
    const bg = ctx.createLinearGradient(0, oy, 0, oy + H);
    bg.addColorStop(0, '#170930');
    bg.addColorStop(0.55, '#070b1a');
    bg.addColorStop(1, '#1e1042');
    ctx.fillStyle = bg;
    ctx.fillRect(ox, oy, W, H);

    // Subtle animated stage grid at the bottom
    const gridTop = oy + H * 0.64;
    ctx.strokeStyle = 'rgba(236, 72, 153, 0.35)';
    ctx.lineWidth = 2;
    const shiftY = (t * 40) % 36;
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

    // Header banner: BIZZ BUZZER LIVE CHALLENGE
    ctx.fillStyle = 'rgba(15, 7, 36, 0.85)';
    ctx.fillRect(ox + 18, oy + 16, W - 36, compact ? 48 : 64);
    ctx.strokeStyle = '#ec4899';
    ctx.lineWidth = 2;
    ctx.strokeRect(ox + 18, oy + 16, W - 36, compact ? 48 : 64);

    ctx.fillStyle = '#f472b6';
    ctx.font = `bold ${compact ? 17 : 21}px "JetBrains Mono", monospace`;
    ctx.textAlign = 'left';
    ctx.fillText('● BIZZ BUZZER LIVE', ox + 32, oy + (compact ? 45 : 54));

    const roundSec = (12.4 - ((t * 1.3) % 12)).toFixed(1);
    ctx.fillStyle = '#22d3ee';
    ctx.textAlign = 'right';
    ctx.fillText(`${roundSec}s`, ox + W - 32, oy + (compact ? 45 : 54));

    // 5 Colored Buzzer Target Rings matching the 5 colored buttons on each podium
    const buzzers = [
      { color: '#ef4444', dx: -0.28, dy: -0.14 },
      { color: '#38bdf8', dx: 0.28, dy: -0.14 },
      { color: '#ec4899', dx: 0, dy: 0 },
      { color: '#facc15', dx: -0.28, dy: 0.14 },
      { color: '#22c55e', dx: 0.28, dy: 0.14 },
    ];
    const centerX = ox + W / 2;
    const centerY = oy + H * (compact ? 0.48 : 0.45);
    const activeIdx = Math.floor(t * 2.4) % buzzers.length;

    buzzers.forEach((b, idx) => {
      const bx = centerX + b.dx * W;
      const by = centerY + b.dy * H * 0.72;
      const isActive = idx === activeIdx;
      const baseR = idx === 2 ? (compact ? 22 : 30) : (compact ? 17 : 23);

      // Outer pulse ring on active buzzer
      if (isActive) {
        const pulseR = baseR + 8 + Math.sin(t * 10) * 5;
        ctx.strokeStyle = b.color;
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.arc(bx, by, pulseR, 0, Math.PI * 2);
        ctx.stroke();
      }

      // Metallic collar
      ctx.fillStyle = '#1e293b';
      ctx.beginPath();
      ctx.arc(bx, by, baseR + 5, 0, Math.PI * 2);
      ctx.fill();

      // Colored dome cap
      ctx.fillStyle = b.color;
      ctx.globalAlpha = isActive ? 1 : 0.65;
      ctx.beginPath();
      ctx.arc(bx, by, baseR, 0, Math.PI * 2);
      ctx.fill();
      ctx.globalAlpha = 1;

      // Specular highlight
      ctx.fillStyle = 'rgba(255,255,255,0.45)';
      ctx.beginPath();
      ctx.arc(bx - baseR * 0.28, by - baseR * 0.28, baseR * 0.26, 0, Math.PI * 2);
      ctx.fill();
    });

    // P1 vs P2 Buzzer Reaction Score Bars
    const p1Pct = 0.42 + 0.12 * Math.sin(t * 1.7);
    const p2Pct = 0.42 + 0.12 * Math.cos(t * 1.7);
    ctx.fillStyle = '#ec4899';
    ctx.fillRect(ox + 28, oy + H - 40, (W - 76) * p1Pct, 14);
    ctx.fillStyle = '#22d3ee';
    ctx.fillRect(ox + W / 2 + 10, oy + H - 40, (W - 76) * p2Pct, 14);

    ctx.restore();
  }

  private drawBarLoungePanel(
    ctx: CanvasRenderingContext2D,
    W: number,
    H: number,
    t: number
  ) {
    const isHalf = H <= 600;

    // Deep architectural night-blue & slate gradient (no gaming content)
    const grad = ctx.createLinearGradient(0, 0, 0, H);
    grad.addColorStop(0, '#020617');
    grad.addColorStop(0.45, '#0a1c42');
    grad.addColorStop(0.85, '#07132c');
    grad.addColorStop(1, '#020617');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, W, H);

    // Subtle geometric rhombus backdrop echoing the 4 corner cans
    ctx.save();
    ctx.strokeStyle = 'rgba(56, 189, 248, 0.14)';
    ctx.lineWidth = 2;
    const cell = isHalf ? 96 : 128;
    for (let y = 0; y < H + cell; y += cell) {
      for (let x = 0; x < W + cell; x += cell) {
        ctx.beginPath();
        ctx.moveTo(x, y - cell / 2);
        ctx.lineTo(x + cell / 2, y);
        ctx.lineTo(x, y + cell / 2);
        ctx.lineTo(x - cell / 2, y);
        ctx.closePath();
        ctx.stroke();
      }
    }
    ctx.restore();

    // Smooth ambient kinetic audio/light wave bars across the middle
    const bars = 18;
    const bw = (W - 64) / bars;
    const waveCenterY = H * (isHalf ? 0.57 : 0.56);
    const waveBase = isHalf ? 46 : 90;
    const waveAmp = isHalf ? 130 : 280;

    for (let i = 0; i < bars; i++) {
      const wave =
        0.35 +
        0.65 * Math.abs(Math.sin(t * 2.1 + i * 0.42)) *
          Math.abs(Math.cos(t * 1.1 - i * 0.2));
      const h = waveBase + wave * waveAmp;
      const barGrad = ctx.createLinearGradient(0, waveCenterY - h / 2, 0, waveCenterY + h / 2);
      barGrad.addColorStop(0, '#38bdf8');
      barGrad.addColorStop(0.5, '#e2e8f0');
      barGrad.addColorStop(1, '#f59e0b');
      ctx.fillStyle = barGrad;
      ctx.fillRect(32 + i * bw + 4, waveCenterY - h / 2, bw - 8, h);
    }

    // Minimalist Beverage / Lounge Header
    const brandTitle =
      this.config.canBrandText && this.config.canBrandText.trim().length > 0
        ? this.config.canBrandText.trim().toUpperCase()
        : 'STRUKTURA BAR';

    const headerTop = isHalf ? 28 : 70;
    const headerH = isHalf ? 92 : 118;
    ctx.fillStyle = 'rgba(2, 6, 23, 0.78)';
    ctx.fillRect(36, headerTop, W - 72, headerH);
    ctx.strokeStyle = 'rgba(56, 189, 248, 0.65)';
    ctx.lineWidth = 2;
    ctx.strokeRect(36, headerTop, W - 72, headerH);

    ctx.fillStyle = '#ffffff';
    ctx.font = `bold ${isHalf ? 30 : 34}px "Plus Jakarta Sans", sans-serif`;
    ctx.textAlign = 'center';
    ctx.fillText(brandTitle, W / 2, headerTop + (isHalf ? 44 : 56));

    ctx.fillStyle = '#f59e0b';
    ctx.font = `bold ${isHalf ? 15 : 17}px "JetBrains Mono", monospace`;
    ctx.fillText('DRINKS · VIP LOUNGE · MUSIC', W / 2, headerTop + (isHalf ? 76 : 94));

    // Bottom clean architectural lounge footer
    const footerH = isHalf ? 48 : 62;
    const footerY = H - (isHalf ? 74 : 118);
    ctx.fillStyle = 'rgba(2, 6, 23, 0.8)';
    ctx.fillRect(48, footerY, W - 96, footerH);
    ctx.strokeStyle = 'rgba(245, 158, 11, 0.55)';
    ctx.lineWidth = 1.5;
    ctx.strokeRect(48, footerY, W - 96, footerH);

    ctx.fillStyle = '#cbd5e1';
    ctx.font = `bold ${isHalf ? 16 : 18}px "JetBrains Mono", monospace`;
    ctx.fillText('MAIN BAR STATION', W / 2, footerY + footerH * 0.64);
  }

  public update(config: StructureConfig) {
    const needsRebuild =
      this.config.showGamingZones !== config.showGamingZones ||
      this.config.ledProjectionMode !== config.ledProjectionMode ||
      this.config.showBarCounters !== config.showBarCounters ||
      this.config.barCounterPlacement !== config.barCounterPlacement ||
      this.config.showBarFridges !== config.showBarFridges;

    this.config = config;
    if (needsRebuild) {
      this.build(config);
    }

    const isNight = config.environmentMode === 'night';
    this.faceMaterials.forEach((mat) => {
      mat.emissiveIntensity = isNight ? 1.55 : 1.05;
    });
    this.ambientLights.forEach((l) => {
      l.intensity = isNight ? 2.4 : 0.4;
    });
    this.drawProjection(Math.max(0, this.lastDrawTime) * 0.001);
  }

  public setExplodedOffset(factor: number) {
    this.tubesGroup.position.y = factor * 2.2;
  }

  public dispose() {
    this.barTexture.dispose();
    this.eastTexture.dispose();
    this.westTexture.dispose();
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
