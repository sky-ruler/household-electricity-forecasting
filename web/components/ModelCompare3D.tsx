"use client";

import { useEffect, useRef, useState } from "react";
import * as THREE from "three";
import { Pause, Play, RotateCcw } from "lucide-react";

export interface Model3DItem {
  id: string;
  shortLabel: string;
  R2: number;
  RMSE: number;
  MAE: number;
}

interface ModelCompare3DProps {
  items: Model3DItem[];
  selectedIndex: number;
  onSelect?: (index: number) => void;
}

interface LabelPos {
  x: number;
  y: number;
  visible: boolean;
}

type ActiveMetric = "R2" | "RMSE" | "MAE";

const METRIC_META: Record<ActiveMetric, { label: string; hint: string; color: number; accent: string }> = {
  R2: { label: "R² (Higher Better)", hint: "Variance explained (0–100%)", color: 0x10b981, accent: "text-emerald-400 border-emerald-500/50 bg-emerald-500/15" },
  RMSE: { label: "RMSE (Lower Better)", hint: "Root Mean Squared Error (kW)", color: 0xf59e0b, accent: "text-amber-400 border-amber-500/50 bg-amber-500/15" },
  MAE: { label: "MAE (Lower Better)", hint: "Mean Absolute Error (kW)", color: 0x06b6d4, accent: "text-cyan-400 border-cyan-500/50 bg-cyan-500/15" },
};

const DEFAULT_YAW = 0.0;
const DEFAULT_PITCH = 0.06;

