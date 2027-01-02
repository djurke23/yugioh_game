import { useEffect, useRef } from 'react';
import * as THREE from 'three';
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
  }, [themeId, climax, aceKey, graphicsQuality, activeFieldCardId]);

  return (
    <div
      ref={containerRef}
      className="pointer-events-none absolute inset-0 z-0 opacity-85"
    />
  );
}
