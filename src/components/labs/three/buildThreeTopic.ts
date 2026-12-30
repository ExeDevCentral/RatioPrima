import * as THREE from 'three';
import { CSS2DObject } from 'three/addons/renderers/CSS2DRenderer.js';
import type { Scene3DKind } from '../scene3dConfig';
import {
  linearSystem2DData,
  parabola2DData,
  rationalValueAt,
  triangle2DData
} from '../../../lib/mafs2dMath';
import { MATH_PALETTES, type AppTheme, type MathColorTokens } from '../../../lib/mathPalette';

export interface ThreeBuildParams {
  kind: Scene3DKind;
  paramA: number;
  paramB: number;
  activeStep: number;
  lessonId?: string;
  lessonWorldId?: string;
  theme?: AppTheme;
}

export interface BuiltTopicResult {
  group: THREE.Group;
  defaultCamPos: THREE.Vector3;
  defaultTarget: THREE.Vector3;
  /** Called each animation frame with elapsed seconds (when Animar is ON). */
  animate?: (elapsedSec: number) => void;
  dispose: () => void;
}

function makeLabel(
  text: string,
  color: string,
  theme: AppTheme,
  variant: 'tag' | 'axis' = 'tag',
  opacity = 1
): CSS2DObject {
  const el = document.createElement('div');
  el.className =
    variant === 'axis'
      ? `three-lbl three-lbl-axis is-${theme}`
      : `three-lbl three-lbl-tag is-${theme}`;
  el.textContent = text;
  el.style.color = color;
  el.style.opacity = String(opacity);
  if (variant === 'tag') {
    el.style.borderColor = color;
    el.style.setProperty('--lbl-accent', color);
  }
  return new CSS2DObject(el);
}

/** Studio-lit volumetric matte material — real 3D shading with rich saturation and zero plastic glare */
function makeLitMat(colorHex: string, opacity = 1, roughness = 0.54, metalness = 0.08): THREE.MeshStandardMaterial {
  return new THREE.MeshStandardMaterial({
    color: new THREE.Color(colorHex),
    roughness,
    metalness,
    envMapIntensity: 0.24,
    transparent: opacity < 1,
    opacity
  });
}

function addCrispBox(
  parent: THREE.Object3D,
  w: number,
  h: number,
  d: number,
  colorHex: string,
  pos: [number, number, number],
  theme: AppTheme,
  opacity = 1,
  focused = true
): THREE.Mesh {
  const geo = new THREE.BoxGeometry(w, h, d);
  const mat = makeLitMat(colorHex, opacity, focused ? 0.48 : 0.72, focused ? 0.1 : 0.04);
  const mesh = new THREE.Mesh(geo, mat);
  mesh.position.set(pos[0], pos[1], pos[2]);
  parent.add(mesh);

  const edgeGeo = new THREE.EdgesGeometry(geo);
  const edgeTarget = theme === 'paper' ? '#161513' : '#ffffff';
  const edgeColor = new THREE.Color(colorHex).lerp(new THREE.Color(edgeTarget), focused ? 0.35 : 0.15);
  const edgeMat = new THREE.LineBasicMaterial({
    color: edgeColor,
    transparent: true,
    opacity: focused ? 0.96 : 0.5
  });
  mesh.add(new THREE.LineSegments(edgeGeo, edgeMat));
  return mesh;
}

function addLine(
  parent: THREE.Object3D,
  points: THREE.Vector3[],
  colorHex: string,
  opacity = 0.92,
  dashed = false
): THREE.Line {
  const geo = new THREE.BufferGeometry().setFromPoints(points);
  const mat = dashed
    ? new THREE.LineDashedMaterial({
        color: new THREE.Color(colorHex),
        dashSize: 0.16,
        gapSize: 0.12,
        transparent: true,
        opacity
      })
    : new THREE.LineBasicMaterial({
        color: new THREE.Color(colorHex),
        transparent: true,
        opacity
      });
  const line = new THREE.Line(geo, mat);
  if (dashed) line.computeLineDistances();
  parent.add(line);
  return line;
}

function addMarker(
  parent: THREE.Object3D,
  pos: [number, number, number],
  colorHex: string,
  radius = 0.12,
  opacity = 1
): THREE.Mesh {
  const geo = new THREE.SphereGeometry(radius, 28, 20);
  const mat = makeLitMat(colorHex, opacity, 0.32, 0.16);
  const mesh = new THREE.Mesh(geo, mat);
  mesh.position.set(pos[0], pos[1], pos[2]);
  parent.add(mesh);
  return mesh;
}

