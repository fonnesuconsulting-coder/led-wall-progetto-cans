import * as THREE from 'three';
import { LedCanopyMaterial, StructureConfig } from '../types/config';

/**
 * 4-Sided Triangular Canopy Roof System ("Coperture a Triangoli")
 * Installs between the central 4-sided LED Wall Tower and the 4 corner Can Towers,
 * adding 4 outer perimeter steel bars between the cans and tensioned triangular
 * roof coverings (default: mirrored tarp / "telo specchiato") across all 4 sides.
 */
export class LedCanopyRoof {
  public group: THREE.Group;
  private canopyGroup: THREE.Group;
  private ledStripMaterials: THREE.MeshBasicMaterial[] = [];

  constructor(public config: StructureConfig) {
    this.group = new THREE.Group();
    this.group.name = 'LedCanopyRoof';

    this.canopyGroup = new THREE.Group();
    this.canopyGroup.name = 'LedCanopyAssembly';
    this.group.add(this.canopyGroup);

    this.build(config);
  }

  private createCanopyMaterial(materialType: LedCanopyMaterial): THREE.Material {
    switch (materialType) {
      case 'mirror_membrane':
        // Telo Specchiato (Architectural Chrome Mirror Tensile Membrane)
        return new THREE.MeshPhysicalMaterial({
          color: 0xf8fafc,
          metalness: 0.98,
          roughness: 0.04,
          clearcoat: 1.0,
          clearcoatRoughness: 0.02,
          reflectivity: 1.0,
          envMapIntensity: 2.35,
          iridescence: 0.15,
          iridescenceIOR: 1.3,
        });
      case 'smoked_polycarbonate':
        return new THREE.MeshPhysicalMaterial({
          color: 0x64748b,
          metalness: 0.25,
          roughness: 0.16,
          transparent: true,
          opacity: 0.74,
          clearcoat: 0.9,
          clearcoatRoughness: 0.1,
          envMapIntensity: 1.4,
        });
      case 'white_membrane':
        return new THREE.MeshPhysicalMaterial({
          color: 0xf1f5f9,
          metalness: 0.05,
          roughness: 0.48,
          sheen: 0.6,
          sheenRoughness: 0.5,
          sheenColor: new THREE.Color(0xffffff),
          clearcoat: 0.15,
        });
      case 'anthracite_metal':
      default:
        return new THREE.MeshStandardMaterial({
          color: 0x1e293b,
          metalness: 0.85,
          roughness: 0.28,
          envMapIntensity: 1.2,
        });
    }
  }

