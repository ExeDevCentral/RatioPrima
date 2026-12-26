import React, { useEffect, useMemo, useRef, useState } from 'react';
import type { Lesson } from '../../data/types';
import { KaTeXInline } from '../KaTeXView';
import Icon from '../ui/Icon';
import {
  clamp,
  easeOutCubic,
  lerp,
  lerpVec3,
  projectPoint,
  unprojectToPlaneZ0,
  type Vec3
} from '../../lib/geometry3d';
import {
  SCENE_BUILD_STEPS,
  SCENE_META,
  SCENE_ORDER,
  computeLiveSceneFormula,
  sceneBuildStepForLesson,
  sceneForLesson,
  type Scene3DKind
} from './scene3dConfig';
import { openMathTutor } from '../../lib/tutorBridge';

export { SCENE_BUILD_STEPS, SCENE_META, SCENE_ORDER, sceneBuildStepForLesson, sceneForLesson };
export type { Scene3DKind };

type SpeedMode = '0.5x' | '1x' | '1.8x';
type CameraPreset = 'free3d' | 'front' | 'side' | 'top';

const SPEED_CONFIG: Record<SpeedMode, { label: string; drawMs: number; holdMs: number }> = {
  '0.5x': { label: '0.5×', drawMs: 8800, holdMs: 2200 },
  '1x': { label: '1×', drawMs: 4600, holdMs: 1600 },
  '1.8x': { label: '1.8×', drawMs: 2400, holdMs: 1000 }
};

const CAMERA_PRESETS: Array<{ id: CameraPreset; label: string; title: string }> = [
  { id: 'free3d', label: '3D Libre', title: 'Vista espacial en perspectiva' },
  { id: 'front', label: 'Frente', title: 'Vista frontal (plano XY)' },
  { id: 'side', label: 'De Costado', title: 'Vista lateral (plano YZ): ideal para ver ondas y perfiles' },
  { id: 'top', label: 'Arriba', title: 'Vista superior (plano XZ)' }
];

function defaultZoomFor(k: Scene3DKind): number {
  switch (k) {
    case 'righttriangle3d':
      return 2.65;
    case 'cube3d':
      return 2.32;
    case 'powers3d':
      return 2.1;
    case 'helix3d':
      return 2.02;
    case 'sets3d':
      return 1.94;
    case 'parabola3d':
    case 'rational3d':
    case 'planes3d':
    case 'wave3d':
    default:
      return 1.9;
  }
}

function cameraAnglesFor(preset: CameraPreset, kind: Scene3DKind): { yaw: number; pitch: number } {
  switch (preset) {
    case 'front':
      return { yaw: 0, pitch: 0 };
    case 'side':
      return { yaw: Math.PI / 2 - 0.02, pitch: 0.04 };
    case 'top':
      return { yaw: 0, pitch: 1.18 };
    case 'free3d':
    default:
      if (kind === 'righttriangle3d') return { yaw: 0.5, pitch: 0.24 };
      if (kind === 'sets3d') return { yaw: 0.42, pitch: 0.34 };
      return { yaw: 0.62, pitch: 0.34 };
  }
}

interface Face3D {
  pts: Vec3[];
  fill: string;
  stroke: string;
  depth: number;
}

/** Geometría compartida entre el render y el panel de datos en vivo. */
export const RT_RADIUS = 3.4;
export const RT_OX = 0;
export const RT_OY = 0;

function pushBox(
  faces: Face3D[],
  cx: number,
  cy: number,
  cz: number,
  sx: number,
  sy: number,
  sz: number,
  colorRgb: string,
  yaw: number,
  pitch: number,
  zoom: number,
  w: number,
  h: number,
  alphaBoost = 1
) {
  const hx = sx / 2;
  const hy = sy / 2;
  const hz = sz / 2;
  const v: Vec3[] = [
    { x: cx - hx, y: cy - hy, z: cz - hz },
    { x: cx + hx, y: cy - hy, z: cz - hz },
    { x: cx + hx, y: cy + hy, z: cz - hz },
    { x: cx - hx, y: cy + hy, z: cz - hz },
    { x: cx - hx, y: cy - hy, z: cz + hz },
    { x: cx + hx, y: cy - hy, z: cz + hz },
    { x: cx + hx, y: cy + hy, z: cz + hz },
    { x: cx - hx, y: cy + hy, z: cz + hz }
  ];
  const quads: Array<[number, number, number, number, number]> = [
    [0, 1, 2, 3, 0.28],
    [4, 5, 6, 7, 0.36],
    [0, 1, 5, 4, 0.2],
    [2, 3, 7, 6, 0.44],
    [0, 3, 7, 4, 0.24],
    [1, 2, 6, 5, 0.32]
  ];
  for (const [i0, i1, i2, i3, alpha] of quads) {
    const pts = [v[i0], v[i1], v[i2], v[i3]];
    const avgZ =
      pts.reduce((acc, p) => acc + projectPoint(p, yaw, pitch, zoom, w, h).depth, 0) / 4;
    faces.push({
      pts,
      fill: `rgba(${colorRgb}, ${Math.min(0.85, alpha * alphaBoost)})`,
      stroke: `rgba(${colorRgb}, ${Math.min(1, 0.85 * alphaBoost)})`,
      depth: avgZ
    });
  }
}

const RT_PRESETS = [
  { label: '30°', value: 30 },
  { label: '45°', value: 45 },
  { label: '60°', value: 60 },
  { label: '3-4-5', value: 36.87 }
];

const fmt3 = (value: number) => value.toFixed(3).replace('.', ',');
const texNum = (value: number) => value.toFixed(3).replace('.', '{,}');

function RightTriangleReadout({
  angle,
  scale,
  activeStep,
  compact,
  onPreset
}: {
  angle: number;
  scale: number;
  activeStep: number;
  compact: boolean;
  onPreset: (degrees: number) => void;
}) {
  const deg = clamp(angle, 2, 89);
  const rad = (deg * Math.PI) / 180;
  const sin = Math.sin(rad);
  const cos = Math.cos(rad);
  const tan = Math.tan(rad);
  const H = scale;
  const CA = scale * cos;
  const CO = scale * sin;
  const activeKey = ['h', 'cat', 'sincos', 'tan'][Math.min(3, Math.max(0, activeStep))] ?? 'h';
  const identity = `${texNum(CA * CA)}+${texNum(CO * CO)}=${texNum(H * H)}`;

  const exactLine =
    Math.abs(deg - 30) < 0.4
      ? '\\text{exacto: }\\ \\operatorname{sen}\\alpha=\\tfrac12,\\ \\cos\\alpha=\\tfrac{\\sqrt3}{2},\\ \\tan\\alpha=\\tfrac{\\sqrt3}{3}'
      : Math.abs(deg - 45) < 0.4
        ? '\\text{exacto: }\\ \\operatorname{sen}\\alpha=\\tfrac{\\sqrt2}{2},\\ \\cos\\alpha=\\tfrac{\\sqrt2}{2},\\ \\tan\\alpha=1'
        : Math.abs(deg - 60) < 0.4
          ? '\\text{exacto: }\\ \\operatorname{sen}\\alpha=\\tfrac{\\sqrt3}{2},\\ \\cos\\alpha=\\tfrac12,\\ \\tan\\alpha=\\sqrt3'
          : null;
  const near345 = Math.abs(sin - 0.6) < 0.008 && Math.abs(cos - 0.8) < 0.008;

  const rows = [
    { key: 'sin', label: 'sen α', value: sin, color: '#fb7185', ratio: sin },
    { key: 'cos', label: 'cos α', value: cos, color: '#22d3ee', ratio: cos },
    { key: 'tan', label: 'tan α', value: tan, color: '#fb923c', ratio: Math.min(1, tan / 3) }
  ];

  return (
    <section className={`rt-readout ${compact ? 'compact' : ''}`} aria-label="Lectura trigonométrica en vivo">
      <div className="rt-readout-head">
        <span className="eyebrow">Razones en vivo</span>
        <span className="rt-angle">
          α = {deg.toFixed(1)}° · {fmt3(rad)} rad · β = {(90 - deg).toFixed(1)}°
        </span>
      </div>

      {exactLine ? (
        <div className="rt-exact">
          <KaTeXInline math={exactLine} />
        </div>
      ) : near345 ? (
        <div className="rt-exact">
          ≈ triángulo 3-4-5:{' '}
          <KaTeXInline math={'\\operatorname{sen}\\alpha=\\tfrac35,\\ \\cos\\alpha=\\tfrac45,\\ \\tan\\alpha=\\tfrac34'} />
        </div>
      ) : null}

      <div className="rt-bars">
        {rows.map((row) => (
          <div
            key={row.key}
            className={`rt-bar-row ${activeKey === (row.key === 'tan' ? 'tan' : 'sincos') ? 'is-active' : ''}`}
          >
            <span style={{ color: row.color }}>{row.label}</span>
            <span className="rt-bar-track">
              <span
                className="rt-bar-fill"
                style={{
                  width: `${Math.max(0, Math.min(1, row.ratio)) * 100}%`,
                  background: row.color,
                  color: row.color
                }}
              />
            </span>
            <strong>{row.value > 9.99 ? '→ ∞' : fmt3(row.value)}</strong>
          </div>
        ))}
      </div>

      {!compact ? (
        <>
          <div className={`rt-formula rt-identity ${activeKey === 'tan' ? 'is-active' : ''}`}>
            <KaTeXInline
              math={`\\textcolor{#22d3ee}{CA}^2+\\textcolor{#fb7185}{CO}^2=\\textcolor{#fde047}{H}^2\\;\\Rightarrow\\;${identity}`}
            />
          </div>
          <div className="rt-presets">
            <span>Ángulos clave:</span>
            {RT_PRESETS.map((preset) => (
              <button
                key={preset.label}
                type="button"
                className={`chip ${Math.abs(deg - preset.value) < 0.3 ? 'active' : ''}`}
                onClick={() => onPreset(preset.value)}
              >
                {preset.label}
              </button>
            ))}
          </div>
        </>
      ) : null}
    </section>
  );
}

