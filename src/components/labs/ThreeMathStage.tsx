import React, { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { CSS2DRenderer } from 'three/addons/renderers/CSS2DRenderer.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import type { Scene3DKind } from './scene3dConfig';
import { buildThreeTopic, type BuiltTopicResult } from './three/buildThreeTopic';
import { getActiveDocumentTheme, MATH_PALETTES, type AppTheme } from '../../lib/mathPalette';

interface ThreeMathStageProps {
  kind: Scene3DKind;
  paramA: number;
  paramB: number;
  activeStep: number;
  lessonId?: string;
  lessonWorldId?: string;
  autoPlay?: boolean;
  onToggleAutoPlay?: () => void;
  onSelectStep?: (step: number) => void;
}

type CamPreset = 'free' | 'front' | 'side' | 'top';

function detectSoftwareGl(): boolean {
  try {
    const probe = document.createElement('canvas');
    const gl = probe.getContext('webgl2') || probe.getContext('webgl');
    if (!gl) return true;
    const ext = gl.getExtension('WEBGL_debug_renderer_info');
    const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
    const gpu = String(gl.getParameter(param) ?? '');
    gl.getExtension('WEBGL_lose_context')?.loseContext();
    return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
  } catch {
    return true;
  }
}

export default function ThreeMathStage({
  kind,
  paramA,
  paramB,
  activeStep,
  lessonId,
  lessonWorldId,
  autoPlay,
  onToggleAutoPlay
}: ThreeMathStageProps) {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const labelMountRef = useRef<HTMLDivElement | null>(null);
  const [camPreset, setCamPreset] = useState<CamPreset>('free');
  const [localPlaying, setLocalPlaying] = useState(true);
  const isPlaying = autoPlay ?? localPlaying;
  const togglePlaying = onToggleAutoPlay ?? (() => setLocalPlaying((v) => !v));
  const [theme, setTheme] = useState<AppTheme>(() => getActiveDocumentTheme());
  const isPlayingRef = useRef(true);
  isPlayingRef.current = isPlaying;

  // Watch <html data-theme="..."> so switching Modo Claro / Modo Oscuro updates 3D immediately
  useEffect(() => {
    const sync = () => setTheme(getActiveDocumentTheme());
    sync();
    const obs = new MutationObserver(sync);
    obs.observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] });
    return () => obs.disconnect();
  }, []);

  const engineRef = useRef<{
    scene: THREE.Scene;
    camera: THREE.PerspectiveCamera;
    renderer: THREE.WebGLRenderer;
    labelRenderer: CSS2DRenderer;
    controls: OrbitControls;
    hemi: THREE.HemisphereLight;
    keyLight: THREE.DirectionalLight;
    rimLight: THREE.DirectionalLight;
    currentBuilt: BuiltTopicResult | null;
    targetPos: THREE.Vector3 | null;
    targetLook: THREE.Vector3 | null;
    defaultPos: THREE.Vector3;
    defaultLook: THREE.Vector3;
    requestRender: () => void;
    isSoftwareGl: boolean;
    simTime: number;
  } | null>(null);

  // Initialize Three.js WebGL + CSS2DRenderer ONCE per mount
  useEffect(() => {
    const mount = mountRef.current;
    const labelMount = labelMountRef.current;
    if (!mount || !labelMount) return;

    const isSoftwareGl = detectSoftwareGl();
    const initialTheme = getActiveDocumentTheme();
    const pal = MATH_PALETTES[initialTheme];
    const width = Math.max(320, mount.clientWidth);
    const height = Math.max(240, mount.clientHeight);

    const scene = new THREE.Scene();
    scene.background = new THREE.Color(pal.bg);
    scene.fog = new THREE.FogExp2(pal.bg, 0.018);

    const camera = new THREE.PerspectiveCamera(42, width / height, 0.1, 100);
    camera.position.set(5.4, 4.4, 8.6);

    const renderer = new THREE.WebGLRenderer({
      antialias: !isSoftwareGl,
      powerPreference: 'high-performance'
    });
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = initialTheme === 'paper' ? 1.0 : 0.98;
    renderer.setPixelRatio(isSoftwareGl ? 1 : Math.min(window.devicePixelRatio || 1, 2.5));
    renderer.setSize(width, height);
    mount.appendChild(renderer.domElement);

    const pmrem = new THREE.PMREMGenerator(renderer);
    const envTex = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
    scene.environment = envTex;
    if ('environmentIntensity' in scene) {
      (scene as THREE.Scene & { environmentIntensity: number }).environmentIntensity = 0.22;
    }
    pmrem.dispose();

    const hemi = new THREE.HemisphereLight(
      initialTheme === 'paper' ? 0xffffff : 0xdbeafe,
      initialTheme === 'paper' ? 0xd9d2c4 : 0x1c1e1b,
      initialTheme === 'paper' ? 0.85 : 0.56
    );
    scene.add(hemi);

    const keyLight = new THREE.DirectionalLight(0xfff9ee, initialTheme === 'paper' ? 1.05 : 1.15);
    keyLight.position.set(6, 10, 7);
    scene.add(keyLight);

    const rimLight = new THREE.DirectionalLight(0x93c5fd, initialTheme === 'paper' ? 0.35 : 0.42);
    rimLight.position.set(-7, 4, -6);
    scene.add(rimLight);

    const labelRenderer = new CSS2DRenderer();
    labelRenderer.setSize(width, height);
    labelRenderer.domElement.className = 'three-css2d-layer';
    labelMount.appendChild(labelRenderer.domElement);

    const controls = new OrbitControls(camera, renderer.domElement);
    controls.enableDamping = !isSoftwareGl;
    controls.dampingFactor = 0.07;
    controls.enableRotate = true;
    controls.enableZoom = true;
    controls.enablePan = true;
    controls.minDistance = 2.6;
    controls.maxDistance = 22;

    let frameId = 0;
    let timerId = 0;
    let renderBusy = false;
    let renderDirty = false;
    let disposed = false;
    let lastTs = performance.now();

    const afterDraw = (cb: () => void) => {
      try {
        const gl = renderer.getContext() as WebGL2RenderingContext;
        if (typeof gl.fenceSync !== 'function') {
          timerId = window.setTimeout(cb, 80);
          return;
        }
        const sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
        gl.flush();
        const poll = () => {
          if (disposed) return;
          const status = sync && gl.getSyncParameter(sync, gl.SYNC_STATUS);
          if (status === gl.UNSIGNALED) {
            timerId = window.setTimeout(poll, 5);
          } else {
            if (sync) gl.deleteSync(sync);
            timerId = window.setTimeout(cb, 80);
          }
        };
        timerId = window.setTimeout(poll, 5);
      } catch {
        timerId = window.setTimeout(cb, 80);
      }
    };

    const requestRender = () => {
      if (disposed) return;
      if (renderBusy) {
        renderDirty = true;
        return;
      }
      renderBusy = true;
      frameId = window.requestAnimationFrame((now) => {
        if (disposed) return;
        renderDirty = false;
        const dt = Math.min(0.05, Math.max(0, (now - lastTs) / 1000));
        lastTs = now;

        const st = engineRef.current;
        let moving = false;

        if (st && st.targetPos && st.targetLook) {
          if (isSoftwareGl) {
            camera.position.copy(st.targetPos);
            controls.target.copy(st.targetLook);
            st.targetPos = null;
            st.targetLook = null;
          } else {
            camera.position.lerp(st.targetPos, 0.14);
            controls.target.lerp(st.targetLook, 0.14);
            if (
              camera.position.distanceTo(st.targetPos) < 0.04 &&
              controls.target.distanceTo(st.targetLook) < 0.04
            ) {
              camera.position.copy(st.targetPos);
              controls.target.copy(st.targetLook);
              st.targetPos = null;
              st.targetLook = null;
            } else {
              moving = true;
            }
          }
        }

        // Smooth live animation on real user GPUs when Animar is ON
        let animating = false;
        if (st && !isSoftwareGl && isPlayingRef.current && st.currentBuilt?.animate) {
          st.simTime += dt;
          st.currentBuilt.animate(st.simTime);
          animating = true;
        }

        controls.update();
        renderer.render(scene, camera);
        labelRenderer.render(scene, camera);

        const done = () => {
          renderBusy = false;
          if (disposed) return;
          if (moving || animating || renderDirty) requestRender();
        };
        if (isSoftwareGl) afterDraw(done);
        else done();
      });
    };

    controls.addEventListener('start', () => {
      const st = engineRef.current;
      if (st) {
        st.targetPos = null;
        st.targetLook = null;
      }
    });
    controls.addEventListener('change', requestRender);

    engineRef.current = {
      scene,
      camera,
      renderer,
      labelRenderer,
      controls,
      hemi,
      keyLight,
      rimLight,
      currentBuilt: null,
      targetPos: null,
      targetLook: null,
      defaultPos: camera.position.clone(),
      defaultLook: new THREE.Vector3(0, 0, 0),
      requestRender,
      isSoftwareGl,
      simTime: 0
    };

    if (!isSoftwareGl) {
      renderer.compile(scene, camera);
    }

    const resizeObs = new ResizeObserver(() => {
      const w = Math.max(200, mount.clientWidth);
      const h = Math.max(160, mount.clientHeight);
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
      labelRenderer.setSize(w, h);
      requestRender();
    });
    resizeObs.observe(mount);

    return () => {
      disposed = true;
      resizeObs.disconnect();
      window.cancelAnimationFrame(frameId);
      window.clearTimeout(timerId);
      controls.dispose();
      engineRef.current?.currentBuilt?.dispose();
      envTex.dispose();
      renderer.dispose();
      renderer.domElement.remove();
      labelRenderer.domElement.remove();
      engineRef.current = null;
    };
  }, []);

  // Keep renderer background, fog & studio lights synced with active theme
  useEffect(() => {
    const st = engineRef.current;
    if (!st) return;
    const pal = MATH_PALETTES[theme];
    st.scene.background = new THREE.Color(pal.bg);
    st.scene.fog = new THREE.FogExp2(pal.bg, 0.018);
    st.renderer.toneMappingExposure = theme === 'paper' ? 1.0 : 0.98;
    st.hemi.color.setHex(theme === 'paper' ? 0xffffff : 0xdbeafe);
    st.hemi.groundColor.setHex(theme === 'paper' ? 0xd9d2c4 : 0x1c1e1b);
    st.hemi.intensity = theme === 'paper' ? 0.85 : 0.56;
    st.keyLight.intensity = theme === 'paper' ? 1.05 : 1.15;
    st.rimLight.intensity = theme === 'paper' ? 0.35 : 0.42;
    st.requestRender();
  }, [theme]);

  // Kick loop immediately when user clicks Animar
  useEffect(() => {
    if (isPlaying) engineRef.current?.requestRender();
  }, [isPlaying]);

  // Rebuild geometry whenever topic, sliders, step, or theme change
  const prevKindRef = useRef<Scene3DKind | null>(null);
  useEffect(() => {
    const st = engineRef.current;
    if (!st) return;

    if (st.currentBuilt) {
      st.scene.remove(st.currentBuilt.group);
      st.currentBuilt.dispose();
      st.currentBuilt = null;
    }

    const built = buildThreeTopic({ kind, paramA, paramB, activeStep, lessonId, lessonWorldId, theme });
    st.scene.add(built.group);
    st.currentBuilt = built;
    st.defaultPos.copy(built.defaultCamPos);
    st.defaultLook.copy(built.defaultTarget);

    if (prevKindRef.current !== kind) {
      prevKindRef.current = kind;
      st.simTime = 0;
      st.camera.position.copy(built.defaultCamPos);
      st.controls.target.copy(built.defaultTarget);
      st.controls.update();
      st.targetPos = null;
      st.targetLook = null;
      setCamPreset('free');
    } else if (built.animate && st.simTime > 0 && !st.isSoftwareGl) {
      built.animate(st.simTime);
    }

    st.requestRender();
  }, [kind, paramA, paramB, activeStep, lessonId, lessonWorldId, theme]);

  const applyPreset = (preset: CamPreset) => {
    const st = engineRef.current;
    if (!st) return;
    setCamPreset(preset);
    const look = st.defaultLook.clone();
    const dist = Math.max(7.2, st.defaultPos.distanceTo(look));
    if (preset === 'front') {
      st.targetPos = new THREE.Vector3(look.x, look.y + 0.2, look.z + dist);
    } else if (preset === 'side') {
      st.targetPos = new THREE.Vector3(look.x + dist, look.y + 0.2, look.z + 0.05);
    } else if (preset === 'top') {
      st.targetPos = new THREE.Vector3(look.x, look.y + dist * 1.05, look.z + 0.25);
    } else {
      st.targetPos = st.defaultPos.clone();
    }
    st.targetLook = look;
    st.requestRender();
  };

  return (
    <div
      className={`three-stage-root is-${theme}`}
      aria-label="Escena 3D WebGL interactiva"
    >
      <div ref={mountRef} className="three-canvas-mount" />
      <div ref={labelMountRef} className="three-label-mount" aria-hidden="true" />
      <div className="three-stage-hud">
        <div className="three-cam-pills" role="group" aria-label="Controles de escena WebGL">
          <button
            type="button"
            className={`chip ${isPlaying ? 'active' : ''}`}
            onClick={togglePlaying}
            aria-pressed={isPlaying}
            title={isPlaying ? 'Pausar dibujo y animación automática' : 'Reanudar dibujo y animación automática'}
          >
            {isPlaying ? '⏸ Pausar' : '▶ Auto'}
          </button>
          <span className="three-hud-sep" aria-hidden="true" />
          {(
            [
              ['free', '3D Libre'],
              ['front', 'Frente'],
              ['side', 'De Costado'],
              ['top', 'Arriba']
            ] as [CamPreset, string][]
          ).map(([id, label]) => (
            <button
              key={id}
              type="button"
              className={`chip ${camPreset === id ? 'active' : ''}`}
              onClick={() => applyPreset(id)}
            >
              {label}
            </button>
          ))}
        </div>
        <span className="sets-mafs-hint">
          Three.js WebGL + CSS2D · arrastrar rotar · rueda zoom
        </span>
      </div>
    </div>
  );
}
