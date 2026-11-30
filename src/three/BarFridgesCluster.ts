import * as THREE from 'three';
import { StructureConfig } from '../types/config';

/**
 * Illuminated Black Glass-Door Beverage Display Fridges ("Frigo Vetrine Nere")
 * Positioned in pairs flanking the central LED Wall Tower directly behind the Bar Counters
 * on both bar sides (South & North).
 */
export class BarFridgesCluster {
  public group: THREE.Group;
  private fridgeItems: { meshGroup: THREE.Group; axis: 'z' | 'x'; sign: number }[] = [];
  private headerAccentMat?: THREE.MeshBasicMaterial;

  constructor(public config: StructureConfig) {
    this.group = new THREE.Group();
    this.group.name = 'BarFridgesCluster';
    this.build(config);
  }

  private build(config: StructureConfig) {
    this.disposeChildren();
    this.group.clear();
    this.fridgeItems = [];

    if (
      config.centerMode !== 'led_wall_arena' ||
      !config.showBarCounters ||
      !config.showBarFridges
    ) {
      return;
    }

    const ledW = config.ledWallWidth || 2.5;
    const isFourSides = config.barCounterPlacement === 'four_sides';
    const fridgeW = isFourSides ? 0.56 : 0.86;
    const fridgeD = isFourSides ? 0.56 : 0.60;
    const fridgeH = 2.18; // Fits cleanly beneath the 2.42m soffit of the upper-half LED Wall
    const isNight = config.environmentMode === 'night';

    // Tightly tucked side-by-side inside the lower recessed bay of the LED Wall tower
    // (between the corner truss columns ±1.10m, flush with the upper LED Wall face at |z| ≈ 1.21m)
    const sideX = isFourSides ? 0.32 : 0.47;
    const offsetZ = ledW / 2 - 0.04 - fridgeD / 2;

    const placements: {
      x: number;
      z: number;
      rotY: number;
      axis: 'z' | 'x';
      sign: number;
      handleSide: number;
    }[] = [];

    // South (+Z) Bar Side: 2 Black Display Fridges tucked inside lower half under LED Wall
    placements.push(
      { x: -sideX, z: offsetZ, rotY: 0, axis: 'z', sign: 1, handleSide: 1 },
      { x: sideX, z: offsetZ, rotY: 0, axis: 'z', sign: 1, handleSide: -1 }
    );

    // North (-Z) Bar Side: 2 Black Display Fridges tucked inside lower half under LED Wall
    if (
      config.barCounterPlacement === 'front_and_back' ||
      config.barCounterPlacement === 'four_sides'
    ) {
      placements.push(
        { x: -sideX, z: -offsetZ, rotY: Math.PI, axis: 'z', sign: -1, handleSide: -1 },
        { x: sideX, z: -offsetZ, rotY: Math.PI, axis: 'z', sign: -1, handleSide: 1 }
      );
    }

    // East & West sides if all 4 sides have Bar Counters
    if (config.barCounterPlacement === 'four_sides') {
      placements.push(
        { x: offsetZ, z: -sideX, rotY: Math.PI / 2, axis: 'x', sign: 1, handleSide: -1 },
        { x: offsetZ, z: sideX, rotY: Math.PI / 2, axis: 'x', sign: 1, handleSide: 1 },
        { x: -offsetZ, z: -sideX, rotY: -Math.PI / 2, axis: 'x', sign: -1, handleSide: 1 },
        { x: -offsetZ, z: sideX, rotY: -Math.PI / 2, axis: 'x', sign: -1, handleSide: -1 }
      );
    }

    // Shared materials
    const blackShellMat = new THREE.MeshStandardMaterial({
      color: 0x0b0f17,
      metalness: 0.42,
      roughness: 0.52,
    });
    const glossFrameMat = new THREE.MeshStandardMaterial({
      color: 0x070a10,
      metalness: 0.85,
      roughness: 0.2,
    });
    const interiorBlackMat = new THREE.MeshStandardMaterial({
      color: 0x111827,
      metalness: 0.35,
      roughness: 0.65,
    });
    const shelfMat = new THREE.MeshStandardMaterial({
      color: 0xcbd5e1,
      metalness: 0.92,
      roughness: 0.18,
    });
    const handleMat = new THREE.MeshStandardMaterial({
      color: 0x1e293b,
      metalness: 0.9,
      roughness: 0.22,
    });
    const coolLedMat = new THREE.MeshBasicMaterial({
      color: 0xe0f2fe,
    });
    const headerAccentMat = new THREE.MeshBasicMaterial({
      color: new THREE.Color(config.towerSpotlightColor || '#38bdf8'),
    });
    this.headerAccentMat = headerAccentMat;
    const glassDoorMat = new THREE.MeshPhysicalMaterial({
      color: 0x0f172a,
      metalness: 0.15,
      roughness: 0.05,
      clearcoat: 1.0,
      clearcoatRoughness: 0.04,
      transparent: true,
      opacity: 0.32,
      depthWrite: false,
    });

    // Shared InstancedMesh geometry for chilled beverage cans across all fridges
    const shelvesPerFridge = 5;
    const colsPerShelf = 4;
    const rowsPerShelf = 2;
    const cansPerFridge = shelvesPerFridge * colsPerShelf * rowsPerShelf;
    const totalCans = placements.length * cansPerFridge;

    const canGeo = new THREE.CylinderGeometry(0.032, 0.032, 0.135, 12);
    const canMat = new THREE.MeshPhysicalMaterial({
      color: 0xffffff,
      metalness: 0.88,
      roughness: 0.16,
      clearcoat: 0.8,
    });
    const cansInstanced = new THREE.InstancedMesh(canGeo, canMat, totalCans);
    cansInstanced.castShadow = false;
    cansInstanced.receiveShadow = true;

    const dummy = new THREE.Object3D();
    const canPalette = [
      new THREE.Color(0x0284c7), // ice royal blue
      new THREE.Color(0xe2e8f0), // brushed silver
      new THREE.Color(0x1d4ed8), // deep cobalt
      new THREE.Color(0xef4444), // crimson edition
    ];
    let canIdx = 0;

    placements.forEach((p) => {
      const fridge = this.createSingleBlackFridge(
        fridgeW,
        fridgeD,
        fridgeH,
        p.handleSide,
        isNight,
        {
          blackShellMat,
          glossFrameMat,
          interiorBlackMat,
          shelfMat,
          handleMat,
          coolLedMat,
          headerAccentMat,
          glassDoorMat,
        }
      );

      fridge.position.set(p.x, 0, p.z);
      fridge.rotation.y = p.rotY;
      this.group.add(fridge);
      this.fridgeItems.push({ meshGroup: fridge, axis: p.axis, sign: p.sign });

      // Populate chilled cans inside this fridge in world coordinates
      const baseCabinetY = 0.24;
      const interiorH = fridgeH - 0.24 - 0.16;
      const shelfStep = interiorH / (shelvesPerFridge + 0.35);

      const cosR = Math.cos(p.rotY);
      const sinR = Math.sin(p.rotY);

      for (let s = 0; s < shelvesPerFridge; s++) {
        const shelfY = baseCabinetY + 0.10 + s * shelfStep;
        const canCenterY = shelfY + 0.015 + 0.135 / 2;
        const usableW = fridgeW - 0.16;
        const colStep = colsPerShelf > 1 ? usableW / (colsPerShelf - 1) : 0;

        for (let r = 0; r < rowsPerShelf; r++) {
          const localZ = -0.04 + r * 0.14;
          for (let c = 0; c < colsPerShelf; c++) {
            const localX = -usableW / 2 + c * colStep;
            const wx = p.x + localX * cosR + localZ * sinR;
            const wz = p.z - localX * sinR + localZ * cosR;

            dummy.position.set(wx, canCenterY, wz);
            dummy.rotation.set(0, p.rotY, 0);
            dummy.scale.setScalar(1);
            dummy.updateMatrix();

            cansInstanced.setMatrixAt(canIdx, dummy.matrix);
            cansInstanced.setColorAt(canIdx, canPalette[(s + c) % canPalette.length]);
            canIdx++;
          }
        }
      }
    });

    cansInstanced.instanceMatrix.needsUpdate = true;
    if (cansInstanced.instanceColor) {
      cansInstanced.instanceColor.needsUpdate = true;
    }
    cansInstanced.computeBoundingSphere();
    this.group.add(cansInstanced);
  }