  private build(config: StructureConfig) {
    this.disposeChildren();
    this.canopyGroup.clear();
    this.ledStripMaterials = [];

    if (config.centerMode !== 'led_wall_arena' || config.ledCanopyStyle === 'none') {
      return;
    }

    const W = config.totalWidth;
    const D = config.towerDiameter;
    const R = D / 2;
    const halfPavilionW = W / 2 - R;

    const ledW = config.ledWallWidth || 2.5;
    const ledH = config.ledWallHeight || 5.0;

    const yInner = ledH - 0.12;
    const yOuter = config.totalHeight - 0.42;
    const collarHitR = R * 0.96;

    const isNight = config.environmentMode === 'night';
    const ledColorHex = config.towerSpotlightColor || '#38bdf8';

    const tubeMat = new THREE.MeshStandardMaterial({
      color: 0x334155,
      metalness: 0.92,
      roughness: 0.22,
    });
    const ribMat = new THREE.MeshStandardMaterial({
      color: 0x1e293b,
      metalness: 0.9,
      roughness: 0.26,
    });
    const collarMat = new THREE.MeshStandardMaterial({
      color: 0x0f172a,
      metalness: 0.94,
      roughness: 0.24,
    });
    const hardwareMat = new THREE.MeshStandardMaterial({
      color: 0xcbd5e1,
      metalness: 0.96,
      roughness: 0.16,
    });

    const canopyMat = this.createCanopyMaterial(config.ledCanopyMaterial || 'mirror_membrane');

    const up = new THREE.Vector3(0, 1, 0);

    // Anchor coordinates in South (+Z) local sector, rotated 90° around Y for all 4 sides
    const ledL = new THREE.Vector3(-(ledW / 2 - 0.06), yInner, ledW / 2 - 0.06);
    const ledR = new THREE.Vector3(ledW / 2 - 0.06, yInner, ledW / 2 - 0.06);
    const ledMid = new THREE.Vector3(0, yInner + 0.12, ledW / 2 - 0.04);

    const canCenterL = new THREE.Vector3(-halfPavilionW, yOuter, halfPavilionW);
    const canCenterR = new THREE.Vector3(halfPavilionW, yOuter, halfPavilionW);

    const horizDistL = Math.hypot(canCenterL.x - ledL.x, canCenterL.z - ledL.z);
    const fracL = Math.max(0.1, 1 - collarHitR / Math.max(0.1, horizDistL));
    const canDiagL = new THREE.Vector3().lerpVectors(ledL, canCenterL, fracL);

    const horizDistR = Math.hypot(canCenterR.x - ledR.x, canCenterR.z - ledR.z);
    const fracR = Math.max(0.1, 1 - collarHitR / Math.max(0.1, horizDistR));
    const canDiagR = new THREE.Vector3().lerpVectors(ledR, canCenterR, fracR);

    const canBarL = new THREE.Vector3(-halfPavilionW + collarHitR, yOuter, halfPavilionW);
    const canBarR = new THREE.Vector3(halfPavilionW - collarHitR, yOuter, halfPavilionW);

    const sideRotations = [0, Math.PI / 2, Math.PI, -Math.PI / 2];

    for (const rotY of sideRotations) {
      const sideGroup = new THREE.Group();
      sideGroup.rotation.y = rotY;

      // 1. Outer Perimeter Steel Bar connecting the 2 Can Towers on this side
      const barVec = new THREE.Vector3().subVectors(canBarR, canBarL);
      const barLen = barVec.length();
      const barDir = barVec.clone().normalize();
      const barQuat = new THREE.Quaternion().setFromUnitVectors(up, barDir);

      const outerBar = new THREE.Mesh(
        new THREE.CylinderGeometry(0.064, 0.064, barLen, 18),
        tubeMat
      );
      outerBar.position.copy(canBarL).addScaledVector(barVec, 0.5);
      outerBar.quaternion.copy(barQuat);
      outerBar.castShadow = true;
      outerBar.receiveShadow = true;
      sideGroup.add(outerBar);

      // Flanged Collars where outer perimeter bar joins each Can Tower
      const collarL = new THREE.Mesh(
        new THREE.CylinderGeometry(0.11, 0.11, 0.18, 16),
        collarMat
      );
      collarL.position.copy(canBarL).addScaledVector(barDir, 0.06);
      collarL.quaternion.copy(barQuat);
      sideGroup.add(collarL);

      const collarR = new THREE.Mesh(
        new THREE.CylinderGeometry(0.11, 0.11, 0.18, 16),
        collarMat
      );
      collarR.position.copy(canBarR).addScaledVector(barDir, -0.06);
      collarR.quaternion.copy(barQuat);
      sideGroup.add(collarR);

      // Subtle underside linear LED strip along the outer bar
      const ledStripMat = new THREE.MeshBasicMaterial({
        color: new THREE.Color(ledColorHex),
        transparent: true,
        opacity: isNight ? 0.95 : 0.45,
      });
      this.ledStripMaterials.push(ledStripMat);

      const ledStrip = new THREE.Mesh(
        new THREE.BoxGeometry(Math.max(0.5, barLen - 0.4), 0.02, 0.028),
        ledStripMat
      );
      ledStrip.position.set(0, yOuter - 0.062, halfPavilionW);
      sideGroup.add(ledStrip);

      // 2. Triangular Roof Canopy Panels between the bars
      if (config.ledCanopyStyle === 'triangular_faceted') {
        const panelThickness = 0.026;

        // Primary Central Triangle: spans outer bar (canBarL -> canBarR) up to LED Tower center crown (ledMid)
        const mainTriGeo = this.createThickTriangleGeometry(
          canBarL,
          canBarR,
          ledMid,
          panelThickness
        );
        const mainTriMesh = new THREE.Mesh(mainTriGeo, canopyMat);
        mainTriMesh.castShadow = true;
        mainTriMesh.receiveShadow = true;
        sideGroup.add(mainTriMesh);

        // Left Side Wing Triangles filling neatly up to diagonal bar (ledL -> canDiagL) & can collar
        const leftTri1 = new THREE.Mesh(
          this.createThickTriangleGeometry(canDiagL, canBarL, ledMid, panelThickness),
          canopyMat
        );
        leftTri1.castShadow = true;
        leftTri1.receiveShadow = true;
        sideGroup.add(leftTri1);

        const leftTri2 = new THREE.Mesh(
          this.createThickTriangleGeometry(ledL, canDiagL, ledMid, panelThickness),
          canopyMat
        );
        leftTri2.castShadow = true;
        leftTri2.receiveShadow = true;
        sideGroup.add(leftTri2);

        // Right Side Wing Triangles filling neatly up to diagonal bar (ledR -> canDiagR) & can collar
        const rightTri1 = new THREE.Mesh(
          this.createThickTriangleGeometry(canBarR, canDiagR, ledMid, panelThickness),
          canopyMat
        );
        rightTri1.castShadow = true;
        rightTri1.receiveShadow = true;
        sideGroup.add(rightTri1);

        const rightTri2 = new THREE.Mesh(
          this.createThickTriangleGeometry(canDiagR, ledR, ledMid, panelThickness),
          canopyMat
        );
        rightTri2.castShadow = true;
        rightTri2.receiveShadow = true;
        sideGroup.add(rightTri2);

        // Crisp Steel Tension Ribs accentuating the V-triangle silhouette from the LED tower to the cans
        this.addSteelRib(sideGroup, canBarL, ledMid, 0.032, ribMat);
        this.addSteelRib(sideGroup, canBarR, ledMid, 0.032, ribMat);
        this.addSteelRib(sideGroup, canDiagL, canBarL, 0.026, ribMat);
        this.addSteelRib(sideGroup, canBarR, canDiagR, 0.026, ribMat);
        this.addSteelRib(sideGroup, ledL, ledMid, 0.026, ribMat);
        this.addSteelRib(sideGroup, ledMid, ledR, 0.026, ribMat);
      } else if (config.ledCanopyStyle === 'triangular_sail') {
        // Pure Open-Corner Tensioned Triangular Sail per side
        const sailGeo = this.createCurvedTriangularSailGeometry(
          canBarL,
          canBarR,
          ledMid,
          0.022,
          10
        );
        const sailMesh = new THREE.Mesh(sailGeo, canopyMat);
        sailMesh.castShadow = true;
        sailMesh.receiveShadow = true;
        sideGroup.add(sailMesh);

        // Stainless steel edge tension cables bordering the triangular sail
        this.addSteelRib(sideGroup, canBarL, ledMid, 0.018, hardwareMat);
        this.addSteelRib(sideGroup, canBarR, ledMid, 0.018, hardwareMat);
        this.addSteelRib(sideGroup, canBarL, canBarR, 0.016, hardwareMat);
      }

      // 3. Corner Tension Hardware & Crown Mounting Bracket (accent detail)
      const crownPlate = new THREE.Mesh(
        new THREE.BoxGeometry(0.28, 0.06, 0.14),
        collarMat
      );
      crownPlate.position.copy(ledMid);
      sideGroup.add(crownPlate);

      [canBarL, canBarR].forEach((cornerPt) => {
        const shackle = new THREE.Mesh(
          new THREE.CylinderGeometry(0.038, 0.038, 0.11, 10),
          hardwareMat
        );
        shackle.position.copy(cornerPt);
        sideGroup.add(shackle);
      });

      this.canopyGroup.add(sideGroup);
    }
  }

