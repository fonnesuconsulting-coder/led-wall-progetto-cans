import * as THREE from 'three';
import { StructureConfig } from '../types/config';

/**
 * Gaming Zones positioned on the 2 bar-free sides of the pavilion:
 * - East Side (+X): 2 Playseat Racing Simulators on an illuminated sim-racing deck facing the central LED Wall
 * - West Side (-X): 2 Upright Arcade Cabinets on an illuminated arcade deck linked to the central LED Wall
 */
export class GamingZonesCluster {
  public group: THREE.Group;
  public playseatGroup: THREE.Group;
  public arcadeGroup: THREE.Group;

  private arcadeScreenCanvas: HTMLCanvasElement;
  private arcadeScreenCtx: CanvasRenderingContext2D;
  private arcadeScreenTex: THREE.CanvasTexture;
  private lastDrawTime = -1;

  constructor(public config: StructureConfig, maxAnisotropy = 8) {
    this.group = new THREE.Group();
    this.group.name = 'GamingZonesCluster';

    this.playseatGroup = new THREE.Group();
    this.playseatGroup.name = 'PlayseatZoneEast';

    this.arcadeGroup = new THREE.Group();
    this.arcadeGroup.name = 'ArcadeZoneWest';

    this.group.add(this.playseatGroup);
    this.group.add(this.arcadeGroup);

    this.arcadeScreenCanvas = document.createElement('canvas');
    this.arcadeScreenCanvas.width = 256;
    this.arcadeScreenCanvas.height = 256;
    this.arcadeScreenCtx = this.arcadeScreenCanvas.getContext('2d')!;
    this.arcadeScreenTex = new THREE.CanvasTexture(this.arcadeScreenCanvas);
    this.arcadeScreenTex.colorSpace = THREE.SRGBColorSpace;
    this.arcadeScreenTex.anisotropy = maxAnisotropy;

    this.build(config);
    this.drawArcadeScreen(0);
  }

  private build(config: StructureConfig) {
    this.playseatGroup.clear();
    this.arcadeGroup.clear();

    if (!config.showGamingZones) return;

    const W = config.totalWidth; // e.g. 10.0m
    const sideOffset = W / 2 - 1.35; // ~3.65m from center (leaves clear space inside pavilion & clean distance to LED wall at ±1.25m)
    const ledHalfW = (config.ledWallWidth || 2.5) / 2;
    const isNight = config.environmentMode === 'night';

    // 1. EAST SIDE (+X): 2 PLAYSEAT RACING SIMULATORS (facing inward -X toward the East LED Wall screen)
    this.buildPlayseatZone(sideOffset, ledHalfW, isNight);

    // 2. WEST SIDE (-X): 2 UPRIGHT ARCADE CABINETS (facing outward -X on West plaza, backed by West LED Wall projection)
    this.buildArcadeZone(-sideOffset, -ledHalfW, isNight);
  }

  private buildPlayseatZone(zoneX: number, ledEdgeX: number, isNight: boolean) {
    const deckMat = new THREE.MeshStandardMaterial({
      color: 0x0f172a,
      metalness: 0.72,
      roughness: 0.34,
    });
    const trimMat = new THREE.MeshStandardMaterial({
      color: 0xcbd5e1,
      metalness: 0.94,
      roughness: 0.16,
    });
    const cyanLedMat = new THREE.MeshBasicMaterial({ color: 0x38bdf8 });

    // Raised Sim-Racing Deck (1.85m deep x 4.60m long x 0.08m high)
    const deck = new THREE.Mesh(new THREE.BoxGeometry(1.85, 0.08, 4.6), deckMat);
    deck.position.set(zoneX, 0.04, 0);
    deck.castShadow = true;
    deck.receiveShadow = true;
    this.playseatGroup.add(deck);

    const deckTrim = new THREE.Mesh(new THREE.BoxGeometry(1.89, 0.03, 4.64), trimMat);
    deckTrim.position.set(zoneX, 0.065, 0);
    this.playseatGroup.add(deckTrim);

    const deckLed = new THREE.Mesh(new THREE.BoxGeometry(1.90, 0.016, 4.65), cyanLedMat);
    deckLed.position.set(zoneX, 0.025, 0);
    this.playseatGroup.add(deckLed);

    // Floor Projection Data Conduit linking Playseats -> Central LED Wall Base
    const conduitLen = Math.max(0.4, zoneX - 0.92 - ledEdgeX);
    [-0.9, 0.9].forEach((cz) => {
      const conduit = new THREE.Mesh(
        new THREE.BoxGeometry(conduitLen, 0.02, 0.12),
        deckMat
      );
      conduit.position.set(ledEdgeX + conduitLen / 2, 0.01, cz);
      this.playseatGroup.add(conduit);

      const conduitGlow = new THREE.Mesh(
        new THREE.BoxGeometry(conduitLen, 0.024, 0.028),
        cyanLedMat
      );
      conduitGlow.position.set(ledEdgeX + conduitLen / 2, 0.012, cz);
      this.playseatGroup.add(conduitGlow);
    });

    // Two Playseat Racing Simulators side-by-side at Z = -1.15m & +1.15m
    [-1.15, 1.15].forEach((pz, idx) => {
      const rig = this.createPlayseatRig(idx === 0 ? 0x38bdf8 : 0xf43f5e, isNight);
      rig.position.set(zoneX + 0.05, 0.08, pz);
      // Face -X (inward directly toward the 5m LED Wall!)
      rig.rotation.y = -Math.PI / 2;
      this.playseatGroup.add(rig);
    });
  }