function addFloorAndAxes(group: THREE.Object3D, pal: MathColorTokens, theme: AppTheme, floorY = -2.4, axisLen = 4.2) {
  const grid = new THREE.GridHelper(9.6, 12, pal.gridMajor, pal.gridMinor);
  grid.position.y = floorY;
  group.add(grid);

  addLine(group, [new THREE.Vector3(-axisLen, 0, 0), new THREE.Vector3(axisLen, 0, 0)], pal.axisX, 0.55);
  addLine(group, [new THREE.Vector3(0, floorY, 0), new THREE.Vector3(0, 3.4, 0)], pal.axisY, 0.55);
  addLine(group, [new THREE.Vector3(0, 0, -axisLen), new THREE.Vector3(0, 0, axisLen)], pal.axisZ, 0.48);

  const lx = makeLabel('X', pal.axisX, theme, 'axis', 0.92);
  lx.position.set(axisLen + 0.25, 0, 0);
  group.add(lx);

  const ly = makeLabel('Y', pal.axisY, theme, 'axis', 0.92);
  ly.position.set(0, 3.62, 0);
  group.add(ly);

  const lz = makeLabel('Z', pal.axisZ, theme, 'axis', 0.92);
  lz.position.set(0, 0, axisLen + 0.25);
  group.add(lz);
}

/** Build a clean quad-only grid (rows + columns only, zero noisy triangle diagonals) */
function buildQuadGridLines(size: number, segs: number): {
  lines: THREE.LineSegments;
  updateFromSurface: (posAttr: THREE.BufferAttribute) => void;
} {
  const stride = segs + 1;
  const hSegCount = (segs + 1) * segs;
  const vSegCount = (segs + 1) * segs;
  const positions = new Float32Array((hSegCount + vSegCount) * 2 * 3);
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));

  const updateFromSurface = (posAttr: THREE.BufferAttribute) => {
    const out = geo.attributes.position as THREE.BufferAttribute;
    let ptr = 0;
    const step = 2; // crisp readable grid density
    for (let r = 0; r <= segs; r += step) {
      for (let c = 0; c < segs; c++) {
        const i0 = r * stride + c;
        const i1 = i0 + 1;
        out.setXYZ(ptr++, posAttr.getX(i0), posAttr.getY(i0) + 0.012, posAttr.getZ(i0));
        out.setXYZ(ptr++, posAttr.getX(i1), posAttr.getY(i1) + 0.012, posAttr.getZ(i1));
      }
    }
    for (let c = 0; c <= segs; c += step) {
      for (let r = 0; r < segs; r++) {
        const i0 = r * stride + c;
        const i1 = (r + 1) * stride + c;
        out.setXYZ(ptr++, posAttr.getX(i0), posAttr.getY(i0) + 0.012, posAttr.getZ(i0));
        out.setXYZ(ptr++, posAttr.getX(i1), posAttr.getY(i1) + 0.012, posAttr.getZ(i1));
      }
    }
    geo.setDrawRange(0, ptr);
    out.needsUpdate = true;
  };

  // Initial dummy fill, updated right after calling
  void size;
  const mat = new THREE.LineBasicMaterial({ color: 0x0b0d0f, transparent: true, opacity: 0.28 });
  const lines = new THREE.LineSegments(geo, mat);
  return { lines, updateFromSurface };
}

export function disposeThreeGroup(group: THREE.Group) {
  group.traverse((obj) => {
    if (obj instanceof CSS2DObject) {
      obj.element.remove();
    }
    if (obj instanceof THREE.Mesh || obj instanceof THREE.Line || obj instanceof THREE.LineSegments) {
      obj.geometry?.dispose();
      const mat = obj.material;
      if (Array.isArray(mat)) mat.forEach((m) => m.dispose());
      else mat?.dispose();
    }
  });
}