  private addSteelRib(
    parent: THREE.Group,
    start: THREE.Vector3,
    end: THREE.Vector3,
    radius: number,
    mat: THREE.Material
  ) {
    const dir = new THREE.Vector3().subVectors(end, start);
    const len = dir.length();
    if (len < 0.01) return;

    const up = new THREE.Vector3(0, 1, 0);
    const quat = new THREE.Quaternion().setFromUnitVectors(up, dir.clone().normalize());

    const rib = new THREE.Mesh(
      new THREE.CylinderGeometry(radius, radius, len, 12),
      mat
    );
    rib.position.copy(start).addScaledVector(dir, 0.5);
    rib.quaternion.copy(quat);
    rib.castShadow = true;
    parent.add(rib);
  }

  /**
   * Builds a watertight 3D thickened triangular panel with crisp planar normals
   */
  private createThickTriangleGeometry(
    pA: THREE.Vector3,
    pB: THREE.Vector3,
    pC: THREE.Vector3,
    thickness: number
  ): THREE.BufferGeometry {
    let a = pA.clone();
    let b = pB.clone();
    let c = pC.clone();

    const e1 = new THREE.Vector3().subVectors(b, a);
    const e2 = new THREE.Vector3().subVectors(c, a);
    const n = new THREE.Vector3().crossVectors(e1, e2).normalize();

    if (n.y < 0) {
      const tmp = b;
      b = c;
      c = tmp;
      n.negate();
    }

    const halfT = thickness / 2;
    const aT = a.clone().addScaledVector(n, halfT);
    const bT = b.clone().addScaledVector(n, halfT);
    const cT = c.clone().addScaledVector(n, halfT);

    const aB = a.clone().addScaledVector(n, -halfT);
    const bB = b.clone().addScaledVector(n, -halfT);
    const cB = c.clone().addScaledVector(n, -halfT);

    const positions: number[] = [];
    const uvs: number[] = [];

    const pushTri = (
      v0: THREE.Vector3,
      v1: THREE.Vector3,
      v2: THREE.Vector3,
      uv0: [number, number],
      uv1: [number, number],
      uv2: [number, number]
    ) => {
      positions.push(v0.x, v0.y, v0.z, v1.x, v1.y, v1.z, v2.x, v2.y, v2.z);
      uvs.push(uv0[0], uv0[1], uv1[0], uv1[1], uv2[0], uv2[1]);
    };

    const pushQuad = (
      v0: THREE.Vector3,
      v1: THREE.Vector3,
      v2: THREE.Vector3,
      v3: THREE.Vector3
    ) => {
      pushTri(v0, v1, v2, [0, 0], [1, 0], [1, 1]);
      pushTri(v0, v2, v3, [0, 0], [1, 1], [0, 1]);
    };

    // Top & Bottom faces
    pushTri(aT, bT, cT, [0, 0], [1, 0], [0.5, 1]);
    pushTri(aB, cB, bB, [0, 0], [0.5, 1], [1, 0]);

    // 3 Perimeter side thickness faces
    pushQuad(aB, bB, bT, aT);
    pushQuad(bB, cB, cT, bT);
    pushQuad(cB, aB, aT, cT);

    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
    geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
    geo.computeVertexNormals();
    return geo;
  }

