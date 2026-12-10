"use client";

import { useEffect, useRef, useState } from "react";
import * as THREE from "three";
import { Pause, Play, RotateCcw } from "lucide-react";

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

const DEFAULT_YAW = 0.52;
const DEFAULT_PITCH = 0.04;

export function HouseLoad3D({ sub1, sub2, sub3, activePower }: HouseLoad3DProps) {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const targetsRef = useRef({ sub1, sub2, sub3, activePower });
  const autoRotateRef = useRef(false);
  const resetFlagRef = useRef(false);

  const [autoRotate, setAutoRotate] = useState(false);
  const [webglError, setWebglError] = useState(false);
  const [labels, setLabels] = useState<Record<"s1" | "s2" | "s3" | "roof" | "meter", LabelPos>>({
    s1: { x: 0, y: 0, visible: false },
    s2: { x: 0, y: 0, visible: false },
    s3: { x: 0, y: 0, visible: false },
    roof: { x: 0, y: 0, visible: false },
    meter: { x: 0, y: 0, visible: false },
  });

  useEffect(() => {
    targetsRef.current = { sub1, sub2, sub3, activePower };
  }, [sub1, sub2, sub3, activePower]);

  useEffect(() => {
    autoRotateRef.current = autoRotate;
  }, [autoRotate]);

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
    let height = container.clientHeight || 380;
    renderer.setSize(width, height);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    container.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(35, width / height, 0.1, 100);
    camera.position.set(5.9, 4.1, 5.9);
    camera.lookAt(0, 1.05, 0);

    const grid = new THREE.GridHelper(9, 18, 0x263040, 0x161c24);
    grid.position.y = -0.02;
    scene.add(grid);

    const house = new THREE.Group();
    scene.add(house);

    // Foundation slab with subtle bevel rim
    const slabGeo = new THREE.BoxGeometry(4.0, 0.12, 3.0);
    const slab = new THREE.Mesh(
      slabGeo,
      new THREE.MeshBasicMaterial({ color: 0x151a22, transparent: true, opacity: 0.9 })
    );
    slab.position.y = 0.06;
    slab.add(new THREE.LineSegments(new THREE.EdgesGeometry(slabGeo), new THREE.LineBasicMaterial({ color: 0x374151 })));
    house.add(slab);

    // Main architectural house frame
    const frameGeo = new THREE.BoxGeometry(3.6, 1.9, 2.65);
    const frameWire = new THREE.LineSegments(
      new THREE.EdgesGeometry(frameGeo),
      new THREE.LineBasicMaterial({ color: 0x6b7280, transparent: true, opacity: 0.68 })
    );
    frameWire.position.y = 1.07;
    house.add(frameWire);

    // Architectural doorway + front window cutouts for instant house readability
    const doorWire = new THREE.LineSegments(
      new THREE.EdgesGeometry(new THREE.BoxGeometry(0.48, 0.95, 0.05)),
      new THREE.LineBasicMaterial({ color: 0x9ca3af, transparent: true, opacity: 0.65 })
    );
    doorWire.position.set(-0.65, 0.6, 1.33);
    house.add(doorWire);

    const winWire = new THREE.LineSegments(
      new THREE.EdgesGeometry(new THREE.BoxGeometry(0.75, 0.55, 0.05)),
      new THREE.LineBasicMaterial({ color: 0x06b6d4, transparent: true, opacity: 0.45 })
    );
    winWire.position.set(0.65, 1.15, 1.33);
    house.add(winWire);

    // Room dividers
    [-0.6, 0.6].forEach((px) => {
      const divWire = new THREE.LineSegments(
        new THREE.EdgesGeometry(new THREE.BoxGeometry(0.02, 1.8, 2.45)),
        new THREE.LineBasicMaterial({ color: 0x2b3444, transparent: true, opacity: 0.6 })
      );
      divWire.position.set(px, 1.02, 0);
      house.add(divWire);
    });

    // Pitched architectural roof + ridge glow + solar panel grid wireframe
    const roofGeo = new THREE.ConeGeometry(2.8, 1.3, 4);
    roofGeo.rotateY(Math.PI / 4);
    const roofMesh = new THREE.Mesh(
      roofGeo,
      new THREE.MeshBasicMaterial({ color: 0x11161f, transparent: true, opacity: 0.25 })
    );
    roofMesh.position.y = 2.67;
    roofMesh.scale.set(1.02, 1.0, 0.79);
    roofMesh.add(
      new THREE.LineSegments(
        new THREE.EdgesGeometry(roofGeo),
        new THREE.LineBasicMaterial({ color: 0x9ca3af, transparent: true, opacity: 0.78 })
      )
    );
    house.add(roofMesh);

    // Exterior Smart Meter + glowing status ring on right wall
    const meterPos = new THREE.Vector3(1.88, 1.05, 0.62);
    const meterGeo = new THREE.BoxGeometry(0.16, 0.48, 0.38);
    const meterMesh = new THREE.Mesh(
      meterGeo,
      new THREE.MeshBasicMaterial({ color: 0xf59e0b, transparent: true, opacity: 0.45 })
    );
    meterMesh.position.copy(meterPos);
    meterMesh.add(
      new THREE.LineSegments(
        new THREE.EdgesGeometry(meterGeo),
        new THREE.LineBasicMaterial({ color: 0xf59e0b })
      )
    );
    house.add(meterMesh);

    const meterAnchor = new THREE.Object3D();
    meterAnchor.position.set(2.05, 1.38, 0.62);
    house.add(meterAnchor);

    // Helper for the 3 glowing internal sub-meter zones + power feed conduits + pulse beads
    const makeZone = (color: number, x: number, zPulseOffset: number) => {
      const geo = new THREE.BoxGeometry(0.84, 1.0, 2.05);
      const mat = new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 0.28 });
      const mesh = new THREE.Mesh(geo, mat);
      mesh.position.set(x, 0.62, 0);
      mesh.add(
        new THREE.LineSegments(
          new THREE.EdgesGeometry(geo),
          new THREE.LineBasicMaterial({ color, transparent: true, opacity: 0.95 })
        )
      );
      house.add(mesh);

      // Glowing cap ring on top of each load column
      const capGeo = new THREE.EdgesGeometry(new THREE.BoxGeometry(0.88, 0.04, 2.09));
      const cap = new THREE.LineSegments(
        capGeo,
        new THREE.LineBasicMaterial({ color, transparent: true, opacity: 0.95 })
      );
      house.add(cap);

      // Power feed conduit path from exterior Smart Meter -> zone base
      const curve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(meterPos.x - 0.08, meterPos.y - 0.15, meterPos.z),
        new THREE.Vector3(1.6, 0.22, meterPos.z),
        new THREE.Vector3(x, 0.22, zPulseOffset),
      ]);
      const conduitGeo = new THREE.TubeGeometry(curve, 18, 0.018, 6, false);
      const conduit = new THREE.Mesh(
        conduitGeo,
        new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 0.45 })
      );
      house.add(conduit);

      // Animated energy pulse bead traveling along conduit
      const pulse = new THREE.Mesh(
        new THREE.SphereGeometry(0.052, 10, 10),
        new THREE.MeshBasicMaterial({ color })
      );
      house.add(pulse);

      const anchor = new THREE.Object3D();
      anchor.position.set(x, 1.5, zPulseOffset * 0.4);
      house.add(anchor);

      return { mesh, mat, cap, curve, pulse, anchor };
    };

    const z1 = makeZone(0xf59e0b, -1.1, -0.35); // Sub_metering_1: Kitchen
    const z2 = makeZone(0x06b6d4, 0.0, 0.0);    // Sub_metering_2: Laundry
    const z3 = makeZone(0x10b981, 1.1, 0.35);   // Sub_metering_3: Heater/AC

    const roofAnchor = new THREE.Object3D();
    roofAnchor.position.set(0, 3.45, 0);
    house.add(roofAnchor);

    // Orbit state (starts stationary at clean 3/4 view so observation is effortless)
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
      width = container.clientWidth || 460;
      height = container.clientHeight || 380;
      camera.aspect = width / height;
      camera.updateProjectionMatrix();
      renderer.setSize(width, height);
    });
    ro.observe(container);

    const projVec = new THREE.Vector3();
    const projectAnchor = (obj: THREE.Object3D): LabelPos => {
      obj.getWorldPosition(projVec);
      projVec.project(camera);
      return {
        x: Math.max(54, Math.min(width - 54, (projVec.x * 0.5 + 0.5) * width)),
        y: Math.max(24, Math.min(height - 24, (-projVec.y * 0.5 + 0.5) * height)),
        visible: projVec.z < 1,
      };
    };

    let rafId = 0;
    let frameCount = 0;
    let clockT = 0;
    const animate = () => {
      rafId = requestAnimationFrame(animate);
      clockT += 0.016;

      if (resetFlagRef.current) {
        rotY = DEFAULT_YAW;
        rotX = DEFAULT_PITCH;
        resetFlagRef.current = false;
      } else if (autoRotateRef.current && !isDragging) {
        rotY += 0.003;
      }

      house.rotation.y = rotY;
      house.rotation.x = rotX;
      house.updateMatrixWorld();

      const t = targetsRef.current;
      const h1 = THREE.MathUtils.clamp(0.28 + (t.sub1 / 120) * 1.38, 0.28, 1.66);
      const h2 = THREE.MathUtils.clamp(0.28 + (t.sub2 / 120) * 1.38, 0.28, 1.66);
      const h3 = THREE.MathUtils.clamp(0.28 + (t.sub3 / 600) * 1.38, 0.28, 1.66);

      const updateZone = (
        z: typeof z1,
        targetH: number,
        loadNorm: number,
        phaseOffset: number
      ) => {
        z.mesh.scale.y = THREE.MathUtils.lerp(z.mesh.scale.y, targetH, 0.12);
        z.mesh.position.y = 0.12 + z.mesh.scale.y * 0.5;
        z.cap.position.set(z.mesh.position.x, 0.12 + z.mesh.scale.y, 0);
        z.mat.opacity = THREE.MathUtils.lerp(z.mat.opacity, 0.2 + (targetH / 1.66) * 0.45, 0.12);
        z.anchor.position.y = 0.36 + z.mesh.scale.y;

        const speed = 0.25 + loadNorm * 0.65;
        const u = (clockT * speed + phaseOffset) % 1;
        z.curve.getPointAt(u, z.pulse.position);
      };

      updateZone(z1, h1, THREE.MathUtils.clamp(t.sub1 / 120, 0, 1), 0.0);
      updateZone(z2, h2, THREE.MathUtils.clamp(t.sub2 / 120, 0, 1), 0.33);
      updateZone(z3, h3, THREE.MathUtils.clamp(t.sub3 / 600, 0, 1), 0.66);

      renderer.render(scene, camera);

      frameCount += 1;
      if (frameCount % 2 === 0) {
        setLabels({
          s1: projectAnchor(z1.anchor),
          s2: projectAnchor(z2.anchor),
          s3: projectAnchor(z3.anchor),
          roof: projectAnchor(roofAnchor),
          meter: projectAnchor(meterAnchor),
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
      <div className="h-[360px] rounded-xl border border-[#1E2530] bg-[#12161C] flex flex-col items-center justify-center p-6 text-center">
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
    <div className="relative w-full h-[350px] sm:h-[390px] rounded-xl border border-[#1E2530] bg-[#0F1318] overflow-hidden">
      <div
        ref={mountRef}
        className="w-full h-full cursor-grab active:cursor-grabbing"
        title="Drag in any direction to inspect 3D smart-home sub-meters"
      />

      {/* Top-right Orbit Controls (Paused by default for easy reading) */}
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

      {/* Projected 3D->2D Zone Labels */}
      <div className="pointer-events-none absolute inset-0 font-mono text-[10px] tabular-nums">
        {labels.roof.visible && (
          <div
            style={{ left: labels.roof.x, top: labels.roof.y }}
            className="absolute -translate-x-1/2 -translate-y-1/2 px-2 py-0.5 rounded bg-[#0B0D10]/92 border border-[#2B3444] text-[#F3F4F6] whitespace-nowrap"
          >
            Total Load · <span className="text-amber-400 font-semibold">{activePower.toFixed(2)} kW</span>
          </div>
        )}
        {labels.meter.visible && (
          <div
            style={{ left: labels.meter.x, top: labels.meter.y }}
            className="absolute -translate-x-1/2 -translate-y-1/2 px-1.5 py-0.5 rounded bg-[#0B0D10]/85 border border-amber-500/35 text-amber-200 whitespace-nowrap"
          >
            Main Meter
          </div>
        )}
        {labels.s1.visible && (
          <div
            style={{ left: labels.s1.x, top: labels.s1.y }}
            className="absolute -translate-x-1/2 -translate-y-1/2 px-1.5 py-0.5 rounded bg-[#0B0D10]/90 border border-amber-500/45 text-amber-300 whitespace-nowrap"
          >
            S1 Kitchen · {sub1.toFixed(0)} Wh
          </div>
        )}
        {labels.s2.visible && (
          <div
            style={{ left: labels.s2.x, top: labels.s2.y }}
            className="absolute -translate-x-1/2 -translate-y-1/2 px-1.5 py-0.5 rounded bg-[#0B0D10]/90 border border-cyan-500/45 text-cyan-300 whitespace-nowrap"
          >
            S2 Laundry · {sub2.toFixed(0)} Wh
          </div>
        )}
        {labels.s3.visible && (
          <div
            style={{ left: labels.s3.x, top: labels.s3.y }}
            className="absolute -translate-x-1/2 -translate-y-1/2 px-1.5 py-0.5 rounded bg-[#0B0D10]/90 border border-emerald-500/45 text-emerald-300 whitespace-nowrap"
          >
            S3 Heater/AC · {sub3.toFixed(0)} Wh
          </div>
        )}
      </div>

      <div className="pointer-events-none absolute bottom-2.5 left-3 text-[10px] font-mono text-[#9CA3AF]">
        DRAG TO INSPECT · PULSES SHOW LIVE SUB-METER FLOW
      </div>
    </div>
  );
}
