"use client";

import { useEffect, useRef, useState } from "react";
import * as THREE from "three";

interface HouseLoad3DProps {
  sub1: number;
  sub2: number;
  sub3: number;
  activePower: number;
}

export function HouseLoad3D({ sub1, sub2, sub3, activePower }: HouseLoad3DProps) {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const targetsRef = useRef({ sub1, sub2, sub3, activePower });
  const [webglError, setWebglError] = useState(false);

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

    const width = container.clientWidth || 420;
    const height = container.clientHeight || 340;
    renderer.setSize(width, height);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    container.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(38, width / height, 0.1, 100);
    camera.position.set(5.4, 4.2, 5.4);
    camera.lookAt(0, 0.6, 0);

    // Subtle ground telemetry grid
    const grid = new THREE.GridHelper(8, 16, 0x263040, 0x161c24);
    grid.position.y = -0.02;
    scene.add(grid);

    // House group (rotatable)
    const house = new THREE.Group();
    scene.add(house);

    // Outer architectural wireframe shell (base + pitched roof)
    const shellMat = new THREE.LineBasicMaterial({ color: 0x4b5563, transparent: true, opacity: 0.75 });
    const baseEdges = new THREE.EdgesGeometry(new THREE.BoxGeometry(3.4, 1.8, 2.6));
    const baseWire = new THREE.LineSegments(baseEdges, shellMat);
    baseWire.position.y = 0.9;
    house.add(baseWire);

    const roofGeo = new THREE.ConeGeometry(2.55, 1.25, 4);
    roofGeo.rotateY(Math.PI / 4);
    const roofWire = new THREE.LineSegments(new THREE.EdgesGeometry(roofGeo), shellMat);
    roofWire.position.y = 2.42;
    roofWire.scale.set(1.0, 1.0, 0.78);
    house.add(roofWire);

    // Helper to create a glowing sub-meter zone block
    const makeZone = (color: number, x: number, z: number) => {
      const geo = new THREE.BoxGeometry(0.88, 1.0, 1.9);
      const mat = new THREE.MeshBasicMaterial({
        color,
        transparent: true,
        opacity: 0.35,
      });
      const mesh = new THREE.Mesh(geo, mat);
      mesh.position.set(x, 0.5, z);
      const wire = new THREE.LineSegments(
        new THREE.EdgesGeometry(geo),
        new THREE.LineBasicMaterial({ color, transparent: true, opacity: 0.9 })
      );
      mesh.add(wire);
      house.add(mesh);
      return { mesh, mat };
    };

    // 3 real sub-metering zones from UCI ID 235
    const z1 = makeZone(0xf59e0b, -1.02, 0); // Sub_metering_1: Kitchen (Amber)
    const z2 = makeZone(0x06b6d4, 0.0, 0);   // Sub_metering_2: Laundry (Cyan)
    const z3 = makeZone(0x10b981, 1.02, 0);  // Sub_metering_3: Water Heater / AC (Emerald)

    // Pointer drag orbit
    let isDragging = false;
    let prevX = 0;
    let rotY = 0.35;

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
      const w = container.clientWidth || 420;
      const h = container.clientHeight || 340;
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
    });
    ro.observe(container);

    let rafId = 0;
    const animate = () => {
      rafId = requestAnimationFrame(animate);
      if (!isDragging) rotY += 0.003;
      house.rotation.y = rotY;

      const t = targetsRef.current;
      // Map Wh/h sub-meter values smoothly to bar heights [0.25 .. 1.65]
      const h1 = THREE.MathUtils.clamp(0.25 + (t.sub1 / 120) * 1.4, 0.25, 1.65);
      const h2 = THREE.MathUtils.clamp(0.25 + (t.sub2 / 120) * 1.4, 0.25, 1.65);
      const h3 = THREE.MathUtils.clamp(0.25 + (t.sub3 / 600) * 1.4, 0.25, 1.65);

      z1.mesh.scale.y = THREE.MathUtils.lerp(z1.mesh.scale.y, h1, 0.12);
      z1.mesh.position.y = z1.mesh.scale.y * 0.5;
      z1.mat.opacity = THREE.MathUtils.lerp(z1.mat.opacity, 0.2 + (h1 / 1.65) * 0.45, 0.12);

      z2.mesh.scale.y = THREE.MathUtils.lerp(z2.mesh.scale.y, h2, 0.12);
      z2.mesh.position.y = z2.mesh.scale.y * 0.5;
      z2.mat.opacity = THREE.MathUtils.lerp(z2.mat.opacity, 0.2 + (h2 / 1.65) * 0.45, 0.12);

      z3.mesh.scale.y = THREE.MathUtils.lerp(z3.mesh.scale.y, h3, 0.12);
      z3.mesh.position.y = z3.mesh.scale.y * 0.5;
      z3.mat.opacity = THREE.MathUtils.lerp(z3.mat.opacity, 0.2 + (h3 / 1.65) * 0.45, 0.12);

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
  }, []);

  if (webglError) {
    return (
      <div className="h-[320px] rounded-lg border border-[#1E2530] bg-[#12161C] flex flex-col items-center justify-center p-6 text-center">
        <p className="text-xs font-mono text-[#9CA3AF] mb-3">3D WebGL unavailable — 2D Load Telemetry</p>
        <div className="grid grid-cols-3 gap-3 w-full max-w-xs font-mono text-xs">
          <div className="p-2 rounded border border-amber-500/30 bg-amber-500/10">
            <div className="text-amber-400">Kitchen</div>
            <div>{sub1.toFixed(0)} Wh</div>
          </div>
          <div className="p-2 rounded border border-cyan-500/30 bg-cyan-500/10">
            <div className="text-cyan-400">Laundry</div>
            <div>{sub2.toFixed(0)} Wh</div>
          </div>
          <div className="p-2 rounded border border-emerald-500/30 bg-emerald-500/10">
            <div className="text-emerald-400">Heater/AC</div>
            <div>{sub3.toFixed(0)} Wh</div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div
      ref={mountRef}
      className="w-full h-[320px] sm:h-[360px] rounded-lg border border-[#1E2530] bg-[#0F1318] cursor-grab active:cursor-grabbing"
      title="Drag to rotate 3D house load model"
    />
  );
}