  private createSingleBlackFridge(
    W: number,
    D: number,
    H: number,
    handleSide: number,
    isNight: boolean,
    mats: {
      blackShellMat: THREE.Material;
      glossFrameMat: THREE.Material;
      interiorBlackMat: THREE.Material;
      shelfMat: THREE.Material;
      handleMat: THREE.Material;
      coolLedMat: THREE.Material;
      headerAccentMat: THREE.Material;
      glassDoorMat: THREE.Material;
    }
  ): THREE.Group {
    const g = new THREE.Group();
    const wallT = 0.045;
    const plinthH = 0.22;
    const headerH = 0.15;
    const bodyH = H - plinthH - headerH;
    const doorZ = D / 2 - 0.02;

    // 1. Leveling Rubber Feet (flush at Y = 0)
    [
      [-W / 2 + 0.06, -D / 2 + 0.06],
      [W / 2 - 0.06, -D / 2 + 0.06],
      [-W / 2 + 0.06, D / 2 - 0.06],
      [W / 2 - 0.06, D / 2 - 0.06],
    ].forEach(([fx, fz]) => {
      const foot = new THREE.Mesh(
        new THREE.CylinderGeometry(0.028, 0.032, 0.03, 10),
        mats.glossFrameMat
      );
      foot.position.set(fx, 0.015, fz);
      g.add(foot);
    });

    // 2. Lower Compressor Plinth & Front Ventilation Louver Grille
    const plinth = new THREE.Mesh(
      new THREE.BoxGeometry(W, plinthH - 0.02, D - 0.02),
      mats.blackShellMat
    );
    plinth.position.set(0, 0.02 + (plinthH - 0.02) / 2, -0.005);
    plinth.castShadow = true;
    plinth.receiveShadow = true;
    g.add(plinth);

    for (let l = 0; l < 4; l++) {
      const louver = new THREE.Mesh(
        new THREE.BoxGeometry(W - 0.10, 0.014, 0.018),
        mats.glossFrameMat
      );
      louver.position.set(0, 0.065 + l * 0.036, D / 2 - 0.008);
      g.add(louver);
    }

    // 3. Insulated Hollow Outer Cabinet (Back, Left, Right, Bottom Floor, Top Ceiling)
    const backWall = new THREE.Mesh(
      new THREE.BoxGeometry(W, bodyH, wallT),
      mats.blackShellMat
    );
    backWall.position.set(0, plinthH + bodyH / 2, -D / 2 + wallT / 2);
    backWall.castShadow = true;
    backWall.receiveShadow = true;
    g.add(backWall);

    [-1, 1].forEach((sx) => {
      const sideWall = new THREE.Mesh(
        new THREE.BoxGeometry(wallT, bodyH, D - wallT),
        mats.blackShellMat
      );
      sideWall.position.set(sx * (W / 2 - wallT / 2), plinthH + bodyH / 2, 0);
      sideWall.castShadow = true;
      sideWall.receiveShadow = true;
      g.add(sideWall);
    });

    const floorDeck = new THREE.Mesh(
      new THREE.BoxGeometry(W - wallT * 2, wallT, D - wallT),
      mats.interiorBlackMat
    );
    floorDeck.position.set(0, plinthH + wallT / 2, 0);
    g.add(floorDeck);

    // 4. Top Illuminated Black Canopy / Lightbox Header
    const topCap = new THREE.Mesh(
      new THREE.BoxGeometry(W, headerH, D),
      mats.glossFrameMat
    );
    topCap.position.set(0, H - headerH / 2, 0);
    topCap.castShadow = true;
    topCap.receiveShadow = true;
    g.add(topCap);

    const headerStrip = new THREE.Mesh(
      new THREE.BoxGeometry(W - 0.10, 0.022, 0.014),
      mats.headerAccentMat
    );
    headerStrip.position.set(0, H - headerH / 2, D / 2 + 0.002);
    g.add(headerStrip);

    // 5. Internal Vertical Cool-White LED Strips (left & right front pillars inside cabinet)
    [-1, 1].forEach((sx) => {
      const ledBar = new THREE.Mesh(
        new THREE.BoxGeometry(0.018, bodyH - 0.08, 0.018),
        mats.coolLedMat
      );
      ledBar.position.set(sx * (W / 2 - wallT - 0.015), plinthH + bodyH / 2, doorZ - 0.055);
      g.add(ledBar);
    });

    // Subtle internal illumination point light
    const innerLight = new THREE.PointLight(0xe0f2fe, isNight ? 1.4 : 0.65, 2.2);
    innerLight.position.set(0, plinthH + bodyH * 0.68, 0.06);
    g.add(innerLight);

    // 6. 5 Chrome Wire Display Shelves
    const shelfCount = 5;
    const interiorH = bodyH - 0.16;
    const shelfStep = interiorH / (shelfCount + 0.35);
    for (let s = 0; s < shelfCount; s++) {
      const sy = plinthH + 0.10 + s * shelfStep;
      const shelf = new THREE.Mesh(
        new THREE.BoxGeometry(W - wallT * 2 - 0.03, 0.015, D - wallT - 0.10),
        mats.shelfMat
      );
      shelf.position.set(0, sy, -0.02);
      g.add(shelf);
    }

    // 7. Gloss-Black Anodized Glass Door Frame (Top, Bottom, Left, Right Stiles)
    const frameW = 0.048;
    const frameT = 0.036;
    const doorH = bodyH - 0.01;
    const doorCenterY = plinthH + bodyH / 2;

    const topStile = new THREE.Mesh(
      new THREE.BoxGeometry(W - 0.01, frameW, frameT),
      mats.glossFrameMat
    );
    topStile.position.set(0, doorCenterY + doorH / 2 - frameW / 2, doorZ);
    g.add(topStile);

    const botStile = new THREE.Mesh(
      new THREE.BoxGeometry(W - 0.01, frameW, frameT),
      mats.glossFrameMat
    );
    botStile.position.set(0, doorCenterY - doorH / 2 + frameW / 2, doorZ);
    g.add(botStile);

    [-1, 1].forEach((sx) => {
      const sideStile = new THREE.Mesh(
        new THREE.BoxGeometry(frameW, doorH - frameW * 2, frameT),
        mats.glossFrameMat
      );
      sideStile.position.set(sx * ((W - 0.01) / 2 - frameW / 2), doorCenterY, doorZ);
      g.add(sideStile);
    });

    // Vertical Tubular Door Handle
    const handleX = handleSide * (W / 2 - 0.06);
    const handleBar = new THREE.Mesh(
      new THREE.CylinderGeometry(0.014, 0.014, 0.56, 12),
      mats.handleMat
    );
    handleBar.position.set(handleX, doorCenterY + 0.04, doorZ + 0.048);
    g.add(handleBar);

    [-0.22, 0.22].forEach((hy) => {
      const standoff = new THREE.Mesh(
        new THREE.CylinderGeometry(0.01, 0.01, 0.04, 8),
        mats.handleMat
      );
      standoff.rotation.x = Math.PI / 2;
      standoff.position.set(handleX, doorCenterY + 0.04 + hy, doorZ + 0.025);
      g.add(standoff);
    });

    // 8. Smoked Tempered Glass Pane (transparent with clearcoat so cans & LEDs show cleanly)
    const glassPane = new THREE.Mesh(
      new THREE.PlaneGeometry(W - frameW * 2 - 0.01, doorH - frameW * 2),
      mats.glassDoorMat
    );
    glassPane.position.set(0, doorCenterY, doorZ + 0.005);
    glassPane.renderOrder = 2;
    g.add(glassPane);

    return g;
  }

