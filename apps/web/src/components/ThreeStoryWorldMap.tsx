import { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { ARENA_LOCATIONS, type ArenaLocationId } from '@yugioh/shared';
import { useSettingsStore } from '../stores/settingsStore';

export interface StoryMapPin {
  id: string;
  label: string;
  sublabel?: string;
  avatarUrl?: string;
  locationId: ArenaLocationId;
  isTutorial?: boolean;
  isBoss?: boolean;
  cleared: boolean;
}

interface ThreeStoryWorldMapProps {
  chapterId: string;
  accentColor: string;
  pins: StoryMapPin[];
  selectedPinId: string;
  onSelectPin: (pinId: string, isAlreadySelected: boolean) => void;
}

interface ProjectedPin {
  id: string;
  x: number;
  y: number;
  visible: boolean;
}

/**
 * Interactive Three.js 3D Anime Story World Map!
 * Renders an actual 3D miniature world diorama per chapter:
 * - Duelist Kingdom: 3D Island, Ocean, SS Duelist Ship, Pine Forest, Ocean Cliff, Labyrinth Ruins & Pegasus's Castle
 * - Battle City: 3D Domino City Streets, Neon Skyscrapers, KaibaCorp Tower, Floating Battle City Blimp & Ancient Tomb
 * - Duel Academy: 3D Volcanic Island, Slifer/Ra/Obelisk Dorms & Central Academy Dome
 * - Neo Domino / Heartland / Maiami / VRAINS / Goha: Futuristic 3D Cityscape & Highway Bridges
 *
 * Smoothly flies the 3D camera toward the selected location landmark!
 */
export function ThreeStoryWorldMap({
  chapterId,
  accentColor,
  pins,
  selectedPinId,
  onSelectPin,
}: ThreeStoryWorldMapProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const graphicsQuality = useSettingsStore((s) => s.graphicsQuality);
  const selectedIdx = Math.max(
    0,
    pins.findIndex((p) => p.id === selectedPinId),
  );
  const selectedIdxRef = useRef(selectedIdx);
  selectedIdxRef.current = selectedIdx;

  const dragYawRef = useRef(0);
  const pointerDownRef = useRef<{ x: number; yaw: number } | null>(null);

  const [projected, setProjected] = useState<ProjectedPin[]>([]);
  const pinKey = pins.map((p) => `${p.id}_${p.locationId}`).join('|');

  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;

    const width = Math.max(1, el.clientWidth);
    const height = Math.max(1, el.clientHeight);
    const isEco = graphicsQuality === 'eco';

    const scene = new THREE.Scene();
    scene.fog = new THREE.FogExp2(0x060b18, 0.036);

    const camera = new THREE.PerspectiveCamera(42, width / height, 0.1, 100);
    camera.position.set(0, 6.2, 10.5);

    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({
        antialias: !isEco,
        alpha: true,
        powerPreference: isEco ? 'low-power' : 'high-performance',
      });
    } catch {
      return;
    }

    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, isEco ? 1 : 1.5));
    renderer.setSize(width, height);
    el.innerHTML = '';
    el.appendChild(renderer.domElement);

    const accentNum = parseInt(accentColor.replace('#', ''), 16) || 0xf59e0b;

    // Lighting
    scene.add(new THREE.AmbientLight(0xb8c7e0, 0.85));
    const sun = new THREE.DirectionalLight(0xfff5db, 1.5);
    sun.position.set(8, 12, 6);
    scene.add(sun);
    const rimLight = new THREE.PointLight(accentNum, 3.2, 26);
    rimLight.position.set(0, 4.5, 2);
    scene.add(rimLight);

    const worldGroup = new THREE.Group();
    scene.add(worldGroup);

    // Compute 3D landmark positions along an epic winding anime journey across the 3D terrain!
    const count = Math.max(1, pins.length);
    const pinPositions: THREE.Vector3[] = pins.map((_, i) => {
      const t = count === 1 ? 0.5 : i / (count - 1);
      const x = -5.4 + t * 10.8;
      const z = Math.sin(t * Math.PI * 1.65) * 2.1;
      const y = 0.55 + (i === count - 1 ? 0.75 : (i % 2) * 0.25);
      return new THREE.Vector3(x, y, z);
    });

    // === PROCEDURAL 3D WORLD DIORAMA BY CHAPTER ===
    const animatedProps: ((t: number) => void)[] = [];

    if (chapterId === 'duelist_kingdom') {
      // Shimmering Ocean Base
      const ocean = new THREE.Mesh(
        new THREE.PlaneGeometry(34, 24),
        new THREE.MeshStandardMaterial({
          color: 0x0c4a6e,
          roughness: 0.25,
          metalness: 0.55,
        }),
      );
      ocean.rotation.x = -Math.PI / 2;
      ocean.position.y = -0.22;
      worldGroup.add(ocean);

      // Emerald Island Terrain
      const island = new THREE.Mesh(
        new THREE.CylinderGeometry(6.8, 7.8, 0.55, 28),
        new THREE.MeshStandardMaterial({
          color: 0x14532d,
          roughness: 0.9,
          metalness: 0.05,
        }),
      );
      island.scale.set(1.25, 1, 0.72);
      island.position.set(0.6, 0.0, 0);
      worldGroup.add(island);

      // SS Duelist Ship near Start
      const ship = new THREE.Group();
      const hull = new THREE.Mesh(
        new THREE.BoxGeometry(1.4, 0.35, 0.55),
        new THREE.MeshStandardMaterial({ color: 0xe2e8f0, roughness: 0.5 }),
      );
      const cabin = new THREE.Mesh(
        new THREE.BoxGeometry(0.65, 0.35, 0.38),
        new THREE.MeshStandardMaterial({ color: 0x38bdf8, roughness: 0.4 }),
      );
      cabin.position.y = 0.28;
      ship.add(hull, cabin);
      ship.position.set(-5.6, 0.05, 1.4);
      worldGroup.add(ship);
      animatedProps.push((t) => {
        ship.position.y = 0.05 + Math.sin(t * 2.1) * 0.06;
        ship.rotation.z = Math.sin(t * 1.7) * 0.04;
      });

      // Pine Forest Cluster (Duelist Kingdom Forest)
      const trunkMat = new THREE.MeshStandardMaterial({ color: 0x5c3a21 });
      const leafMat = new THREE.MeshStandardMaterial({ color: 0x15803d });
      const treeSpots = [
        [-3.4, 1.2], [-2.7, 2.0], [-2.2, 0.8], [-3.8, -0.4],
        [-1.6, 1.8], [-2.9, -1.2], [-1.1, -1.8],
      ];
      for (const [tx, tz] of treeSpots) {
        const tree = new THREE.Group();
        const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.1, 0.45, 6), trunkMat);
        trunk.position.y = 0.22;
        const cone1 = new THREE.Mesh(new THREE.ConeGeometry(0.36, 0.78, 7), leafMat);
        cone1.position.y = 0.68;
        const cone2 = new THREE.Mesh(new THREE.ConeGeometry(0.26, 0.6, 7), leafMat);
        cone2.position.y = 1.02;
        tree.add(trunk, cone1, cone2);
        tree.position.set(tx, 0.25, tz);
        worldGroup.add(tree);
      }

      // Labyrinth Stone Walls in mid-island
      const wallMat = new THREE.MeshStandardMaterial({ color: 0x64748b, roughness: 0.85 });
      for (let w = 0; w < 3; w++) {
        const wall = new THREE.Mesh(new THREE.BoxGeometry(0.95, 0.7, 0.16), wallMat);
        wall.position.set(0.5 + (w - 1) * 0.6, 0.55, -1.5 + (w % 2) * 0.55);
        worldGroup.add(wall);
      }

      // Pegasus's Gothic Castle on the High Cliff (Right / Boss!)
      const castle = new THREE.Group();
      const cliff = new THREE.Mesh(
        new THREE.CylinderGeometry(1.7, 2.2, 1.0, 10),
        new THREE.MeshStandardMaterial({ color: 0x475569, roughness: 0.9 }),
      );
      cliff.position.y = 0.45;
      castle.add(cliff);
      const keep = new THREE.Mesh(
        new THREE.BoxGeometry(1.5, 1.35, 1.25),
        new THREE.MeshStandardMaterial({ color: 0xcbd5e1, roughness: 0.6 }),
      );
      keep.position.y = 1.45;
      castle.add(keep);
      const towerMat = new THREE.MeshStandardMaterial({ color: 0x94a3b8 });
      const roofMat = new THREE.MeshStandardMaterial({ color: 0x9f1239 });
      for (const [cx, cz] of [[-0.7, -0.55], [0.7, -0.55], [-0.7, 0.55], [0.7, 0.55]]) {
        const tw = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.26, 1.8, 8), towerMat);
        tw.position.set(cx, 1.7, cz);
        const rf = new THREE.Mesh(new THREE.ConeGeometry(0.32, 0.65, 8), roofMat);
        rf.position.set(cx, 2.9, cz);
        castle.add(tw, rf);
      }
      castle.position.set(5.3, 0.1, -0.4);
      worldGroup.add(castle);
    } else if (chapterId === 'battle_city') {
      // Dark Domino City Asphalt & Neon Street Grid
      const ground = new THREE.Mesh(
        new THREE.PlaneGeometry(34, 24),
        new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.7 }),
      );
      ground.rotation.x = -Math.PI / 2;
      ground.position.y = -0.05;
      worldGroup.add(ground);

      const cityGrid = new THREE.GridHelper(24, 24, 0x0ea5e9, 0x1e293b);
      cityGrid.position.y = -0.02;
      worldGroup.add(cityGrid);

      // Domino City Skyscrapers along Streets
      const bldgMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.45, metalness: 0.4 });
      const neonMat = new THREE.MeshBasicMaterial({ color: 0x38bdf8 });
      const bldgs: [number, number, number, number, number][] = [
        [-5.2, -2.6, 1.1, 2.4, 1.1],
        [-3.4, -2.8, 1.2, 3.2, 1.0],
        [-1.4, -3.0, 1.4, 2.6, 1.2],
        [1.2, -2.8, 1.2, 3.5, 1.1],
        [3.6, -2.9, 1.3, 2.8, 1.2],
        [-4.2, 2.8, 1.0, 1.8, 1.0],
        [0.4, 2.9, 1.1, 2.1, 1.0],
        [4.0, 2.7, 1.2, 2.2, 1.0],
      ];
      for (const [bx, bz, bw, bh, bd] of bldgs) {
        const b = new THREE.Mesh(new THREE.BoxGeometry(bw, bh, bd), bldgMat);
        b.position.set(bx, bh / 2, bz);
        worldGroup.add(b);
        const strip = new THREE.Mesh(new THREE.BoxGeometry(bw + 0.04, 0.08, bd + 0.04), neonMat);
        strip.position.set(bx, bh - 0.12, bz);
        worldGroup.add(strip);
      }

      // KaibaCorp Tower (Iconic Spire)
      const kcTower = new THREE.Mesh(
        new THREE.CylinderGeometry(0.42, 0.72, 4.4, 6),
        new THREE.MeshStandardMaterial({ color: 0x0284c7, metalness: 0.6, roughness: 0.25 }),
      );
      kcTower.position.set(5.4, 2.1, -1.6);
      worldGroup.add(kcTower);

      // Hovering Battle City Blimp overhead!
      const blimp = new THREE.Group();
      const blimpBody = new THREE.Mesh(
        new THREE.SphereGeometry(0.95, 18, 12),
        new THREE.MeshStandardMaterial({ color: 0xe2e8f0, metalness: 0.5, roughness: 0.3 }),
      );
      blimpBody.scale.set(2.1, 0.78, 0.85);
      const blimpBand = new THREE.Mesh(
        new THREE.TorusGeometry(0.75, 0.08, 8, 24),
        new THREE.MeshBasicMaterial({ color: 0xf59e0b }),
      );
      blimpBand.rotation.y = Math.PI / 2;
      blimp.add(blimpBody, blimpBand);
      blimp.position.set(2.6, 3.6, -0.6);
      worldGroup.add(blimp);
      animatedProps.push((t) => {
        blimp.position.y = 3.6 + Math.sin(t * 1.4) * 0.22;
        blimp.position.x = 2.6 + Math.cos(t * 0.55) * 0.65;
      });

      // Ancient Egyptian Tomb Pyramid on far right
      const pyramid = new THREE.Mesh(
        new THREE.ConeGeometry(1.3, 1.8, 4),
        new THREE.MeshStandardMaterial({ color: 0xd97706, roughness: 0.75 }),
      );
      pyramid.rotation.y = Math.PI / 4;
      pyramid.position.set(5.5, 0.9, 1.8);
      worldGroup.add(pyramid);
    } else if (chapterId === 'gx_academy') {
      // Volcanic Academy Island + 3 Dorms + Central Dome
      const sea = new THREE.Mesh(
        new THREE.PlaneGeometry(34, 24),
        new THREE.MeshStandardMaterial({ color: 0x0369a1, roughness: 0.3, metalness: 0.4 }),
      );
      sea.rotation.x = -Math.PI / 2;
      sea.position.y = -0.2;
      worldGroup.add(sea);

      const isl = new THREE.Mesh(
        new THREE.CylinderGeometry(6.8, 7.6, 0.5, 24),
        new THREE.MeshStandardMaterial({ color: 0x166534, roughness: 0.85 }),
      );
      isl.scale.set(1.2, 1, 0.72);
      worldGroup.add(isl);

      const volcano = new THREE.Mesh(
        new THREE.ConeGeometry(2.0, 2.8, 12),
        new THREE.MeshStandardMaterial({ color: 0x451a03, roughness: 0.95 }),
      );
      volcano.position.set(-2.5, 1.4, -2.2);
      worldGroup.add(volcano);

      const dome = new THREE.Mesh(
        new THREE.SphereGeometry(1.5, 20, 12, 0, Math.PI * 2, 0, Math.PI / 2),
        new THREE.MeshStandardMaterial({ color: 0xf8fafc, metalness: 0.3, roughness: 0.4 }),
      );
      dome.position.set(1.2, 0.25, -0.5);
      worldGroup.add(dome);

      // Slifer Red, Ra Yellow, Obelisk Blue Dorms
      const dormColors = [0xef4444, 0xeab308, 0x2563eb];
      const dormPos = [[-4.2, 1.2], [0.2, 2.2], [4.5, -0.4]];
      dormPos.forEach(([dx, dz], idx) => {
        const d = new THREE.Mesh(
          new THREE.BoxGeometry(1.2, 0.9, 0.9),
          new THREE.MeshStandardMaterial({ color: dormColors[idx], roughness: 0.5 }),
        );
        d.position.set(dx, 0.65, dz);
        worldGroup.add(d);
      });
    } else {
      // Futuristic Cityscape + Glowing Duel Highway / Cyber Rings (5D's, ZEXAL, ARC-V, VRAINS, RUSH)
      const floor = new THREE.Mesh(
        new THREE.PlaneGeometry(34, 24),
        new THREE.MeshStandardMaterial({ color: 0x090d1f, roughness: 0.6 }),
      );
      floor.rotation.x = -Math.PI / 2;
      floor.position.y = -0.05;
      worldGroup.add(floor);

      const grid = new THREE.GridHelper(26, 26, accentNum, 0x1e293b);
      worldGroup.add(grid);

      // Cyber Towers & Glowing Ring Gate
      const towerMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, metalness: 0.55, roughness: 0.3 });
      for (let i = -4; i <= 4; i++) {
        const h = 1.6 + ((i * 7 + 13) % 4) * 0.65;
        const tw = new THREE.Mesh(new THREE.BoxGeometry(0.95, h, 0.95), towerMat);
        tw.position.set(i * 1.45, h / 2, -2.7);
        worldGroup.add(tw);
      }

      const gate = new THREE.Mesh(
        new THREE.TorusGeometry(2.1, 0.09, 10, 48),
        new THREE.MeshBasicMaterial({ color: accentNum }),
      );
      gate.position.set(0, 2.2, -1.2);
      worldGroup.add(gate);
      animatedProps.push((t) => {
        gate.rotation.z = t * 0.65;
      });
    }

    // === GLOWING WINDING JOURNEY ROAD BETWEEN STAGE LANDMARKS ===
    if (pinPositions.length >= 2) {
      const curve = new THREE.CatmullRomCurve3(pinPositions);
      const tube = new THREE.Mesh(
        new THREE.TubeGeometry(curve, 48, 0.075, 8, false),
        new THREE.MeshBasicMaterial({
          color: 0xfbbf24,
          transparent: true,
          opacity: 0.85,
        }),
      );
      worldGroup.add(tube);
    }

    // === 3D GLOWING BEACON PEDESTALS AT EACH STAGE NODE ===
    const beaconRings: THREE.Mesh[] = [];
    pinPositions.forEach((pos, idx) => {
      const pin = pins[idx];
      const color = pin.cleared ? 0x34d399 : pin.isBoss ? 0xf43f5e : accentNum;
      const ring = new THREE.Mesh(
        new THREE.TorusGeometry(0.42, 0.05, 8, 24),
        new THREE.MeshBasicMaterial({ color }),
      );
      ring.rotation.x = Math.PI / 2;
      ring.position.set(pos.x, pos.y - 0.25, pos.z);
      worldGroup.add(ring);
      beaconRings.push(ring);

      const beam = new THREE.Mesh(
        new THREE.CylinderGeometry(0.12, 0.32, 1.3, 12, 1, true),
        new THREE.MeshBasicMaterial({
          color,
          transparent: true,
          opacity: 0.18,
          side: THREE.DoubleSide,
          depthWrite: false,
        }),
      );
      beam.position.set(pos.x, pos.y + 0.35, pos.z);
      worldGroup.add(beam);
    });

    // Ambient floating dust / fireflies
    const spCount = isEco ? 16 : 36;
    const spArr = new Float32Array(spCount * 3);
    for (let i = 0; i < spCount; i++) {
      spArr[i * 3] = (Math.random() - 0.5) * 14;
      spArr[i * 3 + 1] = 0.4 + Math.random() * 4.5;
      spArr[i * 3 + 2] = (Math.random() - 0.5) * 8;
    }
    const spGeo = new THREE.BufferGeometry();
    spGeo.setAttribute('position', new THREE.BufferAttribute(spArr, 3));
    const spMat = new THREE.PointsMaterial({
      color: accentNum,
      size: 0.1,
      transparent: true,
      opacity: 0.72,
    });
    const sparks = new THREE.Points(spGeo, spMat);
    worldGroup.add(sparks);

    const ro = new ResizeObserver(() => {
      if (!el) return;
      const w = Math.max(1, el.clientWidth);
      const h = Math.max(1, el.clientHeight);
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
    });
    ro.observe(el);

    const clock = new THREE.Clock();
    const lookTarget = new THREE.Vector3(0, 0.6, 0);
    const desiredLook = new THREE.Vector3();
    const desiredCam = new THREE.Vector3();
    const projVec = new THREE.Vector3();
    let rafId = 0;
    let frame = 0;

    const animate = () => {
      rafId = requestAnimationFrame(animate);
      const t = clock.getElapsedTime();
      const idx = Math.min(pinPositions.length - 1, Math.max(0, selectedIdxRef.current));
      const focusPos = pinPositions[idx] ?? new THREE.Vector3(0, 0.6, 0);

      // Smoothly fly camera to frame both the map & the selected landmark!
      const yaw = dragYawRef.current + Math.sin(t * 0.25) * 0.08;
      desiredLook.set(focusPos.x * 0.48, 0.7, focusPos.z * 0.35);
      desiredCam.set(
        desiredLook.x + Math.sin(yaw) * 8.6,
        5.5,
        desiredLook.z + Math.cos(yaw) * 8.6,
      );

      camera.position.lerp(desiredCam, 0.07);
      lookTarget.lerp(desiredLook, 0.08);
      camera.lookAt(lookTarget);

      beaconRings.forEach((ring, i) => {
        const isSel = i === idx;
        ring.rotation.z = t * (isSel ? 2.4 : 0.8);
        const s = isSel ? 1.25 + Math.sin(t * 5) * 0.14 : 0.9;
        ring.scale.setScalar(s);
      });

      for (const fn of animatedProps) fn(t);
      renderer.render(scene, camera);

      // Update projected 2D overlay positions every 2 frames for crisp 60fps pin tracking
      frame++;
      if (frame % 2 === 0 && el) {
        const w = el.clientWidth;
        const h = el.clientHeight;
        const nextProj: ProjectedPin[] = pinPositions.map((p, i) => {
          projVec.copy(p);
          projVec.y += 0.65;
          projVec.project(camera);
          const x = (projVec.x * 0.5 + 0.5) * w;
          const y = (-projVec.y * 0.5 + 0.5) * h;
          return {
            id: pins[i].id,
            x: Math.max(24, Math.min(w - 24, x)),
            y: Math.max(26, Math.min(h - 24, y)),
            visible: projVec.z < 1,
          };
        });
        setProjected(nextProj);
      }
    };
    animate();

    return () => {
      cancelAnimationFrame(rafId);
      ro.disconnect();
      spGeo.dispose();
      spMat.dispose();
      renderer.dispose();
    };
  }, [chapterId, accentColor, pinKey, graphicsQuality]);

  const activePin = pins[selectedIdx] ?? pins[0];
  const activeLoc = activePin ? ARENA_LOCATIONS[activePin.locationId] : null;

  return (
    <div
      className="relative h-44 sm:h-52 w-full overflow-hidden select-none touch-pan-y bg-slate-950"
      onPointerDown={(e) => {
        pointerDownRef.current = { x: e.clientX, yaw: dragYawRef.current };
      }}
      onPointerMove={(e) => {
        if (!pointerDownRef.current) return;
        const dx = e.clientX - pointerDownRef.current.x;
        dragYawRef.current = Math.max(
          -0.65,
          Math.min(0.65, pointerDownRef.current.yaw - dx * 0.004),
        );
      }}
      onPointerUp={() => {
        pointerDownRef.current = null;
      }}
      onPointerCancel={() => {
        pointerDownRef.current = null;
      }}
    >
      {/* Live WebGL 3D World Map Canvas */}
      <div ref={containerRef} className="absolute inset-0" />

      {/* Subtle Vignette + Location HUD Badge */}
      <div className="pointer-events-none absolute inset-x-0 top-0 h-10 bg-gradient-to-b from-slate-950/75 to-transparent" />
      <div className="pointer-events-none absolute inset-x-0 bottom-0 h-10 bg-gradient-to-t from-slate-950/85 to-transparent" />

      {activeLoc && (
        <div className="pointer-events-none absolute top-2 left-2.5 z-20 flex items-center gap-1.5 px-2 py-0.5 rounded-full bg-slate-950/80 border border-amber-400/45 text-[9.5px] font-hud font-bold text-amber-200 shadow-lg">
          <span>{activeLoc.emoji}</span>
          <span>3D LOKACIJA: {activeLoc.name}</span>
        </div>
      )}
      <div className="pointer-events-none absolute top-2 right-2.5 z-20 px-1.5 py-0.5 rounded bg-slate-950/70 border border-white/15 text-[8.5px] font-hud text-slate-300">
        ↔ Rotiraj 3D Mapu
      </div>

      {/* Projected 3D Landmark Interactive Pins */}
      {pins.map((pin) => {
        const pt = projected.find((p) => p.id === pin.id);
        if (!pt || !pt.visible) return null;
        const isSelected = pin.id === selectedPinId;
        const loc = ARENA_LOCATIONS[pin.locationId];

        return (
          <button
            key={pin.id}
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              onSelectPin(pin.id, isSelected);
            }}
            style={{
              left: `${pt.x}px`,
              top: `${pt.y}px`,
            }}
            className={`absolute -translate-x-1/2 -translate-y-1/2 flex flex-col items-center cursor-pointer transition-transform ${
              isSelected ? 'z-30 scale-115' : 'z-20 scale-95 opacity-90 hover:opacity-100'
            }`}
          >
            <div
              className={`relative rounded-full p-[2px] ${
                isSelected
                  ? 'bg-gradient-to-b from-amber-200 via-amber-400 to-orange-500 shadow-[0_0_20px_rgba(251,191,36,0.95)]'
                  : pin.cleared
                    ? 'bg-emerald-400 shadow-[0_0_10px_rgba(52,211,153,0.6)]'
                    : pin.isBoss
                      ? 'bg-rose-500 shadow-[0_0_12px_rgba(244,63,94,0.7)]'
                      : 'bg-sky-400/80'
              }`}
            >
              <div className="w-8 h-8 sm:w-10 sm:h-10 rounded-full overflow-hidden bg-slate-950 flex items-center justify-center">
                {pin.isTutorial ? (
                  <span className="text-sm sm:text-base">🎓</span>
                ) : pin.avatarUrl ? (
                  <img
                    src={pin.avatarUrl}
                    alt={pin.label}
                    className="w-full h-full object-cover object-top"
                  />
                ) : (
                  <span className="text-sm">{loc?.emoji ?? '⚔️'}</span>
                )}
              </div>
              {/* Location mini badge */}
              <span className="absolute -top-1 -right-1 text-[10px] leading-none drop-shadow">
                {pin.cleared ? '✅' : loc?.emoji ?? '📍'}
              </span>
            </div>
            <span
              className={`mt-0.5 px-1.5 py-[1px] rounded text-[8px] font-hud font-bold uppercase tracking-wider whitespace-nowrap shadow ${
                isSelected
                  ? 'bg-amber-400 text-slate-950'
                  : 'bg-slate-950/90 text-slate-100 border border-white/15'
              }`}
            >
              {pin.label}
            </span>
          </button>
        );
      })}
    </div>
  );
}
