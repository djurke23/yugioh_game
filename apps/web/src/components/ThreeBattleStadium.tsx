import { useEffect, useRef } from 'react';
import * as THREE from 'three';
import type { ArenaLocationId } from '@yugioh/shared';
import { useSettingsStore } from '../stores/settingsStore';
import { createAdaptiveMonsterRig } from '../three/gltfMonsterLoader';
import { hasDedicated3DHologram } from '../three/monsterModels';
import { DUEL_MAT_THEMES, type DuelMatThemeId } from './YgoIcons';

interface ActiveBoardMonster {
  side: 'VIEWER' | 'OPP';
  cardId: number;
  slotIndex: number;
}

interface ThreeBattleStadiumProps {
  themeId: DuelMatThemeId;
  climax: boolean;
  cameraPulse?: boolean;
  activeFieldCardId?: number | null;
  arenaLocation?: ArenaLocationId | null;
  aceMonsters: ActiveBoardMonster[];
}

const THEME_ACCENTS: Record<DuelMatThemeId, number> = {
  millennium_gold: 0xfbbf24,
  kaibacorp_blue: 0x38bdf8,
  shadow_realm: 0xc084fc,
  slifer_red: 0xf87171,
};

/** Dynamic 3D Arena Atmosphere overrides per active Field Spell! */
const FIELD_SPELL_STADIUM: Record<
  number,
  { accent: number; spark: number; ringSpeed: number; name: string }
> = {
  59197169: { accent: 0xa855f7, spark: 0xd8b4fe, ringSpeed: 0.7, name: 'YAMI' },
  22702055: { accent: 0x06b6d4, spark: 0x67e8f9, ringSpeed: 0.45, name: 'UMI' },
  50913601: { accent: 0xf59e0b, spark: 0xfde68a, ringSpeed: 0.55, name: 'MOUNTAIN' },
  87430998: { accent: 0x10b981, spark: 0x6ee7b7, ringSpeed: 0.4, name: 'FOREST' },
  23424603: { accent: 0xea580c, spark: 0xfdba74, ringSpeed: 0.5, name: 'WASTELAND' },
  86318356: { accent: 0x84cc16, spark: 0xd9f99d, ringSpeed: 0.42, name: 'SOGEN' },
  63035430: { accent: 0xef4444, spark: 0xfca5a5, ringSpeed: 0.8, name: 'SKYSCRAPER' },
  61583217: { accent: 0x38bdf8, spark: 0x7dd3fc, ringSpeed: 0.95, name: 'CYNET UNIVERSE' },
  48179391: { accent: 0x10b981, spark: 0x34d399, ringSpeed: 1.25, name: 'THE SEAL OF ORICHALCOS' },
  47355498: { accent: 0xa855f7, spark: 0xe9d5ff, ringSpeed: 0.65, name: 'NECROVALLEY' },
};

/**
 * Live Three.js WebGL 3D Duel Stadium running directly behind the Duel Board!
 * - Perspective glowing Duel Stadium floor & rotating central arena seal
 * - Light pillars + floating 3D Hologram sculptures hovering above active Ace Monsters on the board!
 * - Shifts to intense crimson-gold lighting automatically during Climax (<= 25% LP)!
 */
