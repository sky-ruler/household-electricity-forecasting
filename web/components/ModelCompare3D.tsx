"use client";

import { useEffect, useRef, useState } from "react";
import * as THREE from "three";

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
}

export function ModelCompare3D({ items, selectedIndex }: ModelCompare3DProps) {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const stateRef = useRef({ items, selectedIndex });
  const [webglError, setWebglError] = useState(false);

  useEffect(() => {
    stateRef.current = { items, selectedIndex };
  }, [items, selectedIndex]);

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

    const width = container.clientWidth || 560;
    const height = container.clientHeight || 320;
    renderer.setSize(width, height);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    container.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(36, width / height, 0.1, 100);
    camera.position.set(5.8, 4.3, 6.2);
    camera.lookAt(0, 0.7, 0);

    const grid = new THREE.GridHelper(10, 20, 0x263040, 0x161c24);
    grid.position.y = -0.01;
    scene.add(grid);

    const stage = new THREE.Group();
    scene.add(stage);

    const barGroups: Array<{
      r2Mesh: THREE.Mesh;
      r2Mat: THREE.MeshBasicMaterial;
      rmseMesh: THREE.Mesh;
      rmseMat: THREE.MeshBasicMaterial;
      maeMesh: THREE.Mesh;
      maeMat: THREE.MeshBasicMaterial;
      pedestal: THREE.LineSegments;
    }> = [];

    const spacing = 1.45;
    const startX = -((itemCount - 1) * spacing) / 2;

    const makeBar = (color: number, x: number, z: number) => {
      const geo = new THREE.BoxGeometry(0.32, 1.0, 0.32);
      const mat = new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 0.75 });
      const mesh = new THREE.Mesh(geo, mat);
      mesh.position.set(x, 0.5, z);
      mesh.add(
        new THREE.LineSegments(
          new THREE.EdgesGeometry(geo),
          new THREE.LineBasicMaterial({ color, transparent: true, opacity: 0.95 })
        )
      );
      stage.add(mesh);
      return { mesh, mat };
    };

    Array.from({ length: itemCount }).forEach((_, idx) => {
      const x = startX + idx * spacing;
      const r2 = makeBar(0x10b981, x, -0.55);   // Back: R2 (Emerald)
      const rmse = makeBar(0xf59e0b, x, 0.0);   // Middle: RMSE (Amber)
      const mae = makeBar(0x06b6d4, x, 0.55);   // Front: MAE (Cyan)

      const pedGeo = new THREE.EdgesGeometry(new THREE.BoxGeometry(0.9, 0.04, 1.8));
      const ped = new THREE.LineSegments(
        pedGeo,
        new THREE.LineBasicMaterial({ color: 0x374151, transparent: true, opacity: 0.65 })
      );
      ped.position.set(x, 0.02, 0);
      stage.add(ped);

      barGroups.push({
        r2Mesh: r2.mesh,
        r2Mat: r2.mat,
        rmseMesh: rmse.mesh,
        rmseMat: rmse.mat,
        maeMesh: mae.mesh,
        maeMat: mae.mat,
        pedestal: ped,
      });
    });

    let isDragging = false;
    let prevX = 0;
    let rotY = -0.35;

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
      const w = container.clientWidth || 560;
      const h = container.clientHeight || 320;
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
    });
    ro.observe(container);

    let rafId = 0;
    const animate = () => {
      rafId = requestAnimationFrame(animate);
      if (!isDragging) rotY += 0.002;
      stage.rotation.y = rotY;

      const { items: curItems, selectedIndex: sel } = stateRef.current;
      barGroups.forEach((g, i) => {
        const item = curItems[i];
        if (!item) return;
        const isSel = i === sel;
        const targetOp = isSel ? 0.92 : 0.28;

        const hR2 = THREE.MathUtils.clamp(item.R2 * 2.4, 0.2, 2.4);
        const hRmse = THREE.MathUtils.clamp(item.RMSE * 3.6, 0.2, 2.4);
        const hMae = THREE.MathUtils.clamp(item.MAE * 3.6, 0.2, 2.4);

        g.r2Mesh.scale.y = THREE.MathUtils.lerp(g.r2Mesh.scale.y, hR2, 0.14);
        g.r2Mesh.position.y = g.r2Mesh.scale.y * 0.5;
        g.r2Mat.opacity = THREE.MathUtils.lerp(g.r2Mat.opacity, targetOp, 0.14);

        g.rmseMesh.scale.y = THREE.MathUtils.lerp(g.rmseMesh.scale.y, hRmse, 0.14);
        g.rmseMesh.position.y = g.rmseMesh.scale.y * 0.5;
        g.rmseMat.opacity = THREE.MathUtils.lerp(g.rmseMat.opacity, targetOp, 0.14);

        g.maeMesh.scale.y = THREE.MathUtils.lerp(g.maeMesh.scale.y, hMae, 0.14);
        g.maeMesh.position.y = g.maeMesh.scale.y * 0.5;
        g.maeMat.opacity = THREE.MathUtils.lerp(g.maeMat.opacity, targetOp, 0.14);

        (g.pedestal.material as THREE.LineBasicMaterial).color.setHex(isSel ? 0xf59e0b : 0x374151);
      });

      renderer.render(scene, camera);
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

  if (webglError) {
    return (
      <div className="h-[300px] rounded-lg border border-[#1E2530] bg-[#0F1318] flex items-center justify-center text-xs font-mono text-[#9CA3AF]">
        3D WebGL unavailable — see metric summary beside this panel.
      </div>
    );
  }

  return (
    <div
      ref={mountRef}
      className="w-full h-[300px] sm:h-[330px] rounded-lg border border-[#1E2530] bg-[#0F1318] cursor-grab active:cursor-grabbing"
      title="Drag to rotate 3D model comparison"
    />
  );
}
