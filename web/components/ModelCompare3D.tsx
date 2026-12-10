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

const DEFAULT_YAW = -0.24;
const DEFAULT_PITCH = 0.04;

export function ModelCompare3D({ items, selectedIndex, onSelect }: ModelCompare3DProps) {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const stateRef = useRef({ items, selectedIndex });
  const autoRotateRef = useRef(false);
  const resetFlagRef = useRef(false);

  const [autoRotate, setAutoRotate] = useState(false);
  const [webglError, setWebglError] = useState(false);
  const [modelLabels, setModelLabels] = useState<LabelPos[]>([]);
  const [axisLabels, setAxisLabels] = useState<Record<"r2" | "rmse" | "mae" | "peak", LabelPos>>({
    r2: { x: 0, y: 0, visible: false },
    rmse: { x: 0, y: 0, visible: false },
    mae: { x: 0, y: 0, visible: false },
    peak: { x: 0, y: 0, visible: false },
  });

  useEffect(() => {
    stateRef.current = { items, selectedIndex };
  }, [items, selectedIndex]);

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
    let height = container.clientHeight || 360;
    renderer.setSize(width, height);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    container.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(35, width / height, 0.1, 100);
    camera.position.set(5.4, 4.4, 6.5);
    camera.lookAt(0, 0.85, 0);

    const grid = new THREE.GridHelper(11.5, 23, 0x263040, 0x161c24);
    grid.position.y = -0.01;
    scene.add(grid);

    const stage = new THREE.Group();
    scene.add(stage);

    const spacing = 1.5;
    const startX = -((itemCount - 1) * spacing) / 2;

    // Horizontal backdrop scale rails (R² = 0.50 & R² = 1.00 reference heights)
    const refWidth = (itemCount - 1) * spacing + 1.5;
    [1.22, 2.45].forEach((yLevel) => {
      const railGeo = new THREE.BufferGeometry().setFromPoints([
        new THREE.Vector3(-refWidth / 2, yLevel, -0.95),
        new THREE.Vector3(refWidth / 2, yLevel, -0.95),
      ]);
      stage.add(
        new THREE.Line(
          railGeo,
          new THREE.LineBasicMaterial({ color: 0x2b3444, transparent: true, opacity: 0.75 })
        )
      );
    });

    const barGroups: Array<{
      r2Mesh: THREE.Mesh;
      r2Mat: THREE.MeshBasicMaterial;
      r2Cap: THREE.LineSegments;
      rmseMesh: THREE.Mesh;
      rmseMat: THREE.MeshBasicMaterial;
      maeMesh: THREE.Mesh;
      maeMat: THREE.MeshBasicMaterial;
      pedestal: THREE.LineSegments;
      labelAnchor: THREE.Object3D;
      peakAnchor: THREE.Object3D;
    }> = [];

    const makeBar = (color: number, x: number, z: number) => {
      const geo = new THREE.BoxGeometry(0.32, 1.0, 0.32);
      const mat = new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 0.72 });
      const mesh = new THREE.Mesh(geo, mat);
      mesh.position.set(x, 0.5, z);
      mesh.add(
        new THREE.LineSegments(
          new THREE.EdgesGeometry(geo),
          new THREE.LineBasicMaterial({ color, transparent: true, opacity: 0.95 })
        )
      );
      stage.add(mesh);

      const cap = new THREE.LineSegments(
        new THREE.EdgesGeometry(new THREE.BoxGeometry(0.38, 0.03, 0.38)),
        new THREE.LineBasicMaterial({ color, transparent: true, opacity: 0.95 })
      );
      stage.add(cap);
      return { mesh, mat, cap };
    };

    Array.from({ length: itemCount }).forEach((_, idx) => {
      const x = startX + idx * spacing;
      const r2 = makeBar(0x10b981, x, -0.52); // Back: R²
      const rmse = makeBar(0xf59e0b, x, 0.0); // Mid: RMSE
      const mae = makeBar(0x06b6d4, x, 0.52); // Front: MAE

      const pedGeo = new THREE.EdgesGeometry(new THREE.BoxGeometry(0.96, 0.06, 1.66));
      const ped = new THREE.LineSegments(
        pedGeo,
        new THREE.LineBasicMaterial({ color: 0x374151, transparent: true, opacity: 0.75 })
      );
      ped.position.set(x, 0.03, 0);
      stage.add(ped);

      const labelAnchor = new THREE.Object3D();
      labelAnchor.position.set(x, 0.08, 1.12);
      stage.add(labelAnchor);

      const peakAnchor = new THREE.Object3D();
      peakAnchor.position.set(x, 2.35, -0.52);
      stage.add(peakAnchor);

      barGroups.push({
        r2Mesh: r2.mesh,
        r2Mat: r2.mat,
        r2Cap: r2.cap,
        rmseMesh: rmse.mesh,
        rmseMat: rmse.mat,
        maeMesh: mae.mesh,
        maeMat: mae.mat,
        pedestal: ped,
        labelAnchor,
        peakAnchor,
      });
    });

    // Dynamic 3D trend ribbon threading across the top of all R² pillars
    const ribbonPoints = Array.from({ length: itemCount }, (_, i) => new THREE.Vector3(startX + i * spacing, 1.0, -0.52));
    const ribbonGeo = new THREE.BufferGeometry().setFromPoints(ribbonPoints);
    const ribbonLine = new THREE.Line(
      ribbonGeo,
      new THREE.LineBasicMaterial({ color: 0x34d399, transparent: true, opacity: 0.85 })
    );
    stage.add(ribbonLine);

    // Z-axis row anchors on the left side of the stage
    const leftX = startX - 1.05;
    const r2RowAnchor = new THREE.Object3D();
    r2RowAnchor.position.set(leftX, 0.25, -0.52);
    const rmseRowAnchor = new THREE.Object3D();
    rmseRowAnchor.position.set(leftX, 0.25, 0.0);
    const maeRowAnchor = new THREE.Object3D();
    maeRowAnchor.position.set(leftX, 0.25, 0.52);
    stage.add(r2RowAnchor, rmseRowAnchor, maeRowAnchor);

    // Stationary by default for comfortable reading; drag freely in pitch & yaw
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
      rotY += (e.clientX - prevX) * 0.01;
      rotX = THREE.MathUtils.clamp(rotX + (e.clientY - prevY) * 0.006, -0.35, 0.45);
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

    const ro = new ResizeObserver(() => {
      if (!container) return;
      width = container.clientWidth || 560;
      height = container.clientHeight || 360;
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
        x: Math.max(44, Math.min(width - 44, (projVec.x * 0.5 + 0.5) * width)),
        y: Math.max(22, Math.min(height - 22, (-projVec.y * 0.5 + 0.5) * height)),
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
      } else if (autoRotateRef.current && !isDragging) {
        rotY += 0.0022;
      }

      stage.rotation.y = rotY;
      stage.rotation.x = rotX;
      stage.updateMatrixWorld();

      const { items: curItems, selectedIndex: sel } = stateRef.current;
      const posAttr = ribbonGeo.getAttribute("position") as THREE.BufferAttribute;

      barGroups.forEach((g, i) => {
        const item = curItems[i];
        if (!item) return;
        const isSel = i === sel;
        const targetOp = isSel ? 0.94 : 0.34;

        const hR2 = THREE.MathUtils.clamp(item.R2 * 2.45, 0.2, 2.45);
        const hRmse = THREE.MathUtils.clamp(item.RMSE * 3.4, 0.2, 2.2);
        const hMae = THREE.MathUtils.clamp(item.MAE * 3.4, 0.2, 2.2);

        g.r2Mesh.scale.y = THREE.MathUtils.lerp(g.r2Mesh.scale.y, hR2, 0.14);
        g.r2Mesh.position.y = g.r2Mesh.scale.y * 0.5;
        g.r2Cap.position.set(g.r2Mesh.position.x, g.r2Mesh.scale.y + 0.02, -0.52);
        g.r2Mat.opacity = THREE.MathUtils.lerp(g.r2Mat.opacity, targetOp, 0.14);

        g.rmseMesh.scale.y = THREE.MathUtils.lerp(g.rmseMesh.scale.y, hRmse, 0.14);
        g.rmseMesh.position.y = g.rmseMesh.scale.y * 0.5;
        g.rmseMat.opacity = THREE.MathUtils.lerp(g.rmseMat.opacity, targetOp, 0.14);

        g.maeMesh.scale.y = THREE.MathUtils.lerp(g.maeMesh.scale.y, hMae, 0.14);
        g.maeMesh.position.y = g.maeMesh.scale.y * 0.5;
        g.maeMat.opacity = THREE.MathUtils.lerp(g.maeMat.opacity, targetOp, 0.14);

        posAttr.setXYZ(i, g.r2Mesh.position.x, g.r2Mesh.scale.y + 0.04, -0.52);
        g.peakAnchor.position.y = Math.max(g.r2Mesh.scale.y, g.rmseMesh.scale.y) + 0.36;
        (g.pedestal.material as THREE.LineBasicMaterial).color.setHex(isSel ? 0xf59e0b : 0x374151);
      });
      posAttr.needsUpdate = true;

      renderer.render(scene, camera);

      frameCount += 1;
      if (frameCount % 2 === 0) {
        setModelLabels(barGroups.map((g) => projectObj(g.labelAnchor)));
        const activeGroup = barGroups[sel];
        setAxisLabels({
          r2: projectObj(r2RowAnchor),
          rmse: projectObj(rmseRowAnchor),
          mae: projectObj(maeRowAnchor),
          peak: activeGroup ? projectObj(activeGroup.peakAnchor) : { x: 0, y: 0, visible: false },
        });
      }
    };
    animate();

    return () => {
      cancelAnimationFrame(rafId);
      ro.disconnect();
      dom.removeEventListener("pointerdown", onDown);
      window.removeEventListener("pointermove", onMove);
      window.removeEventListener("pointerup", onUp);
      renderer.dispose();
      if (dom.parentNode === container) container.removeChild(dom);
    };
  }, [itemCount]);

  const activeItem = items[selectedIndex];

  if (webglError) {
    return (
      <div className="h-[340px] rounded-xl border border-[#1E2530] bg-[#0F1318] flex items-center justify-center text-xs font-mono text-[#9CA3AF]">
        3D WebGL unavailable — select a model beside this panel.
      </div>
    );
  }

  return (
    <div className="relative w-full h-[350px] sm:h-[380px] rounded-xl border border-[#1E2530] bg-[#0F1318] overflow-hidden">
      <div
        ref={mountRef}
        className="w-full h-full cursor-grab active:cursor-grabbing"
        title="Drag in any direction to inspect 3D model telemetry"
      />

      {/* Top-right Orbit Controls */}
      <div className="absolute top-2.5 right-2.5 z-10 flex items-center gap-1.5 font-mono text-[10px]">
        <button
          type="button"
          onClick={() => setAutoRotate((v) => !v)}
          className={`inline-flex items-center gap-1 px-2 py-1 rounded border transition-colors ${
            autoRotate
              ? "bg-amber-500/20 border-amber-500/50 text-amber-300"
              : "bg-[#0B0D10]/90 border-[#2B3444] text-[#D1D5DB] hover:border-amber-500/50"
          }`}
        >
          {autoRotate ? <Pause className="w-3 h-3" /> : <Play className="w-3 h-3" />}
          {autoRotate ? "Pause" : "Orbit"}
        </button>
        <button
          type="button"
          onClick={() => {
            setAutoRotate(false);
            resetFlagRef.current = true;
          }}
          className="inline-flex items-center gap-1 px-2 py-1 rounded bg-[#0B0D10]/90 border border-[#2B3444] text-[#9CA3AF] hover:text-[#F3F4F6]"
          title="Reset camera angle"
        >
          <RotateCcw className="w-3 h-3" /> Reset
        </button>
      </div>

      {/* Projected Model & Axis Labels */}
      <div className="pointer-events-none absolute inset-0 font-mono text-[10px] tabular-nums">
        {activeItem && axisLabels.peak.visible && (
          <div
            style={{ left: axisLabels.peak.x, top: axisLabels.peak.y }}
            className="absolute -translate-x-1/2 -translate-y-1/2 px-2 py-1 rounded bg-[#0B0D10]/95 border border-amber-500/50 text-[#F3F4F6] whitespace-nowrap"
          >
            <span className="text-amber-400 font-semibold">{activeItem.shortLabel}</span> · R²{" "}
            <span className="text-emerald-400">{(activeItem.R2 * 100).toFixed(1)}%</span> · RMSE{" "}
            {activeItem.RMSE.toFixed(3)}
          </div>
        )}

        {axisLabels.r2.visible && (
          <div
            style={{ left: axisLabels.r2.x, top: axisLabels.r2.y }}
            className="absolute -translate-x-1/2 -translate-y-1/2 px-1.5 py-0.5 rounded bg-[#0B0D10]/90 border border-emerald-500/40 text-emerald-400 whitespace-nowrap"
          >
            R² ↑
          </div>
        )}
        {axisLabels.rmse.visible && (
          <div
            style={{ left: axisLabels.rmse.x, top: axisLabels.rmse.y }}
            className="absolute -translate-x-1/2 -translate-y-1/2 px-1.5 py-0.5 rounded bg-[#0B0D10]/90 border border-amber-500/40 text-amber-400 whitespace-nowrap"
          >
            RMSE ↓
          </div>
        )}
        {axisLabels.mae.visible && (
          <div
            style={{ left: axisLabels.mae.x, top: axisLabels.mae.y }}
            className="absolute -translate-x-1/2 -translate-y-1/2 px-1.5 py-0.5 rounded bg-[#0B0D10]/90 border border-cyan-500/40 text-cyan-400 whitespace-nowrap"
          >
            MAE ↓
          </div>
        )}

        {items.map((item, idx) => {
          const pos = modelLabels[idx];
          if (!pos?.visible) return null;
          const isSel = idx === selectedIndex;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => onSelect?.(idx)}
              style={{ left: pos.x, top: pos.y }}
              className={`pointer-events-auto absolute -translate-x-1/2 -translate-y-1/2 px-2 py-0.5 rounded border whitespace-nowrap transition-colors ${
                isSel
                  ? "bg-amber-500 text-black border-amber-400 font-semibold"
                  : "bg-[#0B0D10]/90 text-[#D1D5DB] border-[#2B3444] hover:border-amber-500/60"
              }`}
            >
              {item.shortLabel}
            </button>
          );
        })}
      </div>

      <div className="pointer-events-none absolute top-2.5 left-3 text-[10px] font-mono text-[#9CA3AF]">
        CLICK ANY PEDESTAL OR DRAG TO INSPECT · EMERALD RIBBON = R² TREND
      </div>
    </div>
  );
}