  private createPlayseatRig(accentHex: number, isNight: boolean): THREE.Group {
    const rig = new THREE.Group();

    const tubeMat = new THREE.MeshStandardMaterial({
      color: 0x1e293b,
      metalness: 0.88,
      roughness: 0.25,
    });
    const seatMat = new THREE.MeshStandardMaterial({
      color: 0x111827,
      metalness: 0.12,
      roughness: 0.82,
    });
    const stripeMat = new THREE.MeshStandardMaterial({
      color: accentHex,
      metalness: 0.35,
      roughness: 0.4,
    });
    const alloyMat = new THREE.MeshStandardMaterial({
      color: 0xe2e8f0,
      metalness: 0.95,
      roughness: 0.14,
    });
    const ledMat = new THREE.MeshBasicMaterial({ color: accentHex });

    // 1. Base tubular steel rails (along Z: local +Z is forward toward wheel & pedals)
    [-0.24, 0.24].forEach((rx) => {
      const rail = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.05, 1.38), tubeMat);
      rail.position.set(rx, 0.03, 0);
      rail.castShadow = true;
      rig.add(rail);
    });
    [-0.58, 0.0, 0.58].forEach((rz) => {
      const cross = new THREE.Mesh(new THREE.BoxGeometry(0.54, 0.04, 0.05), tubeMat);
      cross.position.set(0, 0.03, rz);
      rig.add(cross);
    });

    // 2. Sculpted Racing Bucket Seat (rear: local Z = -0.35)
    const cushion = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.10, 0.48), seatMat);
    cushion.position.set(0, 0.22, -0.34);
    cushion.rotation.x = -0.08;
    cushion.castShadow = true;
    rig.add(cushion);

    const backrest = new THREE.Mesh(new THREE.BoxGeometry(0.44, 0.68, 0.10), seatMat);
    backrest.position.set(0, 0.54, -0.56);
    backrest.rotation.x = -0.22;
    backrest.castShadow = true;
    rig.add(backrest);

    // Side thigh & shoulder bolsters + accent stripe
    [-0.23, 0.23].forEach((bx) => {
      const bolster = new THREE.Mesh(new THREE.BoxGeometry(0.07, 0.16, 0.46), seatMat);
      bolster.position.set(bx, 0.27, -0.34);
      rig.add(bolster);

      const shoulderWing = new THREE.Mesh(new THREE.BoxGeometry(0.07, 0.34, 0.14), seatMat);
      shoulderWing.position.set(bx, 0.64, -0.54);
      shoulderWing.rotation.x = -0.22;
      rig.add(shoulderWing);
    });

    const stripe = new THREE.Mesh(new THREE.BoxGeometry(0.10, 0.60, 0.02), stripeMat);
    stripe.position.set(0, 0.55, -0.50);
    stripe.rotation.x = -0.22;
    rig.add(stripe);

    const headrest = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.18, 0.11), seatMat);
    headrest.position.set(0, 0.90, -0.63);
    headrest.rotation.x = -0.15;
    rig.add(headrest);

    // 3. Angled Pedal Plate & 3 Brushed Aluminum Pedals (front: local Z = +0.54)
    const pedalPlate = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.03, 0.32), tubeMat);
    pedalPlate.position.set(0, 0.12, 0.52);
    pedalPlate.rotation.x = -0.32;
    rig.add(pedalPlate);

    [-0.11, 0, 0.11].forEach((px) => {
      const pedal = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.14, 0.02), alloyMat);
      pedal.position.set(px, 0.20, 0.56);
      pedal.rotation.x = -0.45;
      rig.add(pedal);
    });

    // 4. Steering Wheel Column, Direct-Drive Motor & GT Racing Wheel
    const column = new THREE.Mesh(new THREE.BoxGeometry(0.07, 0.64, 0.07), tubeMat);
    column.position.set(0, 0.36, 0.30);
    column.rotation.x = -0.32;
    column.castShadow = true;
    rig.add(column);

    const wheelDeck = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.04, 0.22), tubeMat);
    wheelDeck.position.set(0, 0.64, 0.22);
    wheelDeck.rotation.x = 0.25;
    rig.add(wheelDeck);

    const servoMotor = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.14, 0.18), alloyMat);
    servoMotor.position.set(0, 0.72, 0.20);
    servoMotor.rotation.x = 0.25;
    rig.add(servoMotor);

    // Steering Wheel Rim
    const wheelRim = new THREE.Mesh(
      new THREE.TorusGeometry(0.14, 0.02, 10, 24),
      seatMat
    );
    wheelRim.position.set(0, 0.75, 0.08);
    wheelRim.rotation.x = 0.25;
    rig.add(wheelRim);

    const wheelCenter = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.06, 0.025), ledMat);
    wheelCenter.position.set(0, 0.75, 0.08);
    wheelCenter.rotation.x = 0.25;
    rig.add(wheelCenter);

    // Side Gear Shifter Arm & Knob
    const shifterArm = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.26, 0.04), tubeMat);
    shifterArm.position.set(0.28, 0.38, 0.06);
    rig.add(shifterArm);

    const shifterKnob = new THREE.Mesh(new THREE.SphereGeometry(0.032, 12, 12), stripeMat);
    shifterKnob.position.set(0.28, 0.54, 0.06);
    rig.add(shifterKnob);

    if (isNight) {
      const rigGlow = new THREE.PointLight(accentHex, 0.8, 2.5);
      rigGlow.position.set(0, 0.35, 0);
      rig.add(rigGlow);
    }

    return rig;
  }

  private buildArcadeZone(zoneX: number, ledEdgeX: number, isNight: boolean) {
    const deckMat = new THREE.MeshStandardMaterial({
      color: 0x0f172a,
      metalness: 0.72,
      roughness: 0.34,
    });
    const trimMat = new THREE.MeshStandardMaterial({
      color: 0xcbd5e1,
      metalness: 0.94,
      roughness: 0.16,
    });
    const pinkLedMat = new THREE.MeshBasicMaterial({ color: 0xec4899 });

    // Raised Arcade Platform (1.60m deep x 4.20m long x 0.08m high)
    const deck = new THREE.Mesh(new THREE.BoxGeometry(1.60, 0.08, 4.20), deckMat);
    deck.position.set(zoneX, 0.04, 0);
    deck.castShadow = true;
    deck.receiveShadow = true;
    this.arcadeGroup.add(deck);

    const deckTrim = new THREE.Mesh(new THREE.BoxGeometry(1.64, 0.03, 4.24), trimMat);
    deckTrim.position.set(zoneX, 0.065, 0);
    this.arcadeGroup.add(deckTrim);

    const deckLed = new THREE.Mesh(new THREE.BoxGeometry(1.65, 0.016, 4.25), pinkLedMat);
    deckLed.position.set(zoneX, 0.025, 0);
    this.arcadeGroup.add(deckLed);

    // Floor Projection Data Conduit linking Arcades -> Central LED Wall Base
    const conduitLen = Math.max(0.4, Math.abs(ledEdgeX - (zoneX + 0.80)));
    [-0.9, 0.9].forEach((cz) => {
      const conduit = new THREE.Mesh(
        new THREE.BoxGeometry(conduitLen, 0.02, 0.12),
        deckMat
      );
      conduit.position.set(ledEdgeX - conduitLen / 2, 0.01, cz);
      this.arcadeGroup.add(conduit);

      const conduitGlow = new THREE.Mesh(
        new THREE.BoxGeometry(conduitLen, 0.024, 0.028),
        pinkLedMat
      );
      conduitGlow.position.set(ledEdgeX - conduitLen / 2, 0.012, cz);
      this.arcadeGroup.add(conduitGlow);
    });

    // Two Upright Arcade Cabinets side-by-side at Z = -1.05m & +1.05m
    [-1.05, 1.05].forEach((az, idx) => {
      const cab = this.createArcadeCabinet(idx === 0 ? 0xec4899 : 0x22d3ee, isNight);
      cab.position.set(zoneX + 0.10, 0.08, az);
      // Face outward (-X) so walk-up visitors play with the West LED Wall projecting live behind them
      cab.rotation.y = -Math.PI / 2;
      this.arcadeGroup.add(cab);
    });
  }

  private createArcadeCabinet(accentHex: number, isNight: boolean): THREE.Group {
    const cab = new THREE.Group();
    const cabW = 0.78;
    const cabH = 1.92;
    const cabD = 0.76;

    const bodyMat = new THREE.MeshStandardMaterial({
      color: 0x111827,
      metalness: 0.45,
      roughness: 0.42,
    });
    const trimMat = new THREE.MeshBasicMaterial({ color: accentHex });
    const deckMat = new THREE.MeshStandardMaterial({
      color: 0x1e293b,
      metalness: 0.6,
      roughness: 0.3,
    });

    // 1. Iconic Upright Arcade Side-Profile Shape (ExtrudeGeometry)
    const profile = new THREE.Shape();
    profile.moveTo(-cabD / 2, 0);
    profile.lineTo(cabD / 2 - 0.08, 0);
    profile.lineTo(cabD / 2 - 0.08, 0.90); // lower front
    profile.lineTo(cabD / 2 + 0.08, 0.96); // jutting control deck
    profile.lineTo(cabD / 2 + 0.08, 1.05);
    profile.lineTo(cabD / 2 - 0.14, 1.10); // recessed screen lower edge
    profile.lineTo(cabD / 2 - 0.22, 1.66); // recessed screen top edge
    profile.lineTo(cabD / 2 - 0.02, 1.72); // marquee overhang bottom
    profile.lineTo(cabD / 2 - 0.06, cabH); // marquee top
    profile.lineTo(-cabD / 2, cabH);
    profile.closePath();

    const sideGeo = new THREE.ExtrudeGeometry(profile, {
      depth: 0.035,
      bevelEnabled: true,
      bevelThickness: 0.008,
      bevelSize: 0.008,
      bevelSegments: 2,
    });

    // Left & Right side walls
    [-cabW / 2, cabW / 2 - 0.035].forEach((sx) => {
      const side = new THREE.Mesh(sideGeo, bodyMat);
      side.rotation.y = -Math.PI / 2;
      side.position.set(sx + 0.035, 0, 0);
      side.castShadow = true;
      side.receiveShadow = true;
      cab.add(side);
    });

    // 2. Main Cabinet Back/Body Box
    const core = new THREE.Mesh(
      new THREE.BoxGeometry(cabW - 0.06, cabH - 0.04, cabD - 0.22),
      bodyMat
    );
    core.position.set(0, cabH / 2, -0.06);
    core.castShadow = true;
    cab.add(core);

    // 3. Lower Front Panel & Glowing Coin Door Slots
    const lowerFront = new THREE.Mesh(
      new THREE.BoxGeometry(cabW - 0.06, 0.90, 0.04),
      bodyMat
    );
    lowerFront.position.set(0, 0.45, cabD / 2 - 0.10);
    cab.add(lowerFront);

    const coinDoor = new THREE.Mesh(
      new THREE.BoxGeometry(0.28, 0.36, 0.03),
      deckMat
    );
    coinDoor.position.set(0, 0.45, cabD / 2 - 0.08);
    cab.add(coinDoor);

    [-0.06, 0.06].forEach((cx) => {
      const coinSlot = new THREE.Mesh(
        new THREE.BoxGeometry(0.05, 0.07, 0.02),
        new THREE.MeshBasicMaterial({ color: 0xf43f5e })
      );
      coinSlot.position.set(cx, 0.50, cabD / 2 - 0.062);
      cab.add(coinSlot);
    });

    // 4. Control Deck with 2 Joysticks & Glowing Arcade Push-Buttons
    const ctrlDeck = new THREE.Mesh(
      new THREE.BoxGeometry(cabW - 0.06, 0.09, 0.26),
      deckMat
    );
    ctrlDeck.position.set(0, 0.99, cabD / 2 - 0.03);
    cab.add(ctrlDeck);

    const ctrlEdge = new THREE.Mesh(
      new THREE.BoxGeometry(cabW - 0.04, 0.02, 0.02),
      trimMat
    );
    ctrlEdge.position.set(0, 0.99, cabD / 2 + 0.10);
    cab.add(ctrlEdge);

    // Player 1 & Player 2 Joysticks + Button clusters
    const stickMat = new THREE.MeshStandardMaterial({ color: 0xe2e8f0, metalness: 0.9, roughness: 0.2 });
    const btnColors = [0xef4444, 0x38bdf8, 0xfacc15, 0x22c55e];
    [-0.22, 0.10].forEach((px) => {
      const shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.008, 0.008, 0.07, 8), stickMat);
      shaft.position.set(px, 1.07, cabD / 2);
      cab.add(shaft);

      const ball = new THREE.Mesh(new THREE.SphereGeometry(0.022, 10, 10), trimMat);
      ball.position.set(px, 1.11, cabD / 2);
      cab.add(ball);

      for (let b = 0; b < 4; b++) {
        const btn = new THREE.Mesh(
          new THREE.CylinderGeometry(0.015, 0.015, 0.014, 10),
          new THREE.MeshBasicMaterial({ color: btnColors[b] })
        );
        btn.position.set(px + 0.08 + (b % 2) * 0.045, 1.04, cabD / 2 - 0.02 + Math.floor(b / 2) * 0.045);
        cab.add(btn);
      }
    });

    // 5. Recessed Angled Glowing Arcade Monitor Screen
    const screenMat = new THREE.MeshStandardMaterial({
      map: this.arcadeScreenTex,
      emissiveMap: this.arcadeScreenTex,
      emissive: new THREE.Color(0xffffff),
      emissiveIntensity: isNight ? 1.5 : 1.0,
      roughness: 0.15,
    });
    const screen = new THREE.Mesh(new THREE.PlaneGeometry(cabW - 0.14, 0.52), screenMat);
    screen.position.set(0, 1.38, cabD / 2 - 0.18);
    screen.rotation.x = -0.16;
    cab.add(screen);

    // 6. Backlit Top Marquee Lightbox
    const marquee = new THREE.Mesh(
      new THREE.BoxGeometry(cabW - 0.06, 0.19, 0.04),
      trimMat
    );
    marquee.position.set(0, 1.81, cabD / 2 - 0.04);
    marquee.rotation.x = 0.16;
    cab.add(marquee);

    if (isNight) {
      const cabGlow = new THREE.PointLight(accentHex, 1.1, 3.0);
      cabGlow.position.set(0, 1.45, cabD / 2 + 0.25);
      cab.add(cabGlow);
    }

    return cab;
  }

  public animate(timeMs: number) {
    if (timeMs - this.lastDrawTime < 85) return;
    this.lastDrawTime = timeMs;
    this.drawArcadeScreen(timeMs * 0.001);
  }

  private drawArcadeScreen(t: number) {
    const ctx = this.arcadeScreenCtx;
    const S = 256;
    ctx.fillStyle = '#090418';
    ctx.fillRect(0, 0, S, S);

    // Neon grid
    ctx.strokeStyle = 'rgba(236, 72, 153, 0.45)';
    ctx.lineWidth = 1.5;
    for (let y = 140; y < S; y += 22) {
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(S, y);
      ctx.stroke();
    }

    ctx.fillStyle = '#22d3ee';
    ctx.font = 'bold 18px "JetBrains Mono", monospace';
    ctx.textAlign = 'center';
    ctx.fillText('ARCADE LIVE', S / 2, 36);

    // Moving pixel fighters / ships
    const bx = S / 2 + Math.sin(t * 2.8) * 65;
    ctx.fillStyle = '#facc15';
    ctx.fillRect(bx - 16, 86, 32, 18);
    ctx.fillStyle = '#ec4899';
    ctx.fillRect(S - bx - 16, 120, 32, 18);

    ctx.fillStyle = '#f8fafc';
    ctx.font = 'bold 13px "JetBrains Mono", monospace';
    ctx.fillText('LINKED TO LED WALL', S / 2, 224);

    this.arcadeScreenTex.needsUpdate = true;
  }

  public update(config: StructureConfig) {
    this.config = config;
    this.build(config);
  }

  public setExplodedOffset(factor: number) {
    this.playseatGroup.position.x = factor * 1.1;
    this.arcadeGroup.position.x = -factor * 1.1;
  }

  public dispose() {
    this.arcadeScreenTex.dispose();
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
