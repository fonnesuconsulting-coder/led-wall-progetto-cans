import * as THREE from 'three';
import { StructureConfig } from '../types/config';

/**
 * Gaming Zones positioned on the 2 bar-free sides of the pavilion:
 * - East Side (+X): 2 Playseat Racing Simulators on an illuminated sim-racing deck facing the central LED Wall
 * - West Side (-X): 2 Buzzer Podium Bases (0.50m x 0.50m x H 1.00m parallelepipeds with colored buttons on top) linked to the central LED Wall
 */
export class GamingZonesCluster {
  public group: THREE.Group;
  public playseatGroup: THREE.Group;
  public arcadeGroup: THREE.Group;

  private buzzerButtonMats: THREE.MeshStandardMaterial[] = [];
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

    this.build(config);
  }

  private build(config: StructureConfig) {
    this.playseatGroup.clear();
    this.arcadeGroup.clear();
    this.buzzerButtonMats = [];

    if (!config.showGamingZones) return;
    if (config.showBarCounters && config.barCounterPlacement === 'four_sides') return;

    const W = config.totalWidth; // e.g. 10.0m
    const sideOffset = W / 2 - 1.35; // ~3.65m from center (leaves clear space inside pavilion & clean distance to LED wall at ±1.25m)
    const ledHalfW = (config.ledWallWidth || 2.5) / 2;
    const isNight = config.environmentMode === 'night';

    // 1. EAST SIDE (+X): 2 PLAYSEAT RACING SIMULATORS (facing inward -X toward the East LED Wall screen)
    this.buildPlayseatZone(sideOffset, ledHalfW, isNight);

    // 2. WEST SIDE (-X): 2 BUZZER PODIUM BASES (1.00m x 0.50m x 0.50m parallelepipeds with colored buttons)
    this.buildBuzzerPodiumZone(-sideOffset, -ledHalfW, isNight);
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

  private buildBuzzerPodiumZone(zoneX: number, ledEdgeX: number, isNight: boolean) {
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

    // Raised Interactive Buzzer Deck (1.60m deep x 4.20m long x 0.08m high)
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

    // Floor Projection Data Conduit linking Buzzer Podiums -> Central LED Wall Base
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

    // Two Buzzer Podium Bases side-by-side at Z = -1.05m & +1.05m
    [-1.05, 1.05].forEach((pz, idx) => {
      const podium = this.createBuzzerPodium(idx === 0 ? 0xec4899 : 0x22d3ee, isNight);
      podium.position.set(zoneX, 0.08, pz);
      // Face inward (+X toward the West LED Wall!) so players face the West LED Wall while pressing buzzers
      podium.rotation.y = Math.PI / 2;
      this.arcadeGroup.add(podium);
    });
  }

  /**
   * Parallelepiped Buzzer Podium Base:
   * - Footprint: 0.50m x 0.50m
   * - Height: 1.00m
   * - Top surface: 5 colored illuminated buzzer buttons ("bottoni bizz colorati")
   */
  private createBuzzerPodium(accentHex: number, isNight: boolean): THREE.Group {
    const podium = new THREE.Group();
    const podW = 0.50;
    const podD = 0.50;
    const podH = 1.00;

    const plinthMat = new THREE.MeshStandardMaterial({
      color: 0x090d16,
      metalness: 0.85,
      roughness: 0.30,
    });
    const bodyMat = new THREE.MeshStandardMaterial({
      color: 0x111827,
      metalness: 0.55,
      roughness: 0.38,
    });
    const topPlateMat = new THREE.MeshStandardMaterial({
      color: 0x1e293b,
      metalness: 0.78,
      roughness: 0.24,
    });
    const chromeMat = new THREE.MeshStandardMaterial({
      color: 0xe2e8f0,
      metalness: 0.95,
      roughness: 0.14,
    });
    const accentLedMat = new THREE.MeshBasicMaterial({ color: accentHex });

    // 1. Base Anchoring Plinth (0.54m x 0.05m x 0.54m)
    const plinthH = 0.05;
    const plinth = new THREE.Mesh(
      new THREE.BoxGeometry(podW + 0.04, plinthH, podD + 0.04),
      plinthMat
    );
    plinth.position.y = plinthH / 2;
    plinth.castShadow = true;
    plinth.receiveShadow = true;
    podium.add(plinth);

    // 2. Main Parallelepiped Column (0.50m x 0.91m x 0.50m)
    const colH = podH - plinthH - 0.04; // 0.91m
    const column = new THREE.Mesh(
      new THREE.BoxGeometry(podW, colH, podD),
      bodyMat
    );
    column.position.y = plinthH + colH / 2;
    column.castShadow = true;
    column.receiveShadow = true;
    podium.add(column);

    // 4 Vertical Corner LED Accent Strips along the parallelepiped edges
    [
      [-1, -1],
      [-1, 1],
      [1, -1],
      [1, 1],
    ].forEach(([sx, sz]) => {
      const cornerLed = new THREE.Mesh(
        new THREE.BoxGeometry(0.018, colH - 0.06, 0.018),
        accentLedMat
      );
      cornerLed.position.set(
        sx * (podW / 2 - 0.002),
        plinthH + colH / 2,
        sz * (podD / 2 - 0.002)
      );
      podium.add(cornerLed);
    });

    // Horizontal Glowing Waist Band on front & back
    const waistStrip = new THREE.Mesh(
      new THREE.BoxGeometry(podW + 0.008, 0.022, podD + 0.008),
      accentLedMat
    );
    waistStrip.position.y = podH - 0.14;
    podium.add(waistStrip);

    // 3. Top Control Deck Plate (0.52m x 0.04m x 0.52m -> top surface at exactly Y = 1.00m)
    const topH = 0.04;
    const topPlate = new THREE.Mesh(
      new THREE.BoxGeometry(podW + 0.02, topH, podD + 0.02),
      topPlateMat
    );
    topPlate.position.y = podH - topH / 2;
    topPlate.castShadow = true;
    topPlate.receiveShadow = true;
    podium.add(topPlate);

    const topBezel = new THREE.Mesh(
      new THREE.BoxGeometry(podW + 0.028, 0.012, podD + 0.028),
      chromeMat
    );
    topBezel.position.y = podH - topH + 0.004;
    podium.add(topBezel);

    // 4. Colored Buzzer Buttons ("Bottoni Bizz Colorati") mounted on the 50x50cm top surface
    const buttons: { x: number; z: number; r: number; color: number }[] = [
      { x: -0.135, z: -0.135, r: 0.052, color: 0xef4444 }, // Rosso
      { x: 0.135, z: -0.135, r: 0.052, color: 0x38bdf8 }, // Blu/Ciano
      { x: -0.135, z: 0.135, r: 0.052, color: 0xfacc15 }, // Giallo
      { x: 0.135, z: 0.135, r: 0.052, color: 0x22c55e }, // Verde
      { x: 0, z: 0, r: 0.068, color: 0xec4899 }, // Bizz Centrale Magenta
    ];

    buttons.forEach((b) => {
      // Chrome collar bezel sitting on top of the 1.00m surface
      const ring = new THREE.Mesh(
        new THREE.CylinderGeometry(b.r * 1.15, b.r * 1.24, 0.022, 24),
        chromeMat
      );
      ring.position.set(b.x, podH + 0.011, b.z);
      ring.castShadow = true;
      podium.add(ring);

      // Colored illuminated buzzer plunger + dome cap
      const btnMat = new THREE.MeshStandardMaterial({
        color: b.color,
        emissive: new THREE.Color(b.color),
        emissiveIntensity: isNight ? 1.15 : 0.45,
        roughness: 0.18,
        metalness: 0.15,
      });
      this.buzzerButtonMats.push(btnMat);

      const plunger = new THREE.Mesh(
        new THREE.CylinderGeometry(b.r * 0.94, b.r * 0.98, 0.042, 24),
        btnMat
      );
      plunger.position.set(b.x, podH + 0.032, b.z);
      plunger.castShadow = true;
      podium.add(plunger);

      const dome = new THREE.Mesh(
        new THREE.SphereGeometry(b.r * 0.94, 24, 14, 0, Math.PI * 2, 0, Math.PI * 0.45),
        btnMat
      );
      dome.scale.y = 0.35;
      dome.position.set(b.x, podH + 0.051, b.z);
      podium.add(dome);
    });

    if (isNight) {
      const podGlow = new THREE.PointLight(accentHex, 1.0, 2.6);
      podGlow.position.set(0, podH + 0.22, 0);
      podium.add(podGlow);
    }

    return podium;
  }

  public animate(timeMs: number) {
    if (timeMs - this.lastDrawTime < 50) return;
    this.lastDrawTime = timeMs;
    const t = timeMs * 0.001;
    const baseIntensity = this.config.environmentMode === 'night' ? 1.05 : 0.42;

    this.buzzerButtonMats.forEach((mat, idx) => {
      const pulse = 0.5 + 0.5 * Math.sin(t * 3.8 + idx * 1.1);
      mat.emissiveIntensity = baseIntensity + pulse * 0.55;
    });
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