export function ModelCompare3D({ items, selectedIndex, onSelect }: ModelCompare3DProps) {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const [metric, setMetric] = useState<ActiveMetric>("R2");
  const stateRef = useRef({ items, selectedIndex, metric });
  const autoRotateRef = useRef(false);
  const resetFlagRef = useRef(false);

  const [autoRotate, setAutoRotate] = useState(false);
  const [webglError, setWebglError] = useState(false);
  const [baseLabels, setBaseLabels] = useState<LabelPos[]>([]);
  const [topLabels, setTopLabels] = useState<LabelPos[]>([]);

  useEffect(() => {
    stateRef.current = { items, selectedIndex, metric };
  }, [items, selectedIndex, metric]);

  useEffect(() => {
    autoRotateRef.current = autoRotate;
  }, [autoRotate]);

  const itemCount = items.length;

  useEffect(() => {
    const container = mountRef.current;
    if (!container || itemCount === 0) return;

    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
    } catch {
      queueMicrotask(() => setWebglError(true));
      return;
    }

    let width = container.clientWidth || 560;
    let height = container.clientHeight || 380;
    renderer.setSize(width, height);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    container.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(32, width / height, 0.1, 100);
    camera.position.set(0, 3.6, 10.2);
    camera.lookAt(0, 1.15, 0);

    // Real 3D studio lighting so every tower face has crisp depth & contrast
    scene.add(new THREE.AmbientLight(0xffffff, 0.75));
    const keyLight = new THREE.DirectionalLight(0xffffff, 1.6);
    keyLight.position.set(5, 9, 7);
    scene.add(keyLight);
    const fillLight = new THREE.DirectionalLight(0x93c5fd, 0.65);
    fillLight.position.set(-6, 4, -4);
    scene.add(fillLight);

    const stage = new THREE.Group();
    scene.add(stage);

    const grid = new THREE.GridHelper(13, 26, 0x2b3444, 0x161c24);
    grid.position.y = -0.01;
    stage.add(grid);

    const spacing = 1.68;
    const startX = -((itemCount - 1) * spacing) / 2;

    // Clean horizontal backdrop lines for scale clarity
    const spanW = (itemCount - 1) * spacing + 1.8;
    [0.65, 1.3, 1.95, 2.6].forEach((y) => {
      const geo = new THREE.BufferGeometry().setFromPoints([
        new THREE.Vector3(-spanW / 2, y, -0.85),
        new THREE.Vector3(spanW / 2, y, -0.85),
      ]);
      stage.add(
        new THREE.Line(geo, new THREE.LineBasicMaterial({ color: 0x263040, transparent: true, opacity: 0.8 }))
      );
    });

    const towers: Array<{
      mesh: THREE.Mesh;
      mat: THREE.MeshStandardMaterial;
      edgeMat: THREE.LineBasicMaterial;
      pedestal: THREE.LineSegments;
      baseAnchor: THREE.Object3D;
      topAnchor: THREE.Object3D;
    }> = [];

    Array.from({ length: itemCount }).forEach((_, idx) => {
      const x = startX + idx * spacing;
      // Gentle concave arc so outer towers face viewer cleanly
      const normX = itemCount > 1 ? (idx / (itemCount - 1)) * 2 - 1 : 0;
      const z = Math.abs(normX) * 0.35;

      const geo = new THREE.BoxGeometry(0.76, 1.0, 0.76);
      const mat = new THREE.MeshStandardMaterial({
        color: 0x10b981,
        roughness: 0.32,
        metalness: 0.2,
        emissive: 0x10b981,
        emissiveIntensity: 0.12,
      });
      const mesh = new THREE.Mesh(geo, mat);
      mesh.position.set(x, 0.5, z);

      const edgeMat = new THREE.LineBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.5 });
      mesh.add(new THREE.LineSegments(new THREE.EdgesGeometry(geo), edgeMat));
      stage.add(mesh);

      const pedGeo = new THREE.EdgesGeometry(new THREE.BoxGeometry(1.06, 0.08, 1.06));
      const ped = new THREE.LineSegments(
        pedGeo,
        new THREE.LineBasicMaterial({ color: 0x4b5563 })
      );
      ped.position.set(x, 0.04, z);
      stage.add(ped);

      const baseAnchor = new THREE.Object3D();
      baseAnchor.position.set(x, 0.02, z + 0.78);
      stage.add(baseAnchor);

      const topAnchor = new THREE.Object3D();
      topAnchor.position.set(x, 1.5, z);
      stage.add(topAnchor);

      towers.push({ mesh, mat, edgeMat, pedestal: ped, baseAnchor, topAnchor });
    });

    // Trend curve along the tops of the 6 towers
    const curvePts = Array.from({ length: itemCount }, () => new THREE.Vector3());
    const curveGeo = new THREE.BufferGeometry().setFromPoints(curvePts);
    const curveMat = new THREE.LineBasicMaterial({ color: 0xf3f4f6, transparent: true, opacity: 0.6 });
    const curveLine = new THREE.Line(curveGeo, curveMat);
    stage.add(curveLine);

    let isDragging = false;
    let prevX = 0;
    let prevY = 0;
    let rotY = DEFAULT_YAW;
    let rotX = DEFAULT_PITCH;

    const onDown = (e: PointerEvent) => {
      isDragging = true;
      prevX = e.clientX;
      prevY = e.clientY;
    };
    const onMove = (e: PointerEvent) => {
      if (!isDragging) return;
      rotY += (e.clientX - prevX) * 0.009;
      rotX = THREE.MathUtils.clamp(rotX + (e.clientY - prevY) * 0.006, -0.28, 0.45);
      prevX = e.clientX;
      prevY = e.clientY;
    };
    const onUp = () => {
      isDragging = false;
    };

    const dom = renderer.domElement;
    dom.addEventListener("pointerdown", onDown);
    window.addEventListener("pointermove", onMove);
    window.addEventListener("pointerup", onUp);
    window.addEventListener("pointercancel", onUp);
    window.addEventListener("blur", onUp);

    const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    const ro = new ResizeObserver(() => {
      if (!container) return;
      width = container.clientWidth || 560;
      height = container.clientHeight || 380;
      camera.aspect = width / height;
      camera.updateProjectionMatrix();
      renderer.setSize(width, height);
    });
    ro.observe(container);

    const projVec = new THREE.Vector3();
    const projectObj = (obj: THREE.Object3D): LabelPos => {
      obj.getWorldPosition(projVec);
      projVec.project(camera);
      return {
        x: Math.max(36, Math.min(width - 36, (projVec.x * 0.5 + 0.5) * width)),
        y: Math.max(18, Math.min(height - 18, (-projVec.y * 0.5 + 0.5) * height)),
        visible: projVec.z < 1,
      };
    };

    let rafId = 0;
    let frameCount = 0;
    const animate = () => {
      rafId = requestAnimationFrame(animate);

      if (resetFlagRef.current) {
        rotY = DEFAULT_YAW;
        rotX = DEFAULT_PITCH;
        resetFlagRef.current = false;
      } else if (autoRotateRef.current && !isDragging && !reducedMotion) {
        rotY += 0.002;
      }

      stage.rotation.y = rotY;
      stage.rotation.x = rotX;
      stage.updateMatrixWorld();

      const { items: curItems, selectedIndex: sel, metric: curMetric } = stateRef.current;
      const meta = METRIC_META[curMetric];
      const targetColor = new THREE.Color(meta.color);
      const posAttr = curveGeo.getAttribute("position") as THREE.BufferAttribute;

      towers.forEach((t, i) => {
        const item = curItems[i];
        if (!item) return;
        const isSel = i === sel;

        let targetH = 1.0;
        if (curMetric === "R2") {
          targetH = THREE.MathUtils.clamp(item.R2 * 2.75, 0.25, 2.75);
        } else if (curMetric === "RMSE") {
          targetH = THREE.MathUtils.clamp(item.RMSE * 4.2, 0.25, 2.75);
        } else {
          targetH = THREE.MathUtils.clamp(item.MAE * 5.6, 0.25, 2.75);
        }

        t.mesh.scale.y = THREE.MathUtils.lerp(t.mesh.scale.y, targetH, 0.14);
        t.mesh.position.y = 0.08 + t.mesh.scale.y * 0.5;
        t.mat.color.lerp(targetColor, 0.15);
        t.mat.emissive.lerp(targetColor, 0.15);
        t.mat.emissiveIntensity = THREE.MathUtils.lerp(t.mat.emissiveIntensity, isSel ? 0.42 : 0.08, 0.15);
        t.edgeMat.opacity = isSel ? 0.95 : 0.28;
        (t.pedestal.material as THREE.LineBasicMaterial).color.setHex(isSel ? 0xf3f4f6 : 0x374151);

        t.topAnchor.position.y = 0.28 + t.mesh.scale.y;
        posAttr.setXYZ(i, t.mesh.position.x, 0.1 + t.mesh.scale.y, t.mesh.position.z);
      });
      posAttr.needsUpdate = true;

      renderer.render(scene, camera);

      frameCount += 1;
      if (frameCount % 2 === 0) {
        setBaseLabels(towers.map((t) => projectObj(t.baseAnchor)));
        setTopLabels(towers.map((t) => projectObj(t.topAnchor)));
      }
    };
    animate();

    return () => {
      cancelAnimationFrame(rafId);
      ro.disconnect();
      dom.removeEventListener("pointerdown", onDown);
      window.removeEventListener("pointermove", onMove);
      window.removeEventListener("pointerup", onUp);
      window.removeEventListener("pointercancel", onUp);
      window.removeEventListener("blur", onUp);
      renderer.dispose();
      if (dom.parentNode === container) container.removeChild(dom);
    };
  }, [itemCount]);

  if (webglError) {
    return (
      <div className="h-[360px] rounded-xl border border-[#1E2530] bg-[#0F1318] flex items-center justify-center text-xs font-mono text-[#9CA3AF]">
        3D WebGL unavailable — select a model beside this panel.
      </div>
    );
  }

  return (
    <div className="relative w-full h-[370px] sm:h-[400px] rounded-xl border border-[#1E2530] bg-[#0F1318] overflow-hidden">
      <div
        ref={mountRef}
        className="w-full h-full touch-none cursor-grab active:cursor-grabbing"
        title="Drag to inspect 3D model towers"
      />

      {/* Top-left Metric Switcher (1 metric at a time = zero bar occlusion!) */}
      <div className="absolute top-2.5 left-2.5 z-10 flex flex-wrap items-center gap-1 font-mono text-[11px]">
        {(["R2", "RMSE", "MAE"] as ActiveMetric[]).map((m) => (
          <button
            key={m}
            type="button"
            onClick={() => setMetric(m)}
            className={`min-h-[28px] px-2.5 py-1 rounded border transition-colors ${
              metric === m
                ? METRIC_META[m].accent
                : "bg-[#0B0D10]/90 border-[#2B3444] text-[#D1D5DB] hover:text-[#F3F4F6]"
            }`}
          >
            {METRIC_META[m].label}
          </button>
        ))}
      </div>

      {/* Top-right Orbit Controls */}
      <div className="absolute top-2.5 right-2.5 z-10 flex items-center gap-1.5 font-mono text-[11px]">
        <button
          type="button"
          onClick={() => setAutoRotate((v) => !v)}
          className={`inline-flex items-center gap-1.5 min-h-[28px] px-2.5 py-1 rounded border transition-colors ${
            autoRotate
              ? "bg-amber-500/20 border-amber-500/50 text-amber-300"
              : "bg-[#0B0D10]/90 border-[#2B3444] text-[#D1D5DB] hover:border-amber-500/50"
          }`}
        >
          {autoRotate ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5" />}
          {autoRotate ? "Pause" : "Orbit"}
        </button>
        <button
          type="button"
          onClick={() => {
            setAutoRotate(false);
            resetFlagRef.current = true;
          }}
          className="inline-flex items-center gap-1.5 min-h-[28px] px-2.5 py-1 rounded bg-[#0B0D10]/90 border border-[#2B3444] text-[#D1D5DB] hover:text-[#F3F4F6]"
        >
          <RotateCcw className="w-3.5 h-3.5" /> Reset
        </button>
      </div>

      {/* Clear Top Value & Bottom Clickable Model Labels */}
      <div className="pointer-events-none absolute inset-0 font-mono text-[11px] tabular-nums">
        {items.map((item, idx) => {
          const top = topLabels[idx];
          const base = baseLabels[idx];
          const isSel = idx === selectedIndex;
          const valText =
            metric === "R2"
              ? `${(item.R2 * 100).toFixed(1)}%`
              : metric === "RMSE"
              ? `${item.RMSE.toFixed(3)} kW`
              : `${item.MAE.toFixed(3)} kW`;

          return (
            <div key={item.id}>
              {top?.visible && (
                <div
                  style={{ left: top.x, top: top.y }}
                  className={`absolute -translate-x-1/2 -translate-y-1/2 px-2 py-0.5 rounded border whitespace-nowrap ${
                    isSel
                      ? "bg-[#0B0D10] border-[#F3F4F6] text-[#F3F4F6] font-semibold"
                      : "bg-[#0B0D10]/88 border-[#2B3444] text-[#D1D5DB]"
                  }`}
                >
                  {valText}
                </div>
              )}
              {base?.visible && (
                <button
                  type="button"
                  onClick={() => onSelect?.(idx)}
                  style={{ left: base.x, top: base.y }}
                  className={`pointer-events-auto absolute -translate-x-1/2 -translate-y-1/2 min-h-[26px] px-2.5 py-0.5 rounded border whitespace-nowrap transition-colors ${
                    isSel
                      ? "bg-amber-500 text-black border-amber-400 font-semibold"
                      : "bg-[#0B0D10]/92 text-[#D1D5DB] border-[#2B3444] hover:border-amber-500/60"
                  }`}
                >
                  {item.shortLabel}
                </button>
              )}
            </div>
          );
        })}
      </div>

      <div className="pointer-events-none absolute bottom-2 left-3 text-xs font-mono text-[#9CA3AF]">
        {METRIC_META[metric].hint} · Click any tower label
      </div>
    </div>
  );
}