export function ThreeBattleStadium({
  themeId,
  climax,
  cameraPulse = false,
  activeFieldCardId = null,
  arenaLocation = null,
  aceMonsters,
}: ThreeBattleStadiumProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const pulseRef = useRef(cameraPulse);
  pulseRef.current = cameraPulse;
  const graphicsQuality = useSettingsStore((s) => s.graphicsQuality);
  const aceKey = aceMonsters
    .map((m) => `${m.side}_${m.slotIndex}_${m.cardId}`)
    .join('|');

  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;

    const width = Math.max(1, el.clientWidth);
    const height = Math.max(1, el.clientHeight);

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(46, width / height, 0.1, 100);
    camera.position.set(0, 4.2, 7.6);
    camera.lookAt(0, 0, -0.4);

    const isEco = graphicsQuality === 'eco';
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

    renderer.setPixelRatio(
      Math.min(window.devicePixelRatio || 1, isEco ? 1 : 1.5),
    );
    renderer.setSize(width, height);
    el.innerHTML = '';
    el.appendChild(renderer.domElement);

    const fieldEnv = activeFieldCardId ? FIELD_SPELL_STADIUM[activeFieldCardId] : undefined;
    const baseAccent = climax
      ? 0xf43f5e
      : (fieldEnv?.accent ?? THEME_ACCENTS[themeId] ?? 0xfbbf24);

    scene.add(new THREE.AmbientLight(0x94a3b8, 0.75));
    const key = new THREE.DirectionalLight(0xffffff, 1.4);
    key.position.set(3, 8, 5);
    scene.add(key);
    const glow = new THREE.PointLight(baseAccent, 3.8, 22);
    glow.position.set(0, 3.2, 0);
    scene.add(glow);

    // 1. Real Illustrated 3D Duel Playmat Floor + Perspective Hologram Grid
    const matTheme = DUEL_MAT_THEMES[themeId] ?? DUEL_MAT_THEMES.millennium_gold;
    const matPlaneMat = new THREE.MeshStandardMaterial({
      color: 0xffffff,
      roughness: 0.65,
      metalness: 0.25,
      transparent: true,
      opacity: 0.36,
    });
    const texLoader = new THREE.TextureLoader();
    texLoader.load(matTheme.matImage, (tex) => {
      tex.colorSpace = THREE.SRGBColorSpace;
      matPlaneMat.map = tex;
      matPlaneMat.needsUpdate = true;
    });
    const matPlane = new THREE.Mesh(
      new THREE.PlaneGeometry(13.5, 9.2),
      matPlaneMat,
    );
    matPlane.rotation.x = -Math.PI / 2;
    matPlane.position.set(0, -1.24, -0.3);
    scene.add(matPlane);

    const grid = new THREE.GridHelper(22, 24, baseAccent, 0x1e293b);
    grid.position.y = -1.2;
    const gridMat = grid.material as THREE.Material;
    gridMat.transparent = true;
    gridMat.opacity = 0.34;
    scene.add(grid);

    // 2. Central Glowing Holographic Duel Seal
    const centerRing = new THREE.Mesh(
      new THREE.TorusGeometry(2.6, 0.035, 8, 64),
      new THREE.MeshBasicMaterial({
        color: baseAccent,
        transparent: true,
        opacity: 0.52,
      }),
    );
    centerRing.rotation.x = Math.PI / 2;
    centerRing.position.y = -1.16;
    scene.add(centerRing);

    // 2B. 3D Anime Environment Scenery surrounding the Duel Board (Forest, Castle, Street, Blimp, Tomb...)
    const envGroup = new THREE.Group();
    const envAnimators: ((t: number) => void)[] = [];
    if (arenaLocation === 'FOREST') {
      const trunkMat = new THREE.MeshStandardMaterial({ color: 0x451a03, roughness: 0.9 });
      const leafMat = new THREE.MeshStandardMaterial({ color: 0x166534, roughness: 0.85 });
      const spots = [
        [-6.4, -3.5], [-5.2, -5.2], [-6.8, -0.8], [-5.8, 2.2],
        [6.4, -3.5], [5.2, -5.2], [6.8, -0.8], [5.8, 2.2],
        [-2.8, -6.2], [2.8, -6.2], [0, -6.8],
      ];
      for (const [x, z] of spots) {
        const tr = new THREE.Group();
        const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.24, 1.4, 7), trunkMat);
        trunk.position.y = -0.5;
        const c1 = new THREE.Mesh(new THREE.ConeGeometry(0.95, 2.1, 8), leafMat);
        c1.position.y = 0.8;
        const c2 = new THREE.Mesh(new THREE.ConeGeometry(0.7, 1.6, 8), leafMat);
        c2.position.y = 1.9;
        tr.add(trunk, c1, c2);
        tr.position.set(x, 0, z);
        envGroup.add(tr);
      }
    } else if (arenaLocation === 'CASTLE') {
      const stoneMat = new THREE.MeshStandardMaterial({ color: 0x475569, roughness: 0.8 });
      const flameMat = new THREE.MeshBasicMaterial({ color: 0xf97316 });
      const pillars = [[-6.2, -4.4], [-6.2, 0.2], [6.2, -4.4], [6.2, 0.2], [-3.2, -6.4], [3.2, -6.4]];
      const flames: THREE.Mesh[] = [];
      for (const [x, z] of pillars) {
        const col = new THREE.Mesh(new THREE.CylinderGeometry(0.36, 0.44, 5.2, 10), stoneMat);
        col.position.set(x, 1.4, z);
        const flame = new THREE.Mesh(new THREE.ConeGeometry(0.24, 0.65, 8), flameMat);
        flame.position.set(x, 2.3, z + (x < 0 ? 0.42 : -0.42));
        envGroup.add(col, flame);
        flames.push(flame);
      }
      envAnimators.push((t) => {
        flames.forEach((f, idx) => {
          f.scale.y = 0.85 + Math.sin(t * 9 + idx) * 0.24;
        });
      });
    } else if (arenaLocation === 'CITY_STREET') {
      const bldgMat = new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.5, metalness: 0.45 });
      const winMat = new THREE.MeshBasicMaterial({ color: 0x38bdf8 });
      const spots: [number, number, number][] = [
        [-6.6, -4.8, 5.2], [-4.2, -6.4, 6.4], [-1.2, -7.2, 5.6],
        [1.8, -7.0, 6.8], [4.6, -6.2, 5.8], [6.6, -4.4, 4.9],
      ];
      for (const [x, z, h] of spots) {
        const b = new THREE.Mesh(new THREE.BoxGeometry(1.8, h, 1.8), bldgMat);
        b.position.set(x, -1.2 + h / 2, z);
        const top = new THREE.Mesh(new THREE.BoxGeometry(1.86, 0.12, 1.86), winMat);
        top.position.set(x, -1.2 + h - 0.15, z);
        envGroup.add(b, top);
      }
    } else if (arenaLocation === 'SHIP_DECK' || arenaLocation === 'OCEAN_CLIFF') {
      const waveMat = new THREE.MeshStandardMaterial({
        color: 0x0284c7,
        roughness: 0.25,
        metalness: 0.6,
        transparent: true,
        opacity: 0.48,
      });
      const sea = new THREE.Mesh(new THREE.PlaneGeometry(34, 24), waveMat);
      sea.rotation.x = -Math.PI / 2;
      sea.position.y = -1.32;
      envGroup.add(sea);
      const railMat = new THREE.MeshStandardMaterial({ color: 0x94a3b8, metalness: 0.6 });
      for (const x of [-6.4, 6.4]) {
        const rail = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.12, 11), railMat);
        rail.position.set(x, -0.35, -0.5);
        envGroup.add(rail);
      }
      envAnimators.push((t) => {
        sea.position.y = -1.32 + Math.sin(t * 1.8) * 0.08;
      });
    } else if (arenaLocation === 'LABYRINTH') {
      const wallMat = new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.85 });
      const walls: [number, number, number, number][] = [
        [-6.4, -2.5, 0.6, 8.5], [6.4, -2.5, 0.6, 8.5], [0, -6.8, 13.4, 0.6],
      ];
      for (const [x, z, w, d] of walls) {
        const m = new THREE.Mesh(new THREE.BoxGeometry(w, 3.8, d), wallMat);
        m.position.set(x, 0.7, z);
        envGroup.add(m);
      }
    } else if (arenaLocation === 'KAIBA_BLIMP') {
      const trussMat = new THREE.MeshStandardMaterial({ color: 0x64748b, metalness: 0.7, roughness: 0.3 });
      for (const x of [-6.4, 6.4]) {
        const beam = new THREE.Mesh(new THREE.BoxGeometry(0.28, 4.6, 0.28), trussMat);
        beam.position.set(x, 1.1, -4.5);
        envGroup.add(beam);
      }
      const cloudMat = new THREE.MeshBasicMaterial({ color: 0x94a3b8, transparent: true, opacity: 0.14 });
      const clouds: THREE.Mesh[] = [];
      for (let i = 0; i < 6; i++) {
        const c = new THREE.Mesh(new THREE.SphereGeometry(1.7, 10, 8), cloudMat);
        c.scale.set(2.2, 0.45, 1.2);
        c.position.set((i - 2.5) * 3.2, -1.7, -5.5 - (i % 2) * 1.5);
        envGroup.add(c);
        clouds.push(c);
      }
      envAnimators.push((t) => {
        clouds.forEach((c, idx) => {
          c.position.x = ((idx - 2.5) * 3.2 + Math.sin(t * 0.2 + idx) * 1.1);
        });
      });
    } else if (arenaLocation === 'ANCIENT_TOMB') {
      const sandMat = new THREE.MeshStandardMaterial({ color: 0xb45309, roughness: 0.85 });
      const goldMat = new THREE.MeshBasicMaterial({ color: 0xfbbf24 });
      for (const [x, z] of [[-5.8, -4.6], [5.8, -4.6], [-4.2, -6.5], [4.2, -6.5]]) {
        const obelisk = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.55, 5.0, 4), sandMat);
        obelisk.position.set(x, 1.3, z);
        const cap = new THREE.Mesh(new THREE.ConeGeometry(0.32, 0.7, 4), goldMat);
        cap.position.set(x, 4.1, z);
        envGroup.add(obelisk, cap);
      }
    } else if (arenaLocation === 'ACADEMY_DOME') {
      const colors = [0xef4444, 0xeab308, 0x3b82f6];
      [-5.6, 0, 5.6].forEach((x, i) => {
        const col = new THREE.Mesh(
          new THREE.CylinderGeometry(0.32, 0.42, 4.4, 10),
          new THREE.MeshStandardMaterial({ color: colors[i], roughness: 0.45 }),
        );
        col.position.set(x, 1.0, -6.2);
        envGroup.add(col);
      });
    } else if (arenaLocation === 'CYBER_HIGHWAY') {
      const ringMat = new THREE.MeshBasicMaterial({ color: 0x10b981, transparent: true, opacity: 0.42 });
      const gates: THREE.Mesh[] = [];
      for (let i = 0; i < 3; i++) {
        const gate = new THREE.Mesh(new THREE.TorusGeometry(4.4, 0.08, 8, 40, Math.PI), ringMat);
        gate.position.set(0, -1.2, -2.5 - i * 2.4);
        envGroup.add(gate);
        gates.push(gate);
      }
      envAnimators.push((t) => {
        gates.forEach((g, i) => {
          g.position.z = -2.2 - ((i * 2.4 + t * 1.4) % 7.2);
        });
      });
    }
    scene.add(envGroup);

    // 3. Light Pillars & Floating Mini 3D Holograms for Active Ace Monsters on Field!
    const activeRigs: {
      update: (t: number) => void;
      dispose: () => void;
      group: THREE.Group;
      baseY: number;
    }[] = [];

    const validAces = aceMonsters
      .filter((m) => hasDedicated3DHologram(m.cardId))
      .slice(0, isEco ? 2 : 4);

    for (const ace of validAces) {
      const xPos = (ace.slotIndex - 1.5) * 1.45;
      const zPos = ace.side === 'OPP' ? -2.2 : 1.85;

      const adaptive = createAdaptiveMonsterRig(ace.cardId);
      const grp = new THREE.Group();
      grp.position.set(xPos, -0.1, zPos);
      if (ace.side === 'OPP') {
        grp.rotation.y = Math.PI * 0.08;
      } else {
        grp.rotation.y = Math.PI * 0.92;
      }
      adaptive.rig.group.scale.setScalar(0.55);
      grp.add(adaptive.rig.group);

      // Vertical Hologram Light Pillar underneath the Ace Monster
      const pillar = new THREE.Mesh(
        new THREE.CylinderGeometry(0.45, 0.65, 2.5, 16, 1, true),
        new THREE.MeshBasicMaterial({
          color: adaptive.rig.accentHex,
          transparent: true,
          opacity: 0.14,
          side: THREE.DoubleSide,
          depthWrite: false,
        }),
      );
      pillar.position.y = -0.15;
      grp.add(pillar);

      scene.add(grp);
      activeRigs.push({
        update: adaptive.rig.update,
        dispose: adaptive.dispose,
        group: grp,
        baseY: -0.1,
      });
    }

    // 4. Floating Ambient Duel Stadium Sparks
    const pCount = isEco ? 18 : 48;
    const pArr = new Float32Array(pCount * 3);
    for (let i = 0; i < pCount; i++) {
      pArr[i * 3] = (Math.random() - 0.5) * 12;
      pArr[i * 3 + 1] = -1.1 + Math.random() * 4.5;
      pArr[i * 3 + 2] = (Math.random() - 0.5) * 10;
    }
    const pGeom = new THREE.BufferGeometry();
    pGeom.setAttribute('position', new THREE.BufferAttribute(pArr, 3));
    const pMat = new THREE.PointsMaterial({
      color: climax ? 0xfda4af : (fieldEnv?.spark ?? 0xfef08a),
      size: fieldEnv ? 0.11 : 0.08,
      transparent: true,
      opacity: fieldEnv ? 0.8 : 0.65,
    });
    const sparks = new THREE.Points(pGeom, pMat);
    scene.add(sparks);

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
    let rafId = 0;
    let camZoom = 0;
    const animate = () => {
      rafId = requestAnimationFrame(animate);
      const t = clock.getElapsedTime();

      const targetZoom = pulseRef.current ? 1 : 0;
      camZoom += (targetZoom - camZoom) * 0.12;

      centerRing.rotation.z = t * (climax ? 0.9 : (fieldEnv?.ringSpeed ?? 0.35));
      camera.position.x = Math.sin(t * 0.25) * 0.35;
      camera.position.y = 4.2 - camZoom * 0.52;
      camera.position.z = 7.6 - camZoom * 1.05;
      camera.lookAt(0, 0, -0.4);
      glow.intensity = 3.8 + camZoom * 2.4;

      for (const r of activeRigs) {
        r.update(t);
        r.group.position.y = r.baseY + Math.sin(t * 2.2) * 0.08;
      }
      for (const fn of envAnimators) fn(t);

      const attr = pGeom.attributes.position as THREE.BufferAttribute;
      for (let i = 0; i < pCount; i++) {
        let y = attr.getY(i) + (climax ? 0.022 : 0.01);
        if (y > 3.4) y = -1.1;
        attr.setY(i, y);
      }
      attr.needsUpdate = true;

      renderer.render(scene, camera);
    };
    animate();

    return () => {
      cancelAnimationFrame(rafId);
      ro.disconnect();
      activeRigs.forEach((r) => r.dispose());
      renderer.dispose();
      matPlaneMat.dispose();
      pGeom.dispose();
      pMat.dispose();
    };
  }, [themeId, climax, aceKey, graphicsQuality, activeFieldCardId, arenaLocation]);

  return (
    <div
      ref={containerRef}
      className="pointer-events-none absolute inset-0 z-0 opacity-85"
    />
  );
}