  /**
   * Builds a tensioned, gently cambered 3D triangular shade sail with thickness
   */
  private createCurvedTriangularSailGeometry(
    pA: THREE.Vector3,
    pB: THREE.Vector3,
    pC: THREE.Vector3,
    thickness: number,
    segs: number
  ): THREE.BufferGeometry {
    let a = pA.clone();
    let b = pB.clone();
    let c = pC.clone();

    const e1 = new THREE.Vector3().subVectors(b, a);
    const e2 = new THREE.Vector3().subVectors(c, a);
    const n = new THREE.Vector3().crossVectors(e1, e2).normalize();
    if (n.y < 0) {
      const tmp = b;
      b = c;
      c = tmp;
      n.negate();
    }

    const halfT = thickness / 2;
    const gridTop: THREE.Vector3[][] = [];
    const gridBot: THREE.Vector3[][] = [];

    for (let i = 0; i <= segs; i++) {
      gridTop[i] = [];
      gridBot[i] = [];
      const u = i / segs; // weight toward C
      for (let j = 0; j <= segs - i; j++) {
        const v = j / segs; // weight toward B
        const w = 1 - u - v; // weight toward A

        const pt = new THREE.Vector3()
          .addScaledVector(a, w)
          .addScaledVector(b, v)
          .addScaledVector(c, u);

        // Subtle tensile sag toward center & edges between anchor points
        const edgeTension = -0.16 * (u * v + v * w + w * u) * 3.0;
        pt.addScaledVector(n, edgeTension);

        gridTop[i][j] = pt.clone().addScaledVector(n, halfT);
        gridBot[i][j] = pt.clone().addScaledVector(n, -halfT);
      }
    }

    const positions: number[] = [];
    const uvs: number[] = [];

    const pushTri = (
      v0: THREE.Vector3,
      v1: THREE.Vector3,
      v2: THREE.Vector3,
      uv0: [number, number],
      uv1: [number, number],
      uv2: [number, number]
    ) => {
      positions.push(v0.x, v0.y, v0.z, v1.x, v1.y, v1.z, v2.x, v2.y, v2.z);
      uvs.push(uv0[0], uv0[1], uv1[0], uv1[1], uv2[0], uv2[1]);
    };

    for (let i = 0; i < segs; i++) {
      const rowLen = segs - i;
      for (let j = 0; j < rowLen; j++) {
        // Upright sub-triangle
        const t0 = gridTop[i][j];
        const t1 = gridTop[i][j + 1];
        const t2 = gridTop[i + 1][j];
        pushTri(t0, t1, t2, [j / segs, i / segs], [(j + 1) / segs, i / segs], [j / segs, (i + 1) / segs]);

        const b0 = gridBot[i][j];
        const b1 = gridBot[i][j + 1];
        const b2 = gridBot[i + 1][j];
        pushTri(b0, b2, b1, [j / segs, i / segs], [j / segs, (i + 1) / segs], [(j + 1) / segs, i / segs]);

        // Inverted sub-triangle if present
        if (j + 1 < rowLen) {
          const t3 = gridTop[i + 1][j + 1];
          pushTri(
            t1,
            t3,
            t2,
            [(j + 1) / segs, i / segs],
            [(j + 1) / segs, (i + 1) / segs],
            [j / segs, (i + 1) / segs]
          );

          const b3 = gridBot[i + 1][j + 1];
          pushTri(
            b1,
            b2,
            b3,
            [(j + 1) / segs, i / segs],
            [j / segs, (i + 1) / segs],
            [(j + 1) / segs, (i + 1) / segs]
          );
        }
      }
    }

    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
    geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
    geo.computeVertexNormals();
    return geo;
  }

  public update(config: StructureConfig) {
    const needsRebuild =
      this.config.ledCanopyStyle !== config.ledCanopyStyle ||
      this.config.ledCanopyMaterial !== config.ledCanopyMaterial ||
      this.config.centerMode !== config.centerMode;

    this.config = config;

    if (needsRebuild) {
      this.build(config);
      return;
    }

    const isNight = config.environmentMode === 'night';
    const ledCol = new THREE.Color(config.towerSpotlightColor || '#38bdf8');
    this.ledStripMaterials.forEach((mat) => {
      mat.color.copy(ledCol);
      mat.opacity = isNight ? 0.95 : 0.45;
    });
  }

  public setExplodedOffset(factor: number) {
    // Matches LedWallTower.tubesGroup exploded offset so bars and canopies rise together
    this.canopyGroup.position.y = factor * 2.2;
  }

  private disposeChildren() {
    this.canopyGroup.traverse((obj) => {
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