export default function Math3DScene({
  lesson,
  activeStep = 0,
  activeFormula,
  caption,
  allowSwitch = false,
  compact = false,
  cinema = false,
  onKindChange,
  onAskTutor,
  guided = false
}: {
  lesson: Lesson;
  activeStep?: number;
  activeFormula?: string;
  caption?: string;
  allowSwitch?: boolean;
  compact?: boolean;
  cinema?: boolean;
  onKindChange?: (kind: Scene3DKind) => void;
  onAskTutor?: (prompt: string, kind: Scene3DKind) => void;
  guided?: boolean;
}) {
  const defaultKind = useMemo(() => sceneForLesson(lesson), [lesson]);
  const [kind, setKind] = useState<Scene3DKind>(defaultKind);
  const meta = SCENE_META[kind];
  const buildSteps = SCENE_BUILD_STEPS[kind] ?? [];
  const sceneStep = sceneBuildStepForLesson(lesson, activeStep);

  const [paramA, setParamA] = useState<number>(meta.defaultA);
  const [paramB, setParamB] = useState<number>(meta.defaultB);
  const [autoRotate, setAutoRotate] = useState<boolean>(!guided);
  const [buildStep, setBuildStep] = useState<number>(guided ? sceneStep : 0);
  const [autoBuild, setAutoBuild] = useState<boolean>(!guided);
  const [speed, setSpeed] = useState<SpeedMode>('1x');
  const [manualScrub, setManualScrub] = useState<number | null>(null);
  const [progressPct, setProgressPct] = useState<number>(0);
  const [cameraPreset, setCameraPreset] = useState<CameraPreset>('free3d');

  useEffect(() => {
    setKind(defaultKind);
  }, [defaultKind]);

  useEffect(() => {
    const nextMeta = SCENE_META[kind];
    setParamA(nextMeta.defaultA);
    setParamB(nextMeta.defaultB);
    setBuildStep(0);
    setManualScrub(null);
    setProgressPct(0);
    setCameraPreset('free3d');
    const prefersReduced =
      typeof window !== 'undefined' &&
      (window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ||
        document.documentElement.classList.contains('reduce-motion'));
    setAutoBuild(!guided && !prefersReduced);
    setAutoRotate(!guided && !prefersReduced);
    onKindChange?.(kind);
  }, [kind, guided, onKindChange]);

  useEffect(() => {
    if (!guided) return;
    setAutoRotate(false);
    setAutoBuild(false);
    setManualScrub(null);
    if (buildSteps.length) {
      setBuildStep(Math.min(buildSteps.length - 1, Math.max(0, sceneStep)));
    }
  }, [activeStep, buildSteps.length, guided, sceneStep]);

  // Subtle reactive animation when switching theory/step blocks
  useEffect(() => {
    if (kind === 'helix3d') {
      setParamA((30 + activeStep * 45) % 360);
    } else if (kind === 'cube3d') {
      setParamB(activeStep === 0 ? 0.1 : activeStep === 1 ? 0.85 : 1.35);
    } else if (kind === 'powers3d') {
      setParamB(Math.min(3, Math.max(1, activeStep + 1)));
    } else if (kind === 'righttriangle3d') {
      const notable = [37, 45, 60, 30];
      setParamA(notable[Math.min(notable.length - 1, Math.max(0, activeStep))] ?? 37);
    }
  }, [activeStep, kind]);

  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const yawRef = useRef(0.62);
  const pitchRef = useRef(0.34);
  const targetCamRef = useRef<{ yaw: number; pitch: number } | null>(null);
  const zoomRef = useRef(defaultZoomFor(kind));
  const draggingRef = useRef(false);
  const lastRef = useRef<{ x: number; y: number } | null>(null);
  const pointersRef = useRef<Map<number, { x: number; y: number }>>(new Map());
  const pinchRef = useRef<{ dist: number; zoom: number } | null>(null);
  const handleDragRef = useRef(false);
  const manualZoomRef = useRef(false);
  const fitZoomRef = useRef(2.65);
  const visibleRef = useRef(true);
  const stepStartRef = useRef<number>(typeof performance !== 'undefined' ? performance.now() : 0);
  const lastAutoAdvanceKeyRef = useRef<string>('');
  const lastPctReportRef = useRef<{ t: number; pct: number }>({ t: 0, pct: -1 });

  useEffect(() => {
    stepStartRef.current = typeof performance !== 'undefined' ? performance.now() : 0;
  }, [buildStep, kind]);

  useEffect(() => {
    const cam = cameraAnglesFor('free3d', kind);
    yawRef.current = cam.yaw;
    pitchRef.current = cam.pitch;
    targetCamRef.current = null;
    zoomRef.current = defaultZoomFor(kind);
    manualZoomRef.current = false;
  }, [kind]);

  const stateRef = useRef({
    kind,
    paramA,
    paramB,
    autoRotate,
    autoBuild,
    guided,
    speed,
    manualScrub,
    activeStep,
    buildStep,
    buildCount: buildSteps.length,
    lessonId: lesson.id,
    lessonWorldId: lesson.worldId
  });
  useEffect(() => {
    stateRef.current = {
      kind,
      paramA,
      paramB,
      autoRotate,
      autoBuild,
      guided,
      speed,
      manualScrub,
      activeStep,
      buildStep,
      buildCount: buildSteps.length,
      lessonId: lesson.id,
      lessonWorldId: lesson.worldId
    };
  }, [
    kind,
    paramA,
    paramB,
    autoRotate,
    autoBuild,
    guided,
    speed,
    manualScrub,
    activeStep,
    buildStep,
    buildSteps.length,
    lesson.id,
    lesson.worldId
  ]);

  const applyCameraPreset = (preset: CameraPreset) => {
    setCameraPreset(preset);
    const angles = cameraAnglesFor(preset, kind);
    targetCamRef.current = angles;
    manualZoomRef.current = false;
    zoomRef.current = kind === 'righttriangle3d' ? fitZoomRef.current : defaultZoomFor(kind);
    if (preset === 'free3d') {
      setAutoRotate(true);
    } else {
      setAutoRotate(false);
    }
  };

  const selectStep = (idx: number) => {
    setBuildStep(idx);
    setManualScrub(null);
    stepStartRef.current = typeof performance !== 'undefined' ? performance.now() : 0;
    lastAutoAdvanceKeyRef.current = '';
    setProgressPct(0);
  };

  const togglePlayBuild = () => {
    if (autoBuild) {
      setAutoBuild(false);
    } else {
      setManualScrub(null);
      stepStartRef.current = typeof performance !== 'undefined' ? performance.now() : 0;
      lastAutoAdvanceKeyRef.current = '';
      setAutoBuild(true);
    }
  };

  const restartBuild = () => {
    setBuildStep(0);
    setManualScrub(null);
    stepStartRef.current = typeof performance !== 'undefined' ? performance.now() : 0;
    lastAutoAdvanceKeyRef.current = '';
    setProgressPct(0);
    setAutoBuild(true);
  };

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let animId = 0;
    let width = 0;
    let height = 0;
    const start = performance.now();

    const resize = () => {
      const rect = canvas.getBoundingClientRect();
      const dpr = Math.min(2, window.devicePixelRatio || 1);
      width = rect.width;
      height = rect.height;
      if (canvas.width !== Math.round(width * dpr) || canvas.height !== Math.round(height * dpr)) {
        canvas.width = Math.round(width * dpr);
        canvas.height = Math.round(height * dpr);
      }
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

      let maxDx = 1;
      let maxDy = 1;
      for (const yaw of [0.28, 0.5, 0.72]) {
        for (let i = 0; i < 90; i += 1) {
          const t = (i / 90) * Math.PI * 2;
          const p = projectPoint(
            { x: Math.cos(t) * RT_RADIUS, y: Math.sin(t) * RT_RADIUS, z: 0 },
            yaw,
            0.27,
            1,
            width,
            height
          );
          maxDx = Math.max(maxDx, Math.abs(p.x - width / 2));
          maxDy = Math.max(maxDy, Math.abs(p.y - height / 2));
        }
      }
      const margin = 0.94;
      const zoomFit = Math.min((margin * width) / 2 / maxDx, (margin * height) / 2 / maxDy);
      fitZoomRef.current = Math.max(0.9, Math.min(3.6, zoomFit));
    };

    const obs = new ResizeObserver(resize);
    obs.observe(canvas);
    resize();

    const visObs =
      typeof IntersectionObserver !== 'undefined'
        ? new IntersectionObserver(
            (entries) => {
              visibleRef.current = entries.some((entry) => entry.isIntersecting);
            },
            { threshold: 0.01 }
          )
        : null;
    visObs?.observe(canvas);

    const drawSeg = (
      a: Vec3,
      b: Vec3,
      color: string,
      lineWidth = 1.3,
      glow = 0,
      dash: number[] | null = null
    ) => {
      const pa = projectPoint(a, yawRef.current, pitchRef.current, zoomRef.current, width, height);
      const pb = projectPoint(b, yawRef.current, pitchRef.current, zoomRef.current, width, height);
      ctx.beginPath();
      ctx.strokeStyle = color;
      ctx.lineWidth = lineWidth;
      if (glow > 0) {
        ctx.shadowColor = color;
        ctx.shadowBlur = glow;
      }
      ctx.setLineDash(dash ?? []);
      ctx.moveTo(pa.x, pa.y);
      ctx.lineTo(pb.x, pb.y);
      ctx.stroke();
      ctx.setLineDash([]);
      ctx.shadowBlur = 0;
    };

    const drawDot = (p: Vec3, r: number, color: string, glow = 12) => {
      const pp = projectPoint(p, yawRef.current, pitchRef.current, zoomRef.current, width, height);
      ctx.beginPath();
      ctx.fillStyle = color;
      if (glow > 0) {
        ctx.shadowColor = color;
        ctx.shadowBlur = glow;
      }
      ctx.arc(pp.x, pp.y, r, 0, Math.PI * 2);
      ctx.fill();
      ctx.shadowBlur = 0;
    };

    const drawText3D = (p: Vec3, text: string, color: string) => {
      const pp = projectPoint(p, yawRef.current, pitchRef.current, zoomRef.current, width, height);
      ctx.font = '600 11px ui-monospace, monospace';
      ctx.fillStyle = color;
      ctx.fillText(text, pp.x + 4, pp.y - 4);
    };

    const drawTag3D = (
      p: Vec3,
      text: string,
      color: string,
      dx = 0,
      dy = 0,
      fontSize = 12
    ) => {
      const pp = projectPoint(p, yawRef.current, pitchRef.current, zoomRef.current, width, height);
      ctx.save();
      ctx.font = `700 ${fontSize}px ui-monospace, monospace`;
      const w = ctx.measureText(text).width + 16;
      const h = fontSize + 10;
      const x = pp.x + dx - w / 2;
      const y = pp.y + dy - h / 2;
      ctx.fillStyle = 'rgba(3, 8, 18, 0.9)';
      ctx.strokeStyle = color;
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.roundRect(x, y, w, h, 7);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = color;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(text, x + w / 2, y + h / 2);
      ctx.restore();
    };

    const drawLaserBeam = (target: Vec3 | null, color: string, active: boolean, timeSec: number) => {
      if (!active || !target) return;
      if (
        typeof document !== 'undefined' &&
        (document.documentElement.classList.contains('laser-off') ||
          document.documentElement.classList.contains('reduce-motion'))
      ) {
        return;
      }
      const emitter: Vec3 = { x: -3.85, y: 3.75, z: 3.1 };
      const pe = projectPoint(emitter, yawRef.current, pitchRef.current, zoomRef.current, width, height);
      const pt = projectPoint(target, yawRef.current, pitchRef.current, zoomRef.current, width, height);

      // Subtle guide drop-line to floor plane for clear 3D depth reading
      drawSeg(target, { x: target.x, y: -3.4, z: target.z }, 'rgba(148, 163, 184, 0.22)', 1, 0, [3, 5]);

      // Outer optical glow beam
      ctx.save();
      ctx.globalAlpha = 0.58;
      ctx.strokeStyle = color;
      ctx.lineWidth = 3.2;
      ctx.shadowColor = color;
      ctx.shadowBlur = 18;
      ctx.beginPath();
      ctx.moveTo(pe.x, pe.y);
      ctx.lineTo(pt.x, pt.y);
      ctx.stroke();
      ctx.restore();

      // White core beam
      ctx.save();
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.92)';
      ctx.lineWidth = 1.15;
      ctx.beginPath();
      ctx.moveTo(pe.x, pe.y);
      ctx.lineTo(pt.x, pt.y);
      ctx.stroke();
      ctx.restore();

      // Emitter lens dot
      drawDot(emitter, 5, '#22d3ee', 16);
      drawDot(emitter, 2.2, '#ffffff', 0);

      // Active laser spark at target
      const pulse = 4.2 + Math.sin(timeSec * 11) * 1.4;
      drawDot(target, pulse, color, 22);
      drawDot(target, 2.1, '#ffffff', 0);
    };

    const renderFaces = (faces: Face3D[]) => {
      faces.sort((a, b) => b.depth - a.depth);
      for (const f of faces) {
        const p0 = projectPoint(f.pts[0], yawRef.current, pitchRef.current, zoomRef.current, width, height);
        ctx.beginPath();
        ctx.moveTo(p0.x, p0.y);
        for (let i = 1; i < f.pts.length; i++) {
          const pi = projectPoint(f.pts[i], yawRef.current, pitchRef.current, zoomRef.current, width, height);
          ctx.lineTo(pi.x, pi.y);
        }
        ctx.closePath();
        ctx.fillStyle = f.fill;
        ctx.fill();
        ctx.strokeStyle = f.stroke;
        ctx.lineWidth = 1;
        ctx.stroke();
      }
    };

    const render = () => {
      const nowMs = performance.now();
      const time = (nowMs - start) / 1000;
      if (!visibleRef.current) {
        animId = window.requestAnimationFrame(render);
        return;
      }

      const s = stateRef.current;
      const { kind: k, paramA: a, paramB: b, autoRotate: auto, buildStep: bStep, buildCount } = s;
      const spd = SPEED_CONFIG[s.speed];
      const elapsedStep = Math.max(0, nowMs - stepStartRef.current);

      let rawStepProgress: number;
      if (s.manualScrub !== null) {
        rawStepProgress = clamp(s.manualScrub, 0, 1);
      } else {
        rawStepProgress = Math.min(1, elapsedStep / spd.drawMs);
        if (s.autoBuild && !s.guided && buildCount > 1 && elapsedStep >= spd.drawMs + spd.holdMs) {
          const advKey = `${k}-${bStep}`;
          if (lastAutoAdvanceKeyRef.current !== advKey) {
            lastAutoAdvanceKeyRef.current = advKey;
            stepStartRef.current = nowMs;
            setBuildStep((prev) => (prev + 1) % buildCount);
          }
        }
      }

      const pctNow = Math.round(rawStepProgress * 100);
      if (
        s.manualScrub === null &&
        pctNow !== lastPctReportRef.current.pct &&
        nowMs - lastPctReportRef.current.t > 120
      ) {
        lastPctReportRef.current = { t: nowMs, pct: pctNow };
        setProgressPct(pctNow);
      }

      const stepProgress = easeOutCubic(rawStepProgress);
      const reduced =
        typeof document !== 'undefined' &&
        document.documentElement.classList.contains('reduce-motion');

      // Smooth camera transition for preset buttons
      if (targetCamRef.current && !draggingRef.current && !handleDragRef.current) {
        yawRef.current = lerp(yawRef.current, targetCamRef.current.yaw, 0.12);
        pitchRef.current = lerp(pitchRef.current, targetCamRef.current.pitch, 0.12);
        if (
          Math.abs(yawRef.current - targetCamRef.current.yaw) < 0.004 &&
          Math.abs(pitchRef.current - targetCamRef.current.pitch) < 0.004
        ) {
          yawRef.current = targetCamRef.current.yaw;
          pitchRef.current = targetCamRef.current.pitch;
          targetCamRef.current = null;
        }
      } else if (auto && !draggingRef.current && !handleDragRef.current && !reduced) {
        if (k === 'righttriangle3d') {
          yawRef.current = 0.5 + Math.sin(time * 0.22) * 0.14;
          pitchRef.current = 0.24 + Math.sin(time * 0.18) * 0.04;
        } else {
          yawRef.current += 0.0014;
        }
      }

      if (k === 'righttriangle3d' && !manualZoomRef.current && !pinchRef.current) {
        zoomRef.current = fitZoomRef.current;
      }

      ctx.clearRect(0, 0, width, height);
      const bg = ctx.createRadialGradient(
        width * 0.5,
        height * 0.45,
        10,
        width * 0.5,
        height * 0.5,
        Math.max(width, height) * 0.75
      );
      bg.addColorStop(0, 'rgba(13, 36, 68, 0.78)');
      bg.addColorStop(0.55, 'rgba(5, 11, 22, 0.94)');
      bg.addColorStop(1, '#02050c');
      ctx.fillStyle = bg;
      ctx.fillRect(0, 0, width, height);

      // Base optical grid on y = -3.4
      const gy = -3.4;
      for (let i = -4; i <= 4; i++) {
        const alpha = i === 0 ? 0.28 : 0.09;
        drawSeg({ x: -4.5, y: gy, z: i }, { x: 4.5, y: gy, z: i }, `rgba(34,211,238,${alpha})`, 1);
        drawSeg({ x: i, y: gy, z: -4.5 }, { x: i, y: gy, z: 4.5 }, `rgba(34,211,238,${alpha})`, 1);
      }

      // 3D Axes
      drawSeg({ x: -4.2, y: 0, z: 0 }, { x: 4.4, y: 0, z: 0 }, 'rgba(34, 211, 238, 0.45)', 1.2);
      drawSeg({ x: 0, y: -3.4, z: 0 }, { x: 0, y: 3.8, z: 0 }, 'rgba(253, 224, 71, 0.45)', 1.2);
      drawSeg({ x: 0, y: 0, z: -4.2 }, { x: 0, y: 0, z: 4.4 }, 'rgba(167, 139, 250, 0.45)', 1.2);
      drawText3D({ x: 4.5, y: 0, z: 0 }, 'X', 'rgba(34,211,238,0.85)');
      drawText3D({ x: 0, y: 3.9, z: 0 }, 'Y', 'rgba(253,224,71,0.85)');
      drawText3D({ x: 0, y: 0, z: 4.5 }, 'Z', 'rgba(167,139,250,0.85)');

      const activeStepMeta = SCENE_BUILD_STEPS[k]?.[bStep];
      const activeLaserColor = activeStepMeta?.laserColor ?? '#22d3ee';
      let laserTarget: Vec3 | null = null;

      if (k === 'righttriangle3d') {
        const deg = clamp(a, 2, 89);
        const rad = (deg * Math.PI) / 180;
        const kScale = clamp(b, 0.4, 1.6);
        const UNIT = RT_RADIUS;
        const H = UNIT * kScale;
        const CA = H * Math.cos(rad);
        const CO = H * Math.sin(rad);
        const O: Vec3 = { x: RT_OX, y: RT_OY, z: 0 };
        const A: Vec3 = { x: RT_OX + CA, y: RT_OY, z: 0 };
        const B: Vec3 = { x: RT_OX + CA, y: RT_OY + CO, z: 0 };
        const prismDepth = 0.24;
        const atAngle = (radius: number, angle: number, z = 0): Vec3 => ({
          x: O.x + Math.cos(angle) * radius,
          y: O.y + Math.sin(angle) * radius,
          z
        });

        const circleGrow = bStep >= 2 ? (bStep === 2 ? stepProgress : 1) : 1;
        const circleColor = bStep >= 2 ? 'rgba(167, 139, 250, 0.55)' : 'rgba(167, 139, 250, 0.2)';
        const circleSegs = 108;
        const visibleSegs = Math.max(2, Math.round(circleSegs * circleGrow));
        for (let i = 0; i < visibleSegs; i += 1) {
          const t1 = (i / circleSegs) * Math.PI * 2;
          const t2 = ((i + 1) / circleSegs) * Math.PI * 2;
          drawSeg(atAngle(UNIT, t1), atAngle(UNIT, t2), circleColor, bStep >= 2 ? 1.8 : 1.1);
        }

        const guide = 'rgba(148, 163, 184, 0.45)';
        drawSeg({ x: O.x - UNIT, y: O.y, z: 0 }, { x: O.x + UNIT, y: O.y, z: 0 }, guide, 1.1, 0, [5, 6]);
        drawSeg({ x: O.x, y: O.y - UNIT, z: 0 }, { x: O.x, y: O.y + UNIT, z: 0 }, guide, 1.1, 0, [5, 6]);

        for (let d = 0; d < 360; d += 30) {
          const t = (d * Math.PI) / 180;
          const major = d % 90 === 0;
          drawSeg(
            atAngle(UNIT - (major ? 0.34 : 0.18), t),
            atAngle(UNIT, t),
            major ? 'rgba(226, 232, 240, 0.6)' : 'rgba(148, 163, 184, 0.36)',
            major ? 1.5 : 1.0
          );
        }

        drawTag3D(atAngle(UNIT * 0.9, -0.22), '0°', 'rgba(226, 232, 240, 0.85)', 0, 0, 10.5);
        drawTag3D(atAngle(UNIT * 0.5, 1.75), '90° = π/2', 'rgba(226, 232, 240, 0.85)', 0, 0, 10.5);
        drawTag3D(atAngle(UNIT * 0.78, Math.PI), '180° = π', 'rgba(226, 232, 240, 0.85)', 0, 0, 10.5);
        drawTag3D(atAngle(UNIT * 0.78, (3 * Math.PI) / 2), '270°', 'rgba(226, 232, 240, 0.85)', 0, 0, 10.5);

        const front: Vec3[] = [
          { ...O, z: prismDepth },
          { ...A, z: prismDepth },
          { ...B, z: prismDepth }
        ];
        const back: Vec3[] = [
          { ...O, z: -prismDepth },
          { ...A, z: -prismDepth },
          { ...B, z: -prismDepth }
        ];
        const faces: Face3D[] = [
          { pts: back, fill: 'rgba(167, 139, 250, 0.07)', stroke: 'rgba(167, 139, 250, 0.25)', depth: 0 },
          { pts: front, fill: 'rgba(34, 211, 238, 0.13)', stroke: 'rgba(34, 211, 238, 0.5)', depth: 0 }
        ];
        for (let i = 0; i < 3; i += 1) {
          const j = (i + 1) % 3;
          faces.push({
            pts: [front[i], front[j], back[j], back[i]],
            fill: 'rgba(34, 211, 238, 0.06)',
            stroke: 'rgba(34, 211, 238, 0.2)',
            depth: 0
          });
        }
        for (const face of faces) {
          face.depth =
            face.pts.reduce(
              (sum, p) =>
                sum + projectPoint(p, yawRef.current, pitchRef.current, zoomRef.current, width, height).depth,
              0
            ) / face.pts.length;
        }
        renderFaces(faces);

        // Paso 1: hipotenusa H
        const growH = bStep === 0 ? stepProgress : 1;
        const hTip = lerpVec3(O, B, growH);
        drawSeg(O, hTip, '#fde047', 4.8, 18);
        if (bStep === 0) laserTarget = hTip;
        if (growH > 0.55) {
          drawTag3D(
            { x: O.x + CA * 0.5 - Math.sin(rad) * 0.66, y: O.y + CO * 0.5 + Math.cos(rad) * 0.66, z: 0 },
            'H',
            '#fde047',
            0,
            -6,
            13.5
          );
        }

        const arcR = Math.min(1.05, UNIT * 0.3);
        const arcSweep = (bStep === 0 ? stepProgress : 1) * rad;
        for (let i = 0; i < 32; i += 1) {
          const t1 = (i / 32) * arcSweep;
          const t2 = ((i + 1) / 32) * arcSweep;
          drawSeg(atAngle(arcR, t1), atAngle(arcR, t2), '#a78bfa', 2.8, 8);
        }

        // Paso 2: catetos CA y CO
        if (bStep >= 1) {
          const growCat = bStep === 1 ? stepProgress : 1;
          const caTip = lerpVec3(O, A, growCat);
          const coTip = lerpVec3(A, B, growCat);
          drawSeg(O, caTip, '#22d3ee', 4.2, 14);
          drawSeg(A, coTip, '#fb7185', 4.2, 14);
          if (bStep === 1) laserTarget = coTip;
          if (growCat > 0.55) {
            drawTag3D({ x: O.x + CA * 0.5, y: O.y - 0.46, z: 0 }, 'CA', '#22d3ee', 0, 0, 13.5);
            drawTag3D({ x: O.x + CA + 0.46, y: O.y + CO * 0.5, z: 0 }, 'CO', '#fb7185', 0, 0, 13.5);
          }
          const ra = 0.26;
          drawSeg({ x: A.x - ra, y: A.y, z: 0 }, { x: A.x - ra, y: A.y + ra, z: 0 }, 'rgba(226,232,240,0.95)', 1.7);
          drawSeg({ x: A.x - ra, y: A.y + ra, z: 0 }, { x: A.x, y: A.y + ra, z: 0 }, 'rgba(226,232,240,0.95)', 1.7);
        }

        // Paso 3: círculo unitario y 1 radián
        if (bStep >= 2) {
          const sweep = (bStep === 2 ? stepProgress : 1) * Math.PI * 2;
          if (bStep === 2) laserTarget = atAngle(UNIT, sweep);
          const hiSegs = 36;
          const hiSweep = rad * (bStep === 2 ? stepProgress : 1);
          for (let i = 0; i < hiSegs; i += 1) {
            drawSeg(
              atAngle(UNIT, (i / hiSegs) * hiSweep),
              atAngle(UNIT, ((i + 1) / hiSegs) * hiSweep),
              'rgba(253, 224, 71, 0.95)',
              3.2,
              12
            );
          }
          drawSeg({ x: O.x, y: B.y, z: 0 }, B, 'rgba(34, 211, 238, 0.55)', 1.4, 0, [4, 4]);
          drawSeg({ x: B.x, y: O.y, z: 0 }, B, 'rgba(251, 113, 133, 0.55)', 1.4, 0, [4, 4]);
          const P1 = atAngle(UNIT, 1);
          drawSeg(O, P1, 'rgba(196, 181, 253, 0.8)', 1.6, 6, [4, 5]);
          drawDot(P1, 3.6, '#c4b5fd', 10);
          drawTag3D(atAngle(UNIT * 0.78, 1.08), '1 rad ≈ 57,3°', '#c4b5fd', 16, -16, 10.5);
        }

        // Paso 4: tangente real
        if (bStep >= 3) {
          const tanVal = Math.tan(rad);
          const T0: Vec3 = { x: O.x + UNIT, y: O.y, z: 0 };
          const maxTop = O.y + UNIT * 1.05;
          const rawTop = O.y + UNIT * tanVal;
          const clipped = rawTop > maxTop;
          const topY = Math.min(rawTop, maxTop);
          const tip = lerpVec3(T0, { x: T0.x, y: topY, z: 0 }, stepProgress);
          drawSeg(T0, tip, '#fb923c', 3.6, 16);
          laserTarget = tip;
          if (stepProgress > 0.5) {
            const text = clipped ? `tan α = ${tanVal.toFixed(2).replace('.', ',')} ↑` : 'tan α';
            drawTag3D({ x: T0.x, y: (T0.y + topY) / 2, z: 0 }, text, '#fb923c', -34, 0, 11.5);
          }
        }

        if (Math.abs(kScale - 1) > 0.02) {
          const A1: Vec3 = { x: O.x + UNIT * Math.cos(rad), y: O.y, z: 0 };
          const B1: Vec3 = { x: O.x + UNIT * Math.cos(rad), y: O.y + UNIT * Math.sin(rad), z: 0 };
          const ghost = 'rgba(226, 232, 240, 0.36)';
          drawSeg(O, A1, ghost, 1.3, 0, [4, 4]);
          drawSeg(A1, B1, ghost, 1.3, 0, [4, 4]);
          drawSeg(O, B1, ghost, 1.5, 0, [6, 5]);
        }

        drawTag3D(atAngle(arcR + 0.5, rad / 2), `α = ${deg.toFixed(1)}°`, '#a78bfa', 0, -4, 12.5);
        const handleScreen = projectPoint(B, yawRef.current, pitchRef.current, zoomRef.current, width, height);
        ctx.save();
        ctx.beginPath();
        ctx.arc(handleScreen.x, handleScreen.y, 14 + Math.sin(time * 3) * 1.5, 0, Math.PI * 2);
        ctx.strokeStyle = handleDragRef.current ? '#ffffff' : 'rgba(253, 224, 71, 0.8)';
        ctx.lineWidth = 2;
        ctx.stroke();
        ctx.restore();
        drawDot(B, 7, '#fde047', 24);
        drawDot(B, 2.8, '#ffffff', 0);
      } else if (k === 'cube3d') {
        const sideA = a;
        const sideB = 1.1;
        const gap = b;
        const offset = -(sideA + sideB + gap) / 2;
        const faces: Face3D[] = [];
        const dims = [sideA, sideB];
        let activeBlockCenter: Vec3 | null = null;

        for (let ix = 0; ix < 2; ix++) {
          for (let iy = 0; iy < 2; iy++) {
            for (let iz = 0; iz < 2; iz++) {
              const countB = ix + iy + iz;
              if (countB > bStep) continue;
              const isCurrent = countB === bStep;
              const rgb =
                countB === 0
                  ? '34, 211, 238'
                  : countB === 1
                    ? '52, 211, 153'
                    : countB === 2
                      ? '167, 139, 250'
                      : '253, 224, 71';
              const extraSlide = isCurrent ? (1 - stepProgress) * 1.65 : 0;
              const scaleF = isCurrent ? 0.35 + 0.65 * stepProgress : 1;
              const cx = offset + (ix === 0 ? sideA / 2 : sideA + gap + sideB / 2) + (ix === 1 ? extraSlide : -extraSlide * 0.2);
              const cy = offset + (iy === 0 ? sideA / 2 : sideA + gap + sideB / 2) + (iy === 1 ? extraSlide : -extraSlide * 0.2);
              const cz = offset + (iz === 0 ? sideA / 2 : sideA + gap + sideB / 2) + (iz === 1 ? extraSlide : -extraSlide * 0.2);
              pushBox(
                faces,
                cx,
                cy,
                cz,
                dims[ix] * scaleF,
                dims[iy] * scaleF,
                dims[iz] * scaleF,
                rgb,
                yawRef.current,
                pitchRef.current,
                zoomRef.current,
                width,
                height,
                isCurrent ? 1.25 : 0.85
              );
              if (isCurrent) activeBlockCenter = { x: cx, y: cy, z: cz };
            }
          }
        }
        renderFaces(faces);
        laserTarget = activeBlockCenter;
      } else if (k === 'helix3d') {
        const rad = (a * Math.PI) / 180;
        const turns = b;
        const R = 2.4;
        const z0 = -3.2;

        // Paso 1: círculo unitario trazado despacio
        const circleGrow = bStep === 0 ? stepProgress : 1;
        const cSegs = 60;
        const cVisible = Math.max(2, Math.round(cSegs * circleGrow));
        for (let i = 0; i < cVisible; i++) {
          const t1 = (i / cSegs) * Math.PI * 2;
          const t2 = ((i + 1) / cSegs) * Math.PI * 2;
          drawSeg(
            { x: Math.cos(t1) * R, y: Math.sin(t1) * R, z: z0 },
            { x: Math.cos(t2) * R, y: Math.sin(t2) * R, z: z0 },
            'rgba(167, 139, 250, 0.72)',
            bStep === 0 ? 2.4 : 1.5,
            bStep === 0 ? 10 : 0
          );
        }
        if (bStep === 0) {
          const ang = (cVisible / cSegs) * Math.PI * 2;
          laserTarget = { x: Math.cos(ang) * R, y: Math.sin(ang) * R, z: z0 };
        }

        // Paso 2: triángulo interno
        const px = Math.cos(rad) * R;
        const py = Math.sin(rad) * R;
        if (bStep >= 1) {
          const g = bStep === 1 ? stepProgress : 1;
          const pH = lerpVec3({ x: 0, y: 0, z: z0 }, { x: px, y: py, z: z0 }, g);
          const pCA = lerpVec3({ x: 0, y: 0, z: z0 }, { x: px, y: 0, z: z0 }, g);
          const pCO = lerpVec3({ x: px, y: 0, z: z0 }, { x: px, y: py, z: z0 }, g);
          drawSeg({ x: 0, y: 0, z: z0 }, pH, '#fde047', 2.8, 12);
          drawSeg({ x: 0, y: 0, z: z0 }, pCA, '#22d3ee', 2.4);
          drawSeg({ x: px, y: 0, z: z0 }, pCO, '#fb7185', 2.4);
          drawDot(pH, 4, '#fde047', 14);
          if (bStep === 1) laserTarget = pH;
        }

        // Paso 3: hélice 3D avanzando por Z
        if (bStep >= 2) {
          const steps = 110;
          const hVisible = bStep === 2 ? Math.max(2, Math.round(steps * stepProgress)) : steps;
          let lastTip: Vec3 = { x: Math.cos(rad) * R, y: Math.sin(rad) * R, z: z0 };
          for (let i = 0; i < hVisible; i++) {
            const t1 = (i / steps) * turns * Math.PI * 2 + rad;
            const t2 = ((i + 1) / steps) * turns * Math.PI * 2 + rad;
            const z1 = z0 + (i / steps) * 6.8;
            const z2 = z0 + ((i + 1) / steps) * 6.8;
            lastTip = { x: Math.cos(t2) * R, y: Math.sin(t2) * R, z: z2 };
            drawSeg(
              { x: Math.cos(t1) * R, y: Math.sin(t1) * R, z: z1 },
              lastTip,
              'rgba(253, 224, 71, 0.92)',
              2.3,
              9
            );
          }
          if (bStep === 2) laserTarget = lastTip;

          // Paso 4: ondas proyectadas en los costados YZ (sen) y XZ (cos)
          if (bStep >= 3) {
            const wVisible = Math.max(2, Math.round(steps * stepProgress));
            let sideTip: Vec3 = { x: -3.6, y: 0, z: z0 };
            for (let i = 0; i < wVisible; i++) {
              const t1 = (i / steps) * turns * Math.PI * 2 + rad;
              const t2 = ((i + 1) / steps) * turns * Math.PI * 2 + rad;
              const z1 = z0 + (i / steps) * 6.8;
              const z2 = z0 + ((i + 1) / steps) * 6.8;
              sideTip = { x: -3.6, y: Math.sin(t2) * R, z: z2 };
              drawSeg({ x: -3.6, y: Math.sin(t1) * R, z: z1 }, sideTip, 'rgba(251, 113, 133, 0.9)', 2.1, 8);
              drawSeg(
                { x: Math.cos(t1) * R, y: -3.2, z: z1 },
                { x: Math.cos(t2) * R, y: -3.2, z: z2 },
                'rgba(34, 211, 238, 0.85)',
                1.8,
                6
              );
            }
            const tNow = (wVisible / steps) * turns * Math.PI * 2 + rad;
            const zNow = z0 + (wVisible / steps) * 6.8;
            drawSeg({ x: Math.cos(tNow) * R, y: Math.sin(tNow) * R, z: zNow }, sideTip, 'rgba(251,113,133,0.45)', 1.2, 0, [3, 4]);
            drawTag3D({ x: -3.6, y: R + 0.45, z: 0 }, 'sen θ (de costado)', '#fb7185', 0, 0, 10.5);
            laserTarget = sideTip;
          }
        }
      } else if (k === 'powers3d') {
        const sVal = a;
        const exp = Math.max(Math.round(b), bStep + 1);
        const faces: Face3D[] = [];
        const h1 = bStep === 0 ? Math.max(0.08, sVal * stepProgress) : sVal;
        pushBox(faces, -3.0, -2.5 + h1 / 2, 0, 0.38, h1, 0.38, '34, 211, 238', yawRef.current, pitchRef.current, zoomRef.current, width, height, bStep === 0 ? 1.3 : 0.9);
        if (bStep === 0) laserTarget = { x: -3.0, y: -2.5 + h1, z: 0 };

        if (bStep >= 1 && exp >= 2) {
          const w2 = bStep === 1 ? Math.max(0.08, sVal * stepProgress) : sVal;
          pushBox(faces, -0.3, -2.5 + sVal / 2, 0, w2, sVal, 0.3, '167, 139, 250', yawRef.current, pitchRef.current, zoomRef.current, width, height, bStep === 1 ? 1.3 : 0.9);
          if (bStep === 1) laserTarget = { x: -0.3 + w2 / 2, y: -2.5 + sVal, z: 0 };
        }

        if (bStep >= 2 && exp >= 3) {
          const d3 = bStep === 2 ? Math.max(0.08, sVal * stepProgress) : sVal;
          pushBox(faces, 2.7, -2.5 + sVal / 2, 0, sVal, sVal, d3, '253, 224, 71', yawRef.current, pitchRef.current, zoomRef.current, width, height, 1.25);
          laserTarget = { x: 2.7 + sVal / 2, y: -2.5 + sVal, z: d3 / 2 };
        }

        renderFaces(faces);
        drawText3D({ x: -3.2, y: -2.85, z: 0.4 }, 'a¹ (1D)', '#22d3ee');
        if (bStep >= 1 && exp >= 2) drawText3D({ x: -0.5, y: -2.85, z: 0.4 }, 'a² (2D)', '#a78bfa');
        if (bStep >= 2 && exp >= 3) drawText3D({ x: 2.5, y: -2.85, z: 1.5 }, 'a³ (3D)', '#fde047');
      } else if (k === 'sets3d') {
        drawTag3D({ x: 0, y: 3.35, z: 0 }, '↑ Eje Y: más alcance (resuelve más problemas)', '#fde047', 0, -10, 11);
        const rings = [
          { r: 1.05, y: -1.45, color: '#34d399', label: 'ℕ · Contar (1, 2, 3...)', side: -1 },
          { r: 1.85, y: -0.35, color: '#22d3ee', label: 'ℤ · Negativos (3 − 5 = −2)', side: 1 },
          { r: 2.65, y: 0.75, color: '#a78bfa', label: 'ℚ · Fracciones (3x = 2)', side: -1 },
          { r: 3.45, y: 1.85, color: '#fde047', label: 'ℝ · Irracionales (√2, π)', side: 1 }
        ];
        const visibleCount = Math.min(rings.length, bStep + 1);
        for (let idx = 0; idx < visibleCount; idx++) {
          const ring = rings[idx];
          const isCurrent = idx === visibleCount - 1;
          const grow = isCurrent ? stepProgress : 1;
          const segs = 56;
          const drawSegs = Math.max(2, Math.round(segs * grow));
          let tip: Vec3 = { x: ring.r, y: ring.y, z: 0 };
          for (let i = 0; i < drawSegs; i++) {
            const t1 = (i / segs) * Math.PI * 2 + time * 0.08;
            const t2 = ((i + 1) / segs) * Math.PI * 2 + time * 0.08;
            tip = { x: Math.cos(t2) * ring.r, y: ring.y, z: Math.sin(t2) * ring.r };
            drawSeg(
              { x: Math.cos(t1) * ring.r, y: ring.y, z: Math.sin(t1) * ring.r },
              tip,
              ring.color,
              isCurrent ? 3.8 : 2.0,
              isCurrent ? 16 : 4
            );
          }
          if (isCurrent && bStep < 3) laserTarget = tip;
          if (grow > 0.35) {
            const edge = { x: ring.side * ring.r, y: ring.y, z: 0 };
            const anchor = { x: ring.side * (ring.r + 1.05), y: ring.y, z: 0 };
            drawSeg(edge, anchor, ring.color, 1.1, 0, [3, 4]);
            drawDot(edge, 3, ring.color, 8);
            drawTag3D(anchor, ring.label, ring.color, ring.side * 8, 0, 10.5);
          }
        }
        if (bStep >= 3) {
          const leftX = a - b;
          const rightX = a + b;
          drawSeg({ x: -4, y: Math.abs(-4 - a) * 0.7 + 0.3, z: 0 }, { x: a, y: 0.3, z: 0 }, '#fb7185', 2.2, 10);
          drawSeg({ x: a, y: 0.3, z: 0 }, { x: 4, y: Math.abs(4 - a) * 0.7 + 0.3, z: 0 }, '#fb7185', 2.2, 10);
          const barTip = lerpVec3({ x: leftX, y: b * 0.7 + 0.3, z: 0 }, { x: rightX, y: b * 0.7 + 0.3, z: 0 }, stepProgress);
          drawSeg({ x: leftX, y: b * 0.7 + 0.3, z: 0 }, barTip, '#34d399', 3, 14);
          drawDot({ x: leftX, y: b * 0.7 + 0.3, z: 0 }, 3.8, '#34d399');
          drawDot(barTip, 3.8, '#34d399');
          laserTarget = barTip;
        }
      } else if (k === 'parabola3d') {
        drawSeg({ x: -4.2, y: 0, z: 0 }, { x: 4.2, y: 0, z: 0 }, 'rgba(226,232,240,0.55)', 1.5);
        drawText3D({ x: 3.9, y: 0.16, z: 0 }, 'eje x (y = 0)', '#e2e8f0');
        const coefficients =
          s.lessonWorldId === 'ecuaciones' && s.lessonId === 'ecuaciones-cuadraticas'
            ? { a: 1, b: -5, c: 6 }
            : { a: Math.abs(a) < 0.08 ? 0.1 : a, b: 0, c: b };
        const { a: coefA, b: coefB, c: coefC } = coefficients;
        const segX = 56;
        const drawCount = bStep === 0 ? Math.max(2, Math.round(segX * stepProgress)) : segX;
        let curveTip: Vec3 = { x: -3.8, y: coefC, z: 0 };

        for (let iz = -2; iz <= 2; iz++) {
          const z = iz * 0.8;
          for (let i = 0; i < drawCount; i++) {
            const x1 = -3.8 + (i / segX) * 7.6;
            const x2 = -3.8 + ((i + 1) / segX) * 7.6;
            const y1 = Math.max(-3.2, Math.min(3.5, coefA * x1 * x1 + coefB * x1 + coefC));
            const y2 = Math.max(-3.2, Math.min(3.5, coefA * x2 * x2 + coefB * x2 + coefC));
            const col = iz === 0 ? '#fde047' : 'rgba(34, 211, 238, 0.36)';
            drawSeg({ x: x1, y: y1, z }, { x: x2, y: y2, z }, col, iz === 0 ? 2.8 : 1.1, iz === 0 ? 10 : 0);
            if (iz === 0) curveTip = { x: x2, y: y2, z: 0 };
          }
        }
        if (bStep === 0) laserTarget = curveTip;

        // Paso 2: eje de simetría y vértice
        const xv = -coefB / (2 * coefA);
        const yv = Math.max(-3.2, Math.min(3.5, coefA * xv * xv + coefB * xv + coefC));
        if (bStep >= 1 && Math.abs(xv) <= 4) {
          const axisTop = lerpVec3({ x: xv, y: 3.4, z: 0 }, { x: xv, y: yv, z: 0 }, bStep === 1 ? stepProgress : 1);
          drawSeg({ x: xv, y: 3.4, z: 0 }, axisTop, '#22d3ee', 2, 10, [4, 4]);
          drawDot({ x: xv, y: yv, z: 0 }, 5, '#22d3ee', 16);
          drawTag3D({ x: xv, y: yv - 0.55, z: 0 }, 'Vértice', '#22d3ee', 0, 0, 10.5);
          if (bStep === 1) laserTarget = axisTop;
        }

        // Paso 3: raíces reales sobre y = 0
        if (bStep >= 2) {
          const discriminant = coefB * coefB - 4 * coefA * coefC;
          if (discriminant > 0) {
            const root = Math.sqrt(discriminant);
            const x1 = (-coefB - root) / (2 * coefA);
            const x2 = (-coefB + root) / (2 * coefA);
            if (Math.abs(x1) <= 3.8) {
              drawDot({ x: x1, y: 0, z: 0 }, 5.4, '#34d399', 18);
              drawTag3D({ x: x1, y: 0.48, z: 0 }, `x₁=${x1.toFixed(1)}`, '#34d399', 0, 0, 10.5);
              laserTarget = { x: x1, y: 0, z: 0 };
            }
            if (Math.abs(x2) <= 3.8) {
              drawDot({ x: x2, y: 0, z: 0 }, 5.4, '#34d399', 18);
              drawTag3D({ x: x2, y: 0.48, z: 0 }, `x₂=${x2.toFixed(1)}`, '#34d399', 0, 0, 10.5);
              laserTarget = lerpVec3({ x: x1, y: 0, z: 0 }, { x: x2, y: 0, z: 0 }, stepProgress);
            }
          } else if (Math.abs(discriminant) <= 0.01) {
            const root = -coefB / (2 * coefA);
            drawDot({ x: root, y: 0, z: 0 }, 5.4, '#fde047', 18);
            laserTarget = { x: root, y: 0, z: 0 };
          }
        }
      } else if (k === 'rational3d') {
        const root = a;
        const wall = b;
        const segs = 64;
        const drawCount = bStep === 0 ? Math.max(2, Math.round(segs * stepProgress)) : segs;
        let curveTip: Vec3 = { x: -4, y: 0, z: 0 };
        for (let iz = -1; iz <= 1; iz++) {
          const z = iz * 1.1;
          for (let i = 0; i < drawCount; i++) {
            const x1 = -4 + (i / segs) * 8;
            const x2 = -4 + ((i + 1) / segs) * 8;
            if (Math.abs(x1 - wall) < 0.22 || Math.abs(x2 - wall) < 0.22) continue;
            const y1 = Math.max(-3.2, Math.min(3.2, (x1 - root) / (x1 - wall)));
            const y2 = Math.max(-3.2, Math.min(3.2, (x2 - root) / (x2 - wall)));
            drawSeg(
              { x: x1, y: y1, z },
              { x: x2, y: y2, z },
              y1 >= 0 ? 'rgba(52, 211, 153, 0.9)' : 'rgba(251, 146, 60, 0.9)',
              iz === 0 ? 2.5 : 1.2
            );
            if (iz === 0) curveTip = { x: x2, y: y2, z: 0 };
          }
        }
        if (bStep === 0) laserTarget = curveTip;

        if (bStep >= 1) {
          const topY = bStep === 1 ? -3.2 + 6.4 * stepProgress : 3.2;
          const faces: Face3D[] = [
            {
              pts: [
                { x: wall, y: -3.2, z: -2.2 },
                { x: wall, y: topY, z: -2.2 },
                { x: wall, y: topY, z: 2.2 },
                { x: wall, y: -3.2, z: 2.2 }
              ],
              fill: 'rgba(251, 113, 133, 0.2)',
              stroke: 'rgba(251, 113, 133, 0.85)',
              depth: 0
            }
          ];
          renderFaces(faces);
          drawTag3D({ x: wall, y: Math.min(3.25, topY + 0.2), z: 0 }, `muro x≠${wall.toFixed(1)}`, '#fb7185', 0, 0, 10.5);
          if (bStep === 1) laserTarget = { x: wall, y: topY, z: 0 };
        }

        if (bStep >= 2) {
          drawDot({ x: root, y: 0, z: 0 }, 5.5, '#34d399', 18);
          drawTag3D({ x: root, y: 0.48, z: 0 }, `cero x=${root.toFixed(1)}`, '#34d399', 0, 0, 10.5);
          laserTarget = { x: root, y: 0, z: 0 };
        }
      } else if (k === 'planes3d') {
        const zEnd1 = bStep === 0 ? -2.0 + 4.0 * stepProgress : 2.0;
        const faces: Face3D[] = [
          {
            pts: [
              { x: -3.5, y: -3.5 + 0.5, z: -2.0 },
              { x: 3.5, y: 3.5 + 0.5, z: -2.0 },
              { x: 3.5, y: 3.5 + 0.5, z: zEnd1 },
              { x: -3.5, y: -3.5 + 0.5, z: zEnd1 }
            ],
            fill: 'rgba(34, 211, 238, 0.2)',
            stroke: 'rgba(34, 211, 238, 0.85)',
            depth: 0
          }
        ];
        if (bStep === 0) laserTarget = { x: 0, y: 0.5, z: zEnd1 };

        if (bStep >= 1) {
          const zEnd2 = bStep === 1 ? -2.0 + 4.0 * stepProgress : 2.0;
          faces.push({
            pts: [
              { x: -3.5, y: a * -3.5 + b, z: -2.0 },
              { x: 3.5, y: a * 3.5 + b, z: -2.0 },
              { x: 3.5, y: a * 3.5 + b, z: zEnd2 },
              { x: -3.5, y: a * -3.5 + b, z: zEnd2 }
            ],
            fill: 'rgba(167, 139, 250, 0.2)',
            stroke: 'rgba(167, 139, 250, 0.85)',
            depth: 0
          });
          if (bStep === 1) laserTarget = { x: 0, y: b, z: zEnd2 };
        }
        for (const f of faces) {
          f.depth =
            f.pts.reduce(
              (sum, p) => sum + projectPoint(p, yawRef.current, pitchRef.current, zoomRef.current, width, height).depth,
              0
            ) / 4;
        }
        renderFaces(faces);

        if (bStep >= 2) {
          if (Math.abs(a - 1) > 0.05) {
            const xi = (b - 0.5) / (1 - a);
            const yi = xi + 0.5;
            if (Math.abs(xi) <= 3.8 && Math.abs(yi) <= 3.8) {
              const tipZ = -2.0 + 4.0 * stepProgress;
              drawSeg({ x: xi, y: yi, z: -2.0 }, { x: xi, y: yi, z: tipZ }, '#fde047', 3.4, 18);
              drawDot({ x: xi, y: yi, z: 0 }, 4.6, '#fde047', 18);
              drawTag3D({ x: xi, y: yi + 0.55, z: 0 }, `(${xi.toFixed(1)}; ${yi.toFixed(1)})`, '#fde047', 0, 0, 10.5);
              laserTarget = { x: xi, y: yi, z: tipZ };
            }
          } else {
            drawTag3D({ x: 0, y: 2.3, z: 0 }, 'Paralelos: sin intersección', '#fb7185', 0, 0, 11);
          }
        }
      } else {
        // wave3d
        const segs = 18;
        const range = 3.8;
        const grid: Vec3[][] = [];
        for (let i = 0; i <= segs; i++) {
          const row: Vec3[] = [];
          const x = -range + (i / segs) * range * 2;
          for (let j = 0; j <= segs; j++) {
            const z = -range + (j / segs) * range * 2;
            const r = Math.sqrt(x * x + z * z);
            const y = a * 1.8 * Math.sin(b * r * 1.6 - (reduced ? 0 : time * 1.0)) * Math.exp(-r / 5.5);
            row.push({ x, y, z });
          }
          grid.push(row);
        }
        const iMax = bStep === 0 ? Math.max(2, Math.round(segs * stepProgress)) : segs;
        for (let i = 0; i <= iMax; i++) {
          for (let j = 0; j <= segs; j++) {
            const p = grid[i][j];
            const t = Math.max(0, Math.min(1, (p.y + 2) / 4));
            const col = `hsla(${188 + t * 90}, 92%, ${52 + t * 14}%, ${0.24 + t * 0.48})`;
            if (i < iMax) drawSeg(p, grid[i + 1][j], col, 1);
            if (j < segs) drawSeg(p, grid[i][j + 1], col, 1);
          }
        }
        if (bStep === 0) {
          laserTarget = grid[Math.min(segs, iMax)][Math.round(segs / 2)];
        } else {
          const ang = time * 0.55;
          const rx = Math.cos(ang) * 2.4;
          const rz = Math.sin(ang) * 2.4;
          const rr = Math.sqrt(rx * rx + rz * rz);
          laserTarget = {
            x: rx,
            y: a * 1.8 * Math.sin(b * rr * 1.6 - (reduced ? 0 : time * 1.0)) * Math.exp(-rr / 5.5),
            z: rz
          };
        }
      }

      // Draw optical laser beam during active construction
      const beamActive =
        rawStepProgress < 0.99 ||
        k === 'wave3d' ||
        (s.manualScrub !== null && rawStepProgress < 1);
      drawLaserBeam(laserTarget, activeLaserColor, beamActive, time);

      animId = window.requestAnimationFrame(render);
    };

    animId = window.requestAnimationFrame(render);

    const handleScreenPos = () => {
      const s = stateRef.current;
      if (s.kind !== 'righttriangle3d') return null;
      const deg = clamp(s.paramA, 2, 89);
      const rad = (deg * Math.PI) / 180;
      const H = RT_RADIUS * Math.max(0.2, s.paramB);
      const B = { x: RT_OX + H * Math.cos(rad), y: RT_OY + H * Math.sin(rad), z: 0 };
      return projectPoint(B, yawRef.current, pitchRef.current, zoomRef.current, width, height);
    };

    const onDown = (e: PointerEvent) => {
      pointersRef.current.set(e.pointerId, { x: e.clientX, y: e.clientY });
      if (pointersRef.current.size >= 2) {
        const pts = Array.from(pointersRef.current.values());
        pinchRef.current = {
          dist: Math.hypot(pts[0].x - pts[1].x, pts[0].y - pts[1].y),
          zoom: zoomRef.current
        };
        draggingRef.current = false;
        handleDragRef.current = false;
        lastRef.current = null;
        return;
      }

      const rect = canvas.getBoundingClientRect();
      const handle = handleScreenPos();
      if (handle && Math.hypot(e.clientX - rect.left - handle.x, e.clientY - rect.top - handle.y) < 42) {
        handleDragRef.current = true;
        lastRef.current = null;
        setAutoBuild(false);
        try {
          canvas.setPointerCapture(e.pointerId);
        } catch {
          /* ignore */
        }
        return;
      }

      draggingRef.current = true;
      targetCamRef.current = null;
      lastRef.current = { x: e.clientX, y: e.clientY };
      setAutoRotate(false);
      try {
        canvas.setPointerCapture(e.pointerId);
      } catch {
        /* ignore */
      }
    };

    const onMove = (e: PointerEvent) => {
      if (!pointersRef.current.has(e.pointerId)) {
        const handle = handleScreenPos();
        if (handle) {
          const rect = canvas.getBoundingClientRect();
          const near = Math.hypot(e.clientX - rect.left - handle.x, e.clientY - rect.top - handle.y) < 42;
          canvas.style.cursor = near ? 'pointer' : 'grab';
        }
        return;
      }
      pointersRef.current.set(e.pointerId, { x: e.clientX, y: e.clientY });

      if (pointersRef.current.size >= 2) {
        const pts = Array.from(pointersRef.current.values());
        const dist = Math.hypot(pts[0].x - pts[1].x, pts[0].y - pts[1].y);
        if (pinchRef.current && pinchRef.current.dist > 0) {
          manualZoomRef.current = true;
          zoomRef.current = clamp(pinchRef.current.zoom * (dist / pinchRef.current.dist), 0.55, 3.6);
        }
        return;
      }

      const rect = canvas.getBoundingClientRect();
      if (handleDragRef.current) {
        const world = unprojectToPlaneZ0(
          e.clientX - rect.left,
          e.clientY - rect.top,
          yawRef.current,
          pitchRef.current,
          zoomRef.current,
          width,
          height
        );
        if (world) {
          const localX = world.x - RT_OX;
          const localY = world.y - RT_OY;
          if (Math.hypot(localX, localY) > 0.12) {
            const deg = clamp((Math.atan2(localY, localX) * 180) / Math.PI, 2, 89);
            setParamA(Math.round(deg * 2) / 2);
          }
        }
        return;
      }

      if (!draggingRef.current || !lastRef.current) return;
      const dx = e.clientX - lastRef.current.x;
      const dy = e.clientY - lastRef.current.y;
      yawRef.current += dx * 0.008;
      pitchRef.current = Math.max(-1.25, Math.min(1.25, pitchRef.current + dy * 0.007));
      lastRef.current = { x: e.clientX, y: e.clientY };
    };

    const onUp = (e: PointerEvent) => {
      pointersRef.current.delete(e.pointerId);
      if (pointersRef.current.size < 2) pinchRef.current = null;
      if (pointersRef.current.size === 0) {
        handleDragRef.current = false;
        draggingRef.current = false;
        lastRef.current = null;
      }
      try {
        if (canvas.hasPointerCapture(e.pointerId)) canvas.releasePointerCapture(e.pointerId);
      } catch {
        /* ignore */
      }
    };

    const onWheel = (e: WheelEvent) => {
      e.preventDefault();
      manualZoomRef.current = true;
      zoomRef.current = Math.max(0.55, Math.min(3.6, zoomRef.current - e.deltaY * 0.0012));
    };

    canvas.addEventListener('pointerdown', onDown);
    canvas.addEventListener('pointermove', onMove);
    canvas.addEventListener('pointerup', onUp);
    canvas.addEventListener('pointercancel', onUp);
    canvas.addEventListener('wheel', onWheel, { passive: false });

    return () => {
      window.cancelAnimationFrame(animId);
      obs.disconnect();
      visObs?.disconnect();
      pointersRef.current.clear();
      pinchRef.current = null;
      handleDragRef.current = false;
      canvas.style.cursor = '';
      canvas.removeEventListener('pointerdown', onDown);
      canvas.removeEventListener('pointermove', onMove);
      canvas.removeEventListener('pointerup', onUp);
      canvas.removeEventListener('pointercancel', onUp);
      canvas.removeEventListener('wheel', onWheel);
    };
  }, []);

  const liveFormula = useMemo(
    () => computeLiveSceneFormula(kind, paramA, paramB, buildStep),
    [kind, paramA, paramB, buildStep]
  );

  const displayedScrub = manualScrub !== null ? manualScrub : progressPct / 100;
  const activeStepObj = buildSteps[buildStep];

  const handleAskThisStep = () => {
    const prompt = activeStepObj
      ? `Explicame despacio y fácil el paso "${activeStepObj.title}" de ${meta.shortLabel}`
      : `Explicame qué dibuja el láser 3D en ${meta.shortLabel}`;
    if (onAskTutor) {
      onAskTutor(prompt, kind);
    } else {
      openMathTutor({
        tab: 'tutor',
        prompt,
        scene: kind,
        context: {
          lessonTitle: lesson.title,
          activeFormula: activeFormula ?? meta.masterFormula,
          buildStepTitle: activeStepObj?.title,
          buildStepFormula: activeStepObj?.formula
        }
      });
    }
  };

  const controlsAndReadout = (
    <div className="math3d-stage-controls">
      <div className="math3d-cam-bar" role="group" aria-label="Ángulo de cámara 3D">
        {CAMERA_PRESETS.map((cam) => (
          <button
            key={cam.id}
            type="button"
            className={`chip ${cameraPreset === cam.id ? 'active' : ''}`}
            onClick={() => applyCameraPreset(cam.id)}
            title={cam.title}
          >
            {cam.label}
          </button>
        ))}
        <button
          type="button"
          className={`chip ${autoRotate ? 'active' : ''}`}
          onClick={() => setAutoRotate((v) => !v)}
          title={autoRotate ? 'Pausar rotación automática' : 'Reanudar rotación automática'}
        >
          <Icon name="laser" size={12} /> {autoRotate ? 'Auto' : 'Fijo'}
        </button>
      </div>

      {!guided ? (
        <div className="math3d-scrub-bar">
          <div className="math3d-scrub-actions">
            <button type="button" className={`chip ${autoBuild ? 'active' : ''}`} onClick={togglePlayBuild}>
              {autoBuild ? '⏸ Pausar' : '▶ Crear despacio'}
            </button>
            <button type="button" className="chip" onClick={restartBuild} title="Reiniciar construcción láser desde paso 1">
              ↻
            </button>
            <div className="math3d-speed-group" role="group" aria-label="Velocidad de construcción láser">
              {(['0.5x', '1x', '1.8x'] as SpeedMode[]).map((mode) => (
                <button
                  key={mode}
                  type="button"
                  className={`chip ${speed === mode ? 'active' : ''}`}
                  onClick={() => setSpeed(mode)}
                  title={mode === '0.5x' ? 'Muy lento para mirar cada detalle' : mode === '1x' ? 'Velocidad lenta recomendada' : 'Construcción ágil'}
                >
                  {SPEED_CONFIG[mode].label}
                </button>
              ))}
            </div>
          </div>

          <label className="math3d-scrub-slider">
            <span>
              Trazo láser <strong>{Math.round(displayedScrub * 100)}%</strong>
            </span>
            <input
              type="range"
              min="0"
              max="1"
              step="0.01"
              value={displayedScrub}
              onChange={(e) => {
                setAutoBuild(false);
                setManualScrub(Number(e.target.value));
              }}
              aria-label="Avance manual de la construcción láser 3D"
            />
          </label>
        </div>
      ) : null}
    </div>
  );

  const stageCanvas = (
    <div className="math3d-canvas-wrap">
      <canvas
        ref={canvasRef}
        className="math3d-canvas"
        aria-label={`Visualización 3D láser interactiva: ${meta.title}`}
      />
      <div className="canvas-hud">
        <span>
          {kind === 'righttriangle3d' ? 'arrastrá el punto dorado · cambiar α' : 'arrastrar · rotar 3D'}
        </span>
        <span>rueda · zoom · {activeStepObj?.focusBadge ?? 'láser activo'}</span>
      </div>
    </div>
  );

  const slidersBlock = !guided ? (
    <div className="math3d-sliders">
      <label className="slider">
        <span className="slider-label">
          {meta.paramALabel}{' '}
          <strong style={{ color: '#22d3ee' }}>
            {kind === 'righttriangle3d' ? `${paramA.toFixed(1)}°` : paramA.toFixed(1)}
          </strong>
        </span>
        <input
          type="range"
          min={meta.minA}
          max={meta.maxA}
          step={meta.stepA}
          value={paramA}
          onPointerDown={() => setAutoBuild(false)}
          onChange={(e) => setParamA(Number(e.target.value))}
          style={{ accentColor: '#22d3ee' }}
        />
      </label>
      <label className="slider">
        <span className="slider-label">
          {meta.paramBLabel}{' '}
          <strong style={{ color: '#a78bfa' }}>
            {kind === 'righttriangle3d' ? `k = ${paramB.toFixed(2)}` : paramB.toFixed(1)}
          </strong>
        </span>
        <input
          type="range"
          min={meta.minB}
          max={meta.maxB}
          step={meta.stepB}
          value={paramB}
          onPointerDown={() => setAutoBuild(false)}
          onChange={(e) => setParamB(Number(e.target.value))}
          style={{ accentColor: '#a78bfa' }}
        />
      </label>
    </div>
  ) : null;

  return (
    <div
      className={`math3d-card ${compact ? 'compact' : ''} ${cinema ? 'cinema' : ''} ${
        kind === 'righttriangle3d' ? 'rt-mode' : ''
      }`}
    >
      <div className="math3d-head">
        <div>
          <span className="eyebrow">Constructor Láser 3D · Cámara lenta</span>
          <h4>{meta.title}</h4>
          <p>{caption || meta.subtitle}</p>
        </div>
      </div>

      {allowSwitch ? (
        <div className="preset-row math3d-switcher">
          {SCENE_ORDER.map((k) => (
            <button
              key={k}
              type="button"
              className={`chip ${kind === k ? 'active' : ''}`}
              onClick={() => setKind(k)}
            >
              {SCENE_META[k].shortLabel}
            </button>
          ))}
        </div>
      ) : null}

      {compact ? (
        <>
          {stageCanvas}
          {controlsAndReadout}
          {kind === 'righttriangle3d' ? (
            <RightTriangleReadout
              angle={paramA}
              scale={paramB}
              activeStep={buildStep}
              compact
              onPreset={(degrees) => {
                setParamA(degrees);
                setAutoBuild(false);
              }}
            />
          ) : null}
          {activeFormula ? (
            <div className="math3d-formula">
              <KaTeXInline math={activeFormula} />
            </div>
          ) : (
            <div className="math3d-formula">
              <KaTeXInline math={liveFormula.stepLatex} />
            </div>
          )}
          {slidersBlock}
        </>
      ) : (
        <div className="math3d-split">
          <div className="math3d-stage-pane">
            {stageCanvas}
            {controlsAndReadout}
            {meta.legend ? (
              <div className="math3d-legend">
                <Icon name="eye" size={14} />
                <span>{meta.legend}</span>
              </div>
            ) : null}
          </div>

          <aside className="math3d-side-formula" aria-label="Fórmula sincronizada de costado">
            <div className="math3d-side-head">
              <span className="eyebrow">
                Fórmula de costado · Paso {buildStep + 1} de {Math.max(1, buildSteps.length)}
              </span>
              <p className="math3d-plain-summary">{meta.plainSummary}</p>
            </div>

            <div className="math3d-master-formula">
              <small>Fórmula general</small>
              <div className="math3d-formula-line">
                <KaTeXInline math={activeFormula ?? liveFormula.masterLatex} />
              </div>
            </div>

            <div className="math3d-live-values">
              <small>Valores en vivo</small>
              <div className="math3d-formula-line">
                <KaTeXInline math={liveFormula.liveLatex} />
              </div>
            </div>

            {kind === 'righttriangle3d' ? (
              <RightTriangleReadout
                angle={paramA}
                scale={paramB}
                activeStep={buildStep}
                compact={false}
                onPreset={(degrees) => {
                  setParamA(degrees);
                  setAutoBuild(false);
                }}
              />
            ) : null}

            {buildSteps.length > 0 ? (
              <div className="math3d-step-list" role="list" aria-label="Pasos de construcción láser">
                {buildSteps.map((st, idx) => {
                  const isActive = idx === buildStep;
                  return (
                    <button
                      key={st.title}
                      type="button"
                      className={`math3d-step-card ${isActive ? 'active' : ''}`}
                      style={isActive ? { borderInlineStartColor: st.laserColor } : undefined}
                      onClick={() => selectStep(idx)}
                      aria-current={isActive ? 'step' : undefined}
                    >
                      <div className="math3d-step-card-head">
                        <strong>{st.title}</strong>
                        <span
                          className="math3d-step-badge"
                          style={{ color: st.laserColor, borderColor: `${st.laserColor}55` }}
                        >
                          {st.focusBadge}
                        </span>
                      </div>
                      <div className="math3d-step-formula">
                        <KaTeXInline math={st.formula} />
                      </div>
                      {isActive ? <p className="math3d-step-kid">{st.kidText}</p> : null}
                    </button>
                  );
                })}
              </div>
            ) : null}

            {slidersBlock}

            <button
              type="button"
              className="btn btn-primary btn-block math3d-ask-btn"
              onClick={handleAskThisStep}
            >
              <Icon name="brain" size={15} />
              Preguntar al Tutor sobre esta fórmula
            </button>
          </aside>
        </div>
      )}
    </div>
  );
}