export function buildThreeTopic(params: ThreeBuildParams): BuiltTopicResult {
  const { kind, paramA, paramB, activeStep, lessonId, lessonWorldId } = params;
  const theme: AppTheme = params.theme ?? 'graphite';
  const pal = MATH_PALETTES[theme];

  const group = new THREE.Group();
  let defaultCamPos = new THREE.Vector3(6.2, 4.6, 8.6);
  let defaultTarget = new THREE.Vector3(0, 0, 0);
  let animate: ((t: number) => void) | undefined;

  if (kind === 'sets3d') {
    defaultCamPos = new THREE.Vector3(4.5, 5.2, 11.4);
    defaultTarget = new THREE.Vector3(0, 0.15, 0);
    addFloorAndAxes(group, pal, theme, -2.6, 4.4);

    const rings = [
      { r: 0.92, y: -1.55, color: pal.teal, label: 'ℕ · 1, 2, 3…', side: -1, step: 0 },
      { r: 1.48, y: -0.78, color: pal.mint, label: 'ℕ₀ · 0, 1, 2…', side: 1, step: 0 },
      { r: 2.15, y: 0.02, color: pal.sky, label: 'ℤ · −2, −1, 0…', side: -1, step: 1 },
      { r: 2.82, y: 0.85, color: pal.violet, label: 'ℚ · ½, 0,75', side: 1, step: 2 },
      { r: 3.48, y: 1.72, color: pal.gold, label: 'ℝ · √2, π', side: -1, step: 3 }
    ];

    const animatedItems: { obj: THREE.Object3D; baseY: number; isCurrent: boolean; marker: THREE.Mesh }[] = [];
    const maxVisibleStep = Math.min(3, activeStep);

    for (const ring of rings) {
      if (ring.step > maxVisibleStep) continue;
      const isCurrent = ring.step === maxVisibleStep;
      const ringHolder = new THREE.Group();
      ringHolder.position.y = ring.y;
      group.add(ringHolder);

      const geo = new THREE.TorusGeometry(ring.r, isCurrent ? 0.072 : 0.042, 24, 128);
      const mat = makeLitMat(ring.color, isCurrent ? 1 : 0.78, isCurrent ? 0.36 : 0.56, 0.12);
      const mesh = new THREE.Mesh(geo, mat);
      mesh.rotation.x = Math.PI / 2;
      ringHolder.add(mesh);

      if (isCurrent) {
        const discGeo = new THREE.CircleGeometry(ring.r, 72);
        const discMat = new THREE.MeshBasicMaterial({
          color: new THREE.Color(ring.color),
          transparent: true,
          opacity: theme === 'paper' ? 0.08 : 0.11,
          side: THREE.DoubleSide,
          depthWrite: false
        });
        const disc = new THREE.Mesh(discGeo, discMat);
        disc.rotation.x = -Math.PI / 2;
        ringHolder.add(disc);
      }

      const edgePt = new THREE.Vector3(ring.side * ring.r, 0, 0);
      const anchorPt = new THREE.Vector3(ring.side * 3.85, 0, 0);
      addLine(ringHolder, [edgePt, anchorPt], ring.color, isCurrent ? 0.95 : 0.65, true);
      const marker = addMarker(ringHolder, [edgePt.x, 0, 0], ring.color, isCurrent ? 0.115 : 0.075);

      const lbl = makeLabel(ring.label, ring.color, theme, 'tag', isCurrent ? 1 : 0.88);
      lbl.position.copy(anchorPt);
      ringHolder.add(lbl);

      animatedItems.push({ obj: ringHolder, baseY: ring.y, isCurrent, marker });
    }

    const headLbl = makeLabel('↑ Más alcance (resuelve más problemas)', pal.gold, theme, 'tag', 0.96);
    headLbl.position.set(0, 3.05, 0);
    group.add(headLbl);

    if (activeStep >= 3) {
      const c = paramA;
      const r = paramB;
      addLine(
        group,
        [
          new THREE.Vector3(-4, Math.abs(-4 - c) * 0.55 + 0.1, 0),
          new THREE.Vector3(c, 0.1, 0),
          new THREE.Vector3(4, Math.abs(4 - c) * 0.55 + 0.1, 0)
        ],
        pal.coral,
        0.98
      );
      addLine(
        group,
        [new THREE.Vector3(c - r, r * 0.55 + 0.1, 0), new THREE.Vector3(c + r, r * 0.55 + 0.1, 0)],
        pal.teal,
        1
      );
      addMarker(group, [c - r, r * 0.55 + 0.1, 0], pal.teal, 0.12);
      addMarker(group, [c + r, r * 0.55 + 0.1, 0], pal.teal, 0.12);
    }

    animate = (t: number) => {
      group.rotation.y = Math.sin(t * 0.35) * 0.22;
      animatedItems.forEach((it, idx) => {
        if (it.isCurrent) {
          it.obj.position.y = it.baseY + Math.sin(t * 2.1 + idx) * 0.08;
          const s = 1 + Math.sin(t * 3.0) * 0.18;
          it.marker.scale.setScalar(s);
        }
      });
    };
  } else if (kind === 'righttriangle3d') {
    defaultCamPos = new THREE.Vector3(2.8, 1.9, 6.4);
    defaultTarget = new THREE.Vector3(1.1, 0.7, 0);
    const t = triangle2DData(paramA, paramB);
    const R = t.H * 2.4;
    const ca = t.CA * 2.4;
    const co = t.CO * 2.4;

    addFloorAndAxes(group, pal, theme, -2.5, 3.8);

    const cGeo = new THREE.TorusGeometry(R, 0.032, 18, 120);
    const circle = new THREE.Mesh(cGeo, makeLitMat(pal.violet, 0.72, 0.52));
    group.add(circle);

    const triGeo = new THREE.BufferGeometry().setFromPoints([
      new THREE.Vector3(0, 0, 0),
      new THREE.Vector3(ca, 0, 0),
      new THREE.Vector3(ca, co, 0)
    ]);
    const triMat = new THREE.MeshBasicMaterial({
      color: new THREE.Color(pal.sky),
      transparent: true,
      opacity: theme === 'paper' ? 0.14 : 0.18,
      side: THREE.DoubleSide,
      depthWrite: false
    });
    group.add(new THREE.Mesh(triGeo, triMat));

    const makeRod = (a: THREE.Vector3, b: THREE.Vector3, colorHex: string, rad: number) => {
      const curve = new THREE.LineCurve3(a, b);
      const geo = new THREE.TubeGeometry(curve, 1, rad, 16, false);
      group.add(new THREE.Mesh(geo, makeLitMat(colorHex, 1, 0.38, 0.14)));
    };

    makeRod(new THREE.Vector3(0, 0, 0), new THREE.Vector3(ca, 0, 0), pal.sky, activeStep === 1 ? 0.068 : 0.048);
    makeRod(new THREE.Vector3(ca, 0, 0), new THREE.Vector3(ca, co, 0), pal.coral, activeStep === 1 ? 0.068 : 0.048);
    makeRod(new THREE.Vector3(0, 0, 0), new THREE.Vector3(ca, co, 0), pal.gold, activeStep === 0 ? 0.072 : 0.052);

    const s = Math.min(0.28, ca * 0.25, co * 0.25);
    if (s > 0.05) {
      addLine(group, [new THREE.Vector3(ca - s, 0, 0), new THREE.Vector3(ca - s, s, 0), new THREE.Vector3(ca, s, 0)], pal.ink, 0.85);
    }

    const arcPts: THREE.Vector3[] = [];
    for (let i = 0; i <= 28; i++) {
      const ang = (i / 28) * t.rad;
      arcPts.push(new THREE.Vector3(Math.cos(ang) * 0.68, Math.sin(ang) * 0.68, 0));
    }
    addLine(group, arcPts, pal.violet, 0.95);

    addMarker(group, [0, 0, 0], pal.ink, 0.09);
    const tip = addMarker(group, [ca, co, 0], pal.gold, 0.135);

    const lblCA = makeLabel(`CA = ${t.CA.toFixed(2)}`, pal.sky, theme);
    lblCA.position.set(ca * 0.5, -0.36, 0);
    group.add(lblCA);

    const lblCO = makeLabel(`CO = ${t.CO.toFixed(2)}`, pal.coral, theme);
    lblCO.position.set(activeStep >= 3 ? ca - 0.58 : ca + 0.62, co * 0.5, 0);
    group.add(lblCO);

    const lblH = makeLabel(`H = ${t.H.toFixed(2)}`, pal.gold, theme);
    lblH.position.set(ca * 0.42 - 0.35, co * 0.62 + 0.3, 0);
    group.add(lblH);

    const lblA = makeLabel(`α = ${t.angleDeg.toFixed(0)}°`, pal.violet, theme);
    lblA.position.set(0.78, 0.34, 0);
    group.add(lblA);

    if (activeStep >= 3) {
      const tanY = Math.max(-3.6, Math.min(3.6, R * t.tan));
      makeRod(new THREE.Vector3(R, 0, 0), new THREE.Vector3(R, tanY, 0), pal.orange, 0.052);
      addLine(group, [new THREE.Vector3(ca, co, 0), new THREE.Vector3(R, tanY, 0)], pal.orange, 0.8, true);
      const lblTan = makeLabel(`tan α = ${t.tan.toFixed(2)}`, pal.orange, theme);
      lblTan.position.set(R + 0.78, tanY * 0.52, 0);
      group.add(lblTan);
    }

    animate = (sec: number) => {
      group.rotation.y = Math.sin(sec * 0.45) * 0.14;
      tip.scale.setScalar(1 + Math.sin(sec * 3.2) * 0.16);
    };
  } else if (kind === 'cube3d') {
    // SOLID OPAQUE STUDIO-LIT (a + b)³ BINOMIAL CUBE — ZERO muddy alpha blending!
    defaultCamPos = new THREE.Vector3(7.1, 5.2, 8.9);
    defaultTarget = new THREE.Vector3(0.25, 0.2, 0.25);
    const a = Math.max(1.2, Math.min(2.6, paramA)) * 0.78;
    const b = 0.74;
    const baseSep = Math.max(0.22, paramB * 0.52);
    const ox = -(a + b) / 2;

    const specs: {
      size: [number, number, number];
      basePos: [number, number, number];
      dir: [number, number, number];
      color: string;
      showStep: number;
    }[] = [
      // a³ (1 solid sky-blue core cube)
      { size: [a, a, a], basePos: [ox + a / 2, ox + a / 2, ox + a / 2], dir: [-0.55, -0.55, -0.55], color: pal.sky, showStep: 0 },
      // 3 × a²b (3 solid teal slabs)
      { size: [b, a, a], basePos: [ox + a + b / 2, ox + a / 2, ox + a / 2], dir: [0.7, -0.45, -0.45], color: pal.teal, showStep: 1 },
      { size: [a, b, a], basePos: [ox + a / 2, ox + a + b / 2, ox + a / 2], dir: [-0.45, 0.7, -0.45], color: pal.teal, showStep: 1 },
      { size: [a, a, b], basePos: [ox + a / 2, ox + a / 2, ox + a + b / 2], dir: [-0.45, -0.45, 0.7], color: pal.teal, showStep: 1 },
      // 3 × ab² (3 solid violet bars)
      { size: [b, b, a], basePos: [ox + a + b / 2, ox + a + b / 2, ox + a / 2], dir: [0.75, 0.75, -0.45], color: pal.violet, showStep: 2 },
      { size: [b, a, b], basePos: [ox + a + b / 2, ox + a / 2, ox + a + b / 2], dir: [0.75, -0.45, 0.75], color: pal.violet, showStep: 2 },
      { size: [a, b, b], basePos: [ox + a / 2, ox + a + b / 2, ox + a + b / 2], dir: [-0.45, 0.75, 0.75], color: pal.violet, showStep: 2 },
      // b³ (1 solid gold corner cube)
      { size: [b, b, b], basePos: [ox + a + b / 2, ox + a + b / 2, ox + a + b / 2], dir: [0.9, 0.9, 0.9], color: pal.gold, showStep: 3 }
    ];

    const animatedBlocks: { mesh: THREE.Mesh; basePos: [number, number, number]; dir: [number, number, number] }[] = [];
    for (const blk of specs) {
      const isFocus = blk.showStep === activeStep || (activeStep === 0 && blk.showStep === 0);
      const startPos: [number, number, number] = [
        blk.basePos[0] + blk.dir[0] * baseSep,
        blk.basePos[1] + blk.dir[1] * baseSep,
        blk.basePos[2] + blk.dir[2] * baseSep
      ];
      // OPAQUE solid blocks so every color is 100% crisp and unambiguous!
      const colorToUse = isFocus
        ? blk.color
        : new THREE.Color(blk.color).lerp(new THREE.Color(pal.dimBox), 0.36).getStyle();
      const mesh = addCrispBox(group, blk.size[0], blk.size[1], blk.size[2], colorToUse, startPos, theme, 1, isFocus);
      animatedBlocks.push({ mesh, basePos: blk.basePos, dir: blk.dir });
    }

    const addPieceCallout = (
      from: [number, number, number],
      to: [number, number, number],
      text: string,
      color: string,
      focused: boolean
    ) => {
      addLine(group, [new THREE.Vector3(...from), new THREE.Vector3(...to)], color, focused ? 0.98 : 0.7, true);
      addMarker(group, from, color, focused ? 0.085 : 0.06);
      const lbl = makeLabel(text, color, theme, 'tag', focused ? 1 : 0.88);
      lbl.position.set(...to);
      group.add(lbl);
    };

    addPieceCallout(
      [ox - baseSep * 0.55, ox + a * 0.42, ox + a * 0.4],
      [ox - baseSep - 1.35, ox + a * 0.42, ox + a * 0.4],
      'a³ · 1 cubo',
      pal.sky,
      activeStep === 0
    );
    addPieceCallout(
      [ox + a + b + baseSep * 0.7, ox + a * 0.35, ox + a * 0.25],
      [ox + a + b + baseSep + 1.15, ox + a * 0.25, ox + a * 0.25],
      '3·a²b · 3 placas',
      pal.teal,
      activeStep === 1
    );
    addPieceCallout(
      [ox + a + b + baseSep * 0.75, ox + a + b + baseSep * 0.75, ox + a * 0.1],
      [ox + a + b + baseSep + 1.15, ox + a + b + baseSep + 0.55, ox + a * 0.1],
      '3·ab² · 3 barras',
      pal.violet,
      activeStep === 2
    );
    addPieceCallout(
      [ox + a + b + baseSep * 0.9, ox + a + b + baseSep * 0.9, ox + a + b + baseSep * 0.9],
      [ox + a + b + baseSep + 0.9, ox + a + b + baseSep + 1.25, ox + a + b + baseSep + 0.7],
      'b³ · esquina',
      pal.gold,
      activeStep === 3
    );

    const grid = new THREE.GridHelper(9.6, 12, pal.gridMajor, pal.gridMinor);
    grid.position.y = -2.45;
    group.add(grid);

    // Live breathing explode/assemble animation + gentle showcase turn
    animate = (sec: number) => {
      const s = baseSep + Math.sin(sec * 1.15) * 0.18;
      for (const bItem of animatedBlocks) {
        bItem.mesh.position.set(
          bItem.basePos[0] + bItem.dir[0] * s,
          bItem.basePos[1] + bItem.dir[1] * s,
          bItem.basePos[2] + bItem.dir[2] * s
        );
      }
      group.rotation.y = Math.sin(sec * 0.3) * 0.18;
    };
  } else if (kind === 'powers3d') {
    defaultCamPos = new THREE.Vector3(5.6, 3.8, 8.2);
    defaultTarget = new THREE.Vector3(0, -0.5, 0);
    const a = Math.max(1.2, Math.min(3.0, paramA)) * 0.78;
    const exp = Math.max(1, Math.min(3, Math.round(paramB)));
    const floorY = -1.8;

    const grid = new THREE.GridHelper(10, 12, pal.gridMajor, pal.gridMinor);
    grid.position.y = floorY;
    group.add(grid);

    const items: THREE.Mesh[] = [];
    items.push(addCrispBox(group, 0.28, a, 0.28, pal.sky, [-2.6, floorY + a / 2, 0], theme, 1, exp === 1));
    const l1 = makeLabel(`a¹ = ${paramA.toFixed(1)} (1D)`, pal.sky, theme);
    l1.position.set(-2.6, floorY - 0.38, 0.4);
    group.add(l1);

    if (exp >= 2) {
      items.push(addCrispBox(group, a, a, 0.26, pal.violet, [-0.25, floorY + a / 2, 0], theme, 1, exp === 2));
      const l2 = makeLabel(`a² = ${(paramA ** 2).toFixed(1)} (2D)`, pal.violet, theme);
      l2.position.set(-0.25, floorY - 0.38, 0.4);
      group.add(l2);
    }

    if (exp >= 3) {
      items.push(addCrispBox(group, a, a, a, pal.gold, [2.5, floorY + a / 2, 0], theme, 1, true));
      const l3 = makeLabel(`a³ = ${(paramA ** 3).toFixed(1)} (3D)`, pal.gold, theme);
      l3.position.set(2.5, floorY - 0.38, a * 0.6);
      group.add(l3);
    }

    animate = (sec: number) => {
      group.rotation.y = Math.sin(sec * 0.38) * 0.16;
      const last = items[items.length - 1];
      if (last) last.rotation.y = Math.sin(sec * 0.7) * 0.14;
    };
  } else if (kind === 'helix3d') {
    defaultCamPos = new THREE.Vector3(5.6, 3.2, 8.2);
    defaultTarget = new THREE.Vector3(0, 0, 0);
    addFloorAndAxes(group, pal, theme, -2.4, 4.0);

    const turns = Math.max(1, Math.min(3.5, paramB));
    const R = 1.65;
    const pts: THREE.Vector3[] = [];
    const total = Math.round(turns * 72);
    for (let i = 0; i <= total; i++) {
      const th = (i / total) * turns * Math.PI * 2;
      const z = -2.8 + (i / total) * 5.6;
      pts.push(new THREE.Vector3(Math.cos(th) * R, Math.sin(th) * R, z));
    }
    const curve = new THREE.CatmullRomCurve3(pts);
    const tubeGeo = new THREE.TubeGeometry(curve, 180, 0.056, 16, false);
    group.add(new THREE.Mesh(tubeGeo, makeLitMat(pal.coral, 1, 0.36, 0.12)));

    const cGeo = new THREE.TorusGeometry(R, 0.032, 16, 88);
    const cap = new THREE.Mesh(cGeo, makeLitMat(pal.sky, 0.9, 0.48));
    cap.position.z = -2.8;
    group.add(cap);

    const u0 = Math.max(0, Math.min(1, paramA / 360));
    const pNow = curve.getPointAt(u0);
    const beacon = addMarker(group, [pNow.x, pNow.y, pNow.z], pal.gold, 0.145);

    const armGeo = new THREE.BufferGeometry().setFromPoints([new THREE.Vector3(0, 0, pNow.z), pNow]);
    const armLine = new THREE.Line(
      armGeo,
      new THREE.LineBasicMaterial({ color: new THREE.Color(pal.gold), transparent: true, opacity: 0.95 })
    );
    group.add(armLine);

    const lbl = makeLabel('sen θ (altura) · cos θ (ancho)', pal.coral, theme);
    lbl.position.set(0, 2.38, 0);
    group.add(lbl);

    // Continuous smooth traveling bead along the 3D helix!
    animate = (sec: number) => {
      const u = (u0 + sec * 0.14) % 1;
      const p = curve.getPointAt(u);
      beacon.position.copy(p);
      const attr = armLine.geometry.attributes.position as THREE.BufferAttribute;
      attr.setXYZ(0, 0, 0, p.z);
      attr.setXYZ(1, p.x, p.y, p.z);
      attr.needsUpdate = true;
      group.rotation.y = Math.sin(sec * 0.28) * 0.16;
    };
  } else if (kind === 'parabola3d') {
    defaultCamPos = new THREE.Vector3(4.8, 3.8, 8.2);
    defaultTarget = new THREE.Vector3(0, 0, 0);
    addFloorAndAxes(group, pal, theme, -2.6, 4.4);

    const coeffs =
      lessonWorldId === 'ecuaciones' && lessonId === 'ecuaciones-cuadraticas'
        ? { a: 1, b: -5, c: 6 }
        : { a: paramA, b: 0, c: paramB };
    const p = parabola2DData(coeffs.a, coeffs.b, coeffs.c);

    let mainCurve: THREE.CatmullRomCurve3 | null = null;
    for (let iz = -2; iz <= 2; iz++) {
      const z = iz * 0.75;
      const pts: THREE.Vector3[] = [];
      for (let i = 0; i <= 60; i++) {
        const x = -3.8 + (i / 60) * 7.6;
        const y = Math.max(-3.0, Math.min(3.5, p.a * x * x + p.b * x + p.c));
        pts.push(new THREE.Vector3(x, y, z));
      }
      if (iz === 0) {
        mainCurve = new THREE.CatmullRomCurve3(pts);
        const geo = new THREE.TubeGeometry(mainCurve, 112, 0.062, 16, false);
        group.add(new THREE.Mesh(geo, makeLitMat(pal.gold, 1, 0.36, 0.12)));
      } else {
        addLine(group, pts, pal.sky, 0.44);
      }
    }

    if (activeStep >= 1 && Math.abs(p.xv) <= 4) {
      const yv = Math.max(-3.0, Math.min(3.5, p.yv));
      addLine(group, [new THREE.Vector3(p.xv, -2.6, 0), new THREE.Vector3(p.xv, 3.4, 0)], pal.sky, 0.78, true);
      addMarker(group, [p.xv, yv, 0], pal.sky, 0.13);
      const lv = makeLabel(`Vértice (${p.xv.toFixed(1)}; ${p.yv.toFixed(1)})`, pal.sky, theme);
      lv.position.set(p.xv, yv - 0.54, 0);
      group.add(lv);
    }

    if (activeStep >= 2) {
      p.roots.forEach((rx, idx) => {
        if (Math.abs(rx) <= 4.2) {
          addMarker(group, [rx, 0, 0], pal.teal, 0.14);
          const lr = makeLabel(`x${idx + 1} = ${rx.toFixed(1)}`, pal.teal, theme);
          lr.position.set(rx, 0.54, 0);
          group.add(lr);
        }
      });
    }

    const runner = mainCurve ? addMarker(group, [0, 0, 0], pal.coral, 0.12) : null;
    animate = (sec: number) => {
      if (mainCurve && runner) {
        const u = 0.5 + Math.sin(sec * 0.9) * 0.42;
        runner.position.copy(mainCurve.getPointAt(u));
      }
      group.rotation.y = Math.sin(sec * 0.32) * 0.14;
    };
  } else if (kind === 'rational3d') {
    defaultCamPos = new THREE.Vector3(5.2, 3.5, 8.6);
    defaultTarget = new THREE.Vector3(0, 0.2, 0);
    addFloorAndAxes(group, pal, theme, -2.6, 4.4);

    const root = paramA;
    const wall = paramB;

    const wallGeo = new THREE.PlaneGeometry(3.8, 6.2);
    const wallMat = new THREE.MeshBasicMaterial({
      color: new THREE.Color(pal.coral),
      transparent: true,
      opacity: theme === 'paper' ? 0.14 : 0.2,
      side: THREE.DoubleSide,
      depthWrite: false
    });
    const wallMesh = new THREE.Mesh(wallGeo, wallMat);
    wallMesh.rotation.y = Math.PI / 2;
    wallMesh.position.set(wall, 0.3, 0);
    group.add(wallMesh);
    wallMesh.add(
      new THREE.LineSegments(
        new THREE.EdgesGeometry(wallGeo),
        new THREE.LineBasicMaterial({ color: new THREE.Color(pal.coral), transparent: true, opacity: 0.92 })
      )
    );

    const lw = makeLabel(`muro x ≠ ${wall.toFixed(1)}`, pal.coral, theme);
    lw.position.set(wall, 3.05, 0);
    group.add(lw);

    const buildBranch = (xStart: number, xEnd: number) => {
      const pts: THREE.Vector3[] = [];
      const steps = 48;
      for (let i = 0; i <= steps; i++) {
        const x = xStart + (i / steps) * (xEnd - xStart);
        const raw = rationalValueAt(x, root, wall);
        if (raw === null || Math.abs(raw) > 3.8) continue;
        pts.push(new THREE.Vector3(x, raw, 0));
      }
      if (pts.length >= 2) {
        const curve = new THREE.CatmullRomCurve3(pts);
        const geo = new THREE.TubeGeometry(curve, 72, 0.06, 14, false);
        group.add(new THREE.Mesh(geo, makeLitMat(pal.sky, 1, 0.4, 0.12)));
      }
    };
    buildBranch(-4.2, wall - 0.18);
    buildBranch(wall + 0.18, 4.2);

    const rootDot = Math.abs(root) <= 4.2 ? addMarker(group, [root, 0, 0], pal.teal, 0.145) : null;
    if (rootDot) {
      const lr = makeLabel(`cero x = ${root.toFixed(1)}`, pal.teal, theme);
      lr.position.set(root, -0.58, 0);
      group.add(lr);
    }

    animate = (sec: number) => {
      group.rotation.y = Math.sin(sec * 0.34) * 0.16;
      if (rootDot) rootDot.scale.setScalar(1 + Math.sin(sec * 3.0) * 0.16);
    };
  } else if (kind === 'planes3d') {
    defaultCamPos = new THREE.Vector3(5.6, 3.6, 8.6);
    defaultTarget = new THREE.Vector3(0, 0.2, 0);
    addFloorAndAxes(group, pal, theme, -2.6, 4.2);

    const m1 = 1;
    const b1 = 0.5;
    const m2 = paramA;
    const b2 = paramB;

    const addPlaneEq = (m: number, b: number, colorHex: string) => {
      const geo = new THREE.BufferGeometry();
      const x1 = -3.4;
      const x2 = 3.4;
      const z1 = -2.2;
      const z2 = 2.2;
      const y1 = Math.max(-3.0, Math.min(3.5, m * x1 + b));
      const y2 = Math.max(-3.0, Math.min(3.5, m * x2 + b));
      const verts = new Float32Array([
        x1, y1, z1, x2, y2, z1, x2, y2, z2,
        x1, y1, z1, x2, y2, z2, x1, y1, z2
      ]);
      geo.setAttribute('position', new THREE.BufferAttribute(verts, 3));
      geo.computeVertexNormals();
      const mat = new THREE.MeshBasicMaterial({
        color: new THREE.Color(colorHex),
        transparent: true,
        opacity: theme === 'paper' ? 0.24 : 0.34,
        side: THREE.DoubleSide,
        depthWrite: false
      });
      const mesh = new THREE.Mesh(geo, mat);
      group.add(mesh);
      mesh.add(
        new THREE.LineSegments(
          new THREE.EdgesGeometry(geo),
          new THREE.LineBasicMaterial({ color: new THREE.Color(colorHex), transparent: true, opacity: 0.96 })
        )
      );
    };

    addPlaneEq(m1, b1, pal.sky);
    addPlaneEq(m2, b2, pal.violet);

    const le1 = makeLabel('E₁: y = x + 0,5', pal.sky, theme);
    le1.position.set(2.9, Math.max(-2.6, Math.min(3.1, m1 * 2.9 + b1)), 2.1);
    group.add(le1);

    const le2 = makeLabel(`E₂: y = ${m2.toFixed(1)}x + ${b2.toFixed(1)}`, pal.violet, theme);
    le2.position.set(-2.9, Math.max(-2.6, Math.min(3.1, m2 * -2.9 + b2)), 2.1);
    group.add(le2);

    const sys = linearSystem2DData(m1, b1, m2, b2);
    let crossDot: THREE.Mesh | null = null;
    if (sys.status === 'unique' && sys.x !== null && sys.y !== null) {
      addLine(group, [new THREE.Vector3(sys.x, sys.y, -2.3), new THREE.Vector3(sys.x, sys.y, 2.3)], pal.gold, 1);
      crossDot = addMarker(group, [sys.x, sys.y, 0], pal.gold, 0.155);
      const ls = makeLabel(`(${sys.x.toFixed(1)}; ${sys.y.toFixed(1)})`, pal.gold, theme);
      ls.position.set(sys.x, sys.y + 0.56, 0);
      group.add(ls);
    } else {
      const lp = makeLabel(sys.status === 'parallel' ? 'Paralelos: sin cruce' : 'Coincidentes: ∞', pal.coral, theme);
      lp.position.set(0, 2.5, 0);
      group.add(lp);
    }

    animate = (sec: number) => {
      group.rotation.y = Math.sin(sec * 0.34) * 0.18;
      if (crossDot) crossDot.scale.setScalar(1 + Math.sin(sec * 3.0) * 0.18);
    };
  } else {
    // wave3d: LIVE traveling radial ripple mesh + CLEAN quad-only grid (zero jagged diagonals!)
    defaultCamPos = new THREE.Vector3(7.6, 5.5, 10.2);
    defaultTarget = new THREE.Vector3(0, 0, 0);

    const amp = paramA;
    const freq = paramB;
    const segs = 40;
    const size = 6.4;
    const geo = new THREE.PlaneGeometry(size, size, segs, segs);
    geo.rotateX(-Math.PI / 2);

    const posAttr = geo.attributes.position as THREE.BufferAttribute;
    const colors = new Float32Array(posAttr.count * 3);
    geo.setAttribute('color', new THREE.BufferAttribute(colors, 3));
    const colAttr = geo.attributes.color as THREE.BufferAttribute;

    const colLow = new THREE.Color(pal.waveLow);
    const colMid = new THREE.Color(pal.waveMid);
    const colHigh = new THREE.Color(pal.waveHigh);
    const tmp = new THREE.Color();

    const { lines: quadGrid, updateFromSurface } = buildQuadGridLines(size, segs);
    (quadGrid.material as THREE.LineBasicMaterial).color.setHex(pal.wireColor);

    const updateWave = (phase: number) => {
      for (let i = 0; i < posAttr.count; i++) {
        const x = posAttr.getX(i);
        const z = posAttr.getZ(i);
        const r = Math.sqrt(x * x + z * z);
        const y = amp * Math.sin(freq * r * 1.5 - phase) * Math.exp(-r / 5.5);
        posAttr.setY(i, y);
        const t = Math.max(0, Math.min(1, (y + amp) / Math.max(0.2, amp * 2)));
        if (t < 0.5) tmp.copy(colLow).lerp(colMid, t * 2);
        else tmp.copy(colMid).lerp(colHigh, (t - 0.5) * 2);
        colAttr.setXYZ(i, tmp.r, tmp.g, tmp.b);
      }
      posAttr.needsUpdate = true;
      colAttr.needsUpdate = true;
      geo.computeVertexNormals();
      updateFromSurface(posAttr);
    };

    updateWave(0);

    const mat = new THREE.MeshLambertMaterial({
      vertexColors: true,
      side: THREE.DoubleSide
    });
    const mesh = new THREE.Mesh(geo, mat);
    group.add(mesh);
    group.add(quadGrid);

    const lw = makeLabel(`A = ${amp.toFixed(1)} · f = ${freq.toFixed(1)}`, pal.gold, theme);
    lw.position.set(0, amp + 0.72, 0);
    group.add(lw);

    animate = (sec: number) => {
      updateWave(sec * 2.1);
      group.rotation.y = Math.sin(sec * 0.25) * 0.16;
    };
  }

  return {
    group,
    defaultCamPos,
    defaultTarget,
    animate,
    dispose: () => disposeThreeGroup(group)
  };
}
