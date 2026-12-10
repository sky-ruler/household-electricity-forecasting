"use client";

import { useEffect, useRef, useState } from "react";
import * as THREE from "three";

interface HouseLoad3DProps {
  sub1: number;
  sub2: number;
  sub3: number;
  activePower: number;
}

interface LabelPos {
  x: number;
  y: number;
  visible: boolean;
}

export function HouseLoad3D({ sub1, sub2, sub3, activePower }: HouseLoad3DProps) {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const targetsRef = useRef({ sub1, sub2, sub3, activePower });
  const [webglError, setWebglError] = useState(false);
  const [labels, setLabels] = useState<Record<"s1" | "s2" | "s3" | "roof", LabelPos>>({
    s1: { x: 0, y: 0, visible: false },
    s2: { x: 0, y: 0, visible: false },
    s3: { x: 0, y: 0, visible: false },
    roof: { x: 0, y: 0, visible: false },
  });

  useEffect(() => {
    targetsRef.current = { sub1, sub2, sub3, activePower };
  }, [sub1, sub2, sub3, activePower]);

  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
    } catch {
      queueMicrotask(() => setWebglError(true));
      return;
    }

    let width = container.clientWidth || 460;
    let height = container.clientHeight || 360;
    renderer.setSize(width, height);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    container.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(36, width / height, 0.1, 100);
    camera.position.set(5.8, 4.3, 5.8);
    camera.lookAt(0, 0.9, 0);

    // Subtle ground telemetry grid + foundation pad
    const grid = new THREE.GridHelper(8.5, 17, 0x263040, 0x161c24);
    grid.position.y = -0.02;
    scene.add(grid);

    const house = new THREE.Group();
    scene.add(house);

    // Foundation slab
    const slabGeo = new THREE.BoxGeometry(3.8, 0.1, 2.9);
    const slabMat = new THREE.MeshBasicMaterial({ color: 0x171c24, transparent: true, opacity: 0.85 });
    const slab = new THREE.Mesh(slabGeo, slabMat);
    slab.position.y = 0.05;
    slab.add(
      new THREE.LineSegments(
        new THREE.EdgesGeometry(slabGeo),
        new THREE.LineBasicMaterial({ color: 0x374151 })
      )
    );
    house.add(slab);

    // Main architectural wireframe shell + corner columns
    const shellMat = new THREE.LineBasicMaterial({ color: 0x6b7280, transparent: true, opacity: 0.7 });
    const frameGeo = new THREE.BoxGeometry(3.5, 1.85, 2.6);
    const frameWire = new THREE.LineSegments(new THREE.EdgesGeometry(frameGeo), shellMat);
    frameWire.position.y = 1.02;
    house.add(frameWire);

    // Partition dividers between the 3 sub-meter rooms
    [-0.58, 0.58].forEach((px) => {
      const divGeo = new THREE.EdgesGeometry(new THREE.BoxGeometry(0.02, 1.75, 2.4));
      const divWire = new THREE.LineSegments(
        divGeo,
        new THREE.LineBasicMaterial({ color: 0x2b3444, transparent: true, opacity: 0.6 })
      );
      divWire.position.set(px, 0.98, 0);
      house.add(divWire);
    });

    // Architectural pitched roof with eaves overhang
    const roofGeo = new THREE.ConeGeometry(2.72, 1.25, 4);
    roofGeo.rotateY(Math.PI / 4);
    const roofWire = new THREE.LineSegments(
      new THREE.EdgesGeometry(roofGeo),
      new THREE.LineBasicMaterial({ color: 0x9ca3af, transparent: true, opacity: 0.75 })
    );
    roofWire.position.y = 2.57;
    roofWire.scale.set(1.02, 1.0, 0.79);
    house.add(roofWire);

    // Smart Meter box mounted on right exterior wall
    const meterGeo = new THREE.BoxGeometry(0.14, 0.42, 0.36);
    const meterMesh = new THREE.Mesh(
      meterGeo,
      new THREE.MeshBasicMaterial({ color: 0xf59e0b, transparent: true, opacity: 0.35 })
    );
    meterMesh.position.set(1.82, 1.0, 0.65);
    meterMesh.add(
      new THREE.LineSegments(
        new THREE.EdgesGeometry(meterGeo),
        new THREE.LineBasicMaterial({ color: 0xf59e0b })
      )
    );
    house.add(meterMesh);

    // Helper for the 3 glowing internal sub-meter zones
    const makeZone = (color: number, x: number) => {
      const geo = new THREE.BoxGeometry(0.86, 1.0, 2.05);
      const mat = new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 0.32 });
      const mesh = new THREE.Mesh(geo, mat);
      mesh.position.set(x, 0.6, 0);
      mesh.add(
        new THREE.LineSegments(
          new THREE.EdgesGeometry(geo),
          new THREE.LineBasicMaterial({ color, transparent: true, opacity: 0.95 })
        )
      );
      house.add(mesh);

      // Anchor point for floating 3D->2D label
      const anchor = new THREE.Object3D();
      anchor.position.set(x, 1.55, 0);
      house.add(anchor);
      return { mesh, mat, anchor };
    };

    const z1 = makeZone(0xf59e0b, -1.08); // Sub_metering_1: Kitchen
    const z2 = makeZone(0x06b6d4, 0.0);   // Sub_metering_2: Laundry
    const z3 = makeZone(0x10b981, 1.08);  // Sub_metering_3: Heater/AC

    const roofAnchor = new THREE.Object3D();
    roofAnchor.position.set(0, 3.25, 0);
    house.add(roofAnchor);

    let isDragging = false;
    let prevX = 0;
    let rotY = 0.42;

    const onDown = (e: PointerEvent) => {
      isDragging = true;
      prevX = e.clientX;
    };
    const onMove = (e: PointerEvent) => {
      if (!isDragging) return;
      rotY += (e.clientX - prevX) * 0.01;
      prevX = e.clientX;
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
      width = container.clientWidth || 460;
      height = container.clientHeight || 360;
      camera.aspect = width / height;
      camera.updateProjectionMatrix();
      renderer.setSize(width, height);
    });
    ro.observe(container);

    const projVec = new THREE.Vector3();
    const projectAnchor = (obj: THREE.Object3D): LabelPos => {
      obj.getWorldPosition(projVec);
      projVec.project(camera);
      const visible = projVec.z < 1;
      return {
        x: Math.max(48, Math.min(width - 48, (projVec.x * 0.5 + 0.5) * width)),
        y: Math.max(22, Math.min(height - 22, (-projVec.y * 0.5 + 0.5) * height)),
        visible,
      };
    };

    let rafId = 0;
    let frameCount = 0;
    const animate = () => {
      rafId = requestAnimationFrame(animate);
      if (!isDragging) rotY += 0.0028;
      house.rotation.y = rotY;
      house.updateMatrixWorld();

      const t = targetsRef.current;
      const h1 = THREE.MathUtils.clamp(0.28 + (t.sub1 / 120) * 1.35, 0.28, 1.65);
      const h2 = THREE.MathUtils.clamp(0.28 + (t.sub2 / 120) * 1.35, 0.28, 1.65);
      const h3 = THREE.MathUtils.clamp(0.28 + (t.sub3 / 600) * 1.35, 0.28, 1.65);

      z1.mesh.scale.y = THREE.MathUtils.lerp(z1.mesh.scale.y, h1, 0.12);
      z1.mesh.position.y = 0.1 + z1.mesh.scale.y * 0.5;
      z1.mat.opacity = THREE.MathUtils.lerp(z1.mat.opacity, 0.22 + (h1 / 1.65) * 0.45, 0.12);
      z1.anchor.position.y = 0.35 + z1.mesh.scale.y;

      z2.mesh.scale.y = THREE.MathUtils.lerp(z2.mesh.scale.y, h2, 0.12);
      z2.mesh.position.y = 0.1 + z2.mesh.scale.y * 0.5;
      z2.mat.opacity = THREE.MathUtils.lerp(z2.mat.opacity, 0.22 + (h2 / 1.65) * 0.45, 0.12);
      z2.anchor.position.y = 0.35 + z2.mesh.scale.y;

      z3.mesh.scale.y = THREE.MathUtils.lerp(z3.mesh.scale.y, h3, 0.12);
      z3.mesh.position.y = 0.1 + z3.mesh.scale.y * 0.5;
      z3.mat.opacity = THREE.MathUtils.lerp(z3.mat.opacity, 0.22 + (h3 / 1.65) * 0.45, 0.12);
      z3.anchor.position.y = 0.35 + z3.mesh.scale.y;

      renderer.render(scene, camera);

      // Update projected HTML labels every 2 frames for silky performance
      frameCount += 1;
      if (frameCount % 2 === 0) {
        setLabels({
          s1: projectAnchor(z1.anchor),
          s2: projectAnchor(z2.anchor),
          s3: projectAnchor(z3.anchor),
          roof: projectAnchor(roofAnchor),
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
  }, []);

  if (webglError) {
    return (
      <div className="h-[340px] rounded-xl border border-[#1E2530] bg-[#12161C] flex flex-col items-center justify-center p-6 text-center">
        <p className="text-xs font-mono text-[#9CA3AF] mb-3">3D WebGL unavailable — 2D Load Telemetry</p>
        <div className="grid grid-cols-3 gap-3 w-full max-w-xs font-mono text-xs tabular-nums">
          <div className="p-2 rounded border border-amber-500/30 bg-amber-500/10">
            <div className="text-amber-400">Kitchen (S1)</div>
            <div>{sub1.toFixed(0)} Wh</div>
          </div>
          <div className="p-2 rounded border border-cyan-500/30 bg-cyan-500/10">
            <div className="text-cyan-400">Laundry (S2)</div>
            <div>{sub2.toFixed(0)} Wh</div>
          </div>
          <div className="p-2 rounded border border-emerald-500/30 bg-emerald-500/10">
            <div className="text-emerald-400">Heater/AC (S3)</div>
            <div>{sub3.toFixed(0)} Wh</div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="relative w-full h-[340px] sm:h-[380px] rounded-xl border border-[#1E2530] bg-[#0F1318] overflow-hidden">
      <div
        ref={mountRef}
        className="w-full h-full cursor-grab active:cursor-grabbing"
        title="Drag to orbit 3D house load model"
      />

      {/* Projected 3D->2D Zone Labels */}
      <div className="pointer-events-none absolute inset-0 font-mono text-[10px] tabular-nums">
        {labels.roof.visible && (
          <div
            style={{ left: labels.roof.x, top: labels.roof.y }}
            className="absolute -translate-x-1/2 -translate-y-1/2 px-2 py-0.5 rounded bg-[#0B0D10]/90 border border-[#2B3444] text-[#F3F4F6] whitespace-nowrap"
          >
            Total Load · <span className="text-amber-400 font-semibold">{activePower.toFixed(2)} kW</span>
          </div>
        )}
        {labels.s1.visible && (
          <div
            style={{ left: labels.s1.x, top: labels.s1.y }}
            className="absolute -translate-x-1/2 -translate-y-1/2 px-1.5 py-0.5 rounded bg-[#0B0D10]/85 border border-amber-500/40 text-amber-300 whitespace-nowrap"
          >
            S1 Kitchen · {sub1.toFixed(0)} Wh
          </div>
        )}
        {labels.s2.visible && (
          <div
            style={{ left: labels.s2.x, top: labels.s2.y }}
            className="absolute -translate-x-1/2 -translate-y-1/2 px-1.5 py-0.5 rounded bg-[#0B0D10]/85 border border-cyan-500/40 text-cyan-300 whitespace-nowrap"
          >
            S2 Laundry · {sub2.toFixed(0)} Wh
          </div>
        )}
        {labels.s3.visible && (
          <div
            style={{ left: labels.s3.x, top: labels.s3.y }}
            className="absolute -translate-x-1/2 -translate-y-1/2 px-1.5 py-0.5 rounded bg-[#0B0D10]/85 border border-emerald-500/40 text-emerald-300 whitespace-nowrap"
          >
            S3 Heater/AC · {sub3.toFixed(0)} Wh
          </div>
        )}
      </div>

      {/* Corner interaction hint */}
      <div className="pointer-events-none absolute bottom-2.5 left-3 text-[10px] font-mono text-[#6B7280]">
        DRAG TO ORBIT · 3 SUB-METERED ZONES (UCI 235)
      </div>
    </div>
  );
}