  public update(config: StructureConfig) {
    const needsRebuild =
      this.config.centerMode !== config.centerMode ||
      this.config.showBarCounters !== config.showBarCounters ||
      this.config.showBarFridges !== config.showBarFridges ||
      this.config.barCounterPlacement !== config.barCounterPlacement ||
      this.config.ledWallWidth !== config.ledWallWidth ||
      this.config.environmentMode !== config.environmentMode;

    this.config = config;
    if (needsRebuild) {
      this.build(config);
      return;
    }

    if (this.headerAccentMat) {
      this.headerAccentMat.color.set(config.towerSpotlightColor || '#38bdf8');
    }
  }

  public setExplodedOffset(factor: number) {
    const ledW = this.config.ledWallWidth || 2.5;
    const fridgeD = this.config.barCounterPlacement === 'four_sides' ? 0.56 : 0.60;
    const baseOffsetZ = ledW / 2 - 0.04 - fridgeD / 2;
    this.fridgeItems.forEach((item) => {
      if (item.axis === 'z') {
        item.meshGroup.position.z = item.sign * (baseOffsetZ + factor * 0.85);
      } else {
        item.meshGroup.position.x = item.sign * (baseOffsetZ + factor * 0.85);
      }
    });
  }

  private disposeChildren() {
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

  public dispose() {
    this.disposeChildren();
  }
}
