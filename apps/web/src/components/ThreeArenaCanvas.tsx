import { useEffect, useRef } from 'react';
import * as THREE from 'three';
import { getCardDefinition } from '@yugioh/shared';
import { useSettingsStore } from '../stores/settingsStore';
import { createAdaptiveMonsterRig } from '../three/gltfMonsterLoader';
import { DUEL_MAT_THEMES, type CardSleeveId } from './YgoIcons';

const SLEEVE_TEX_URLS: Record<CardSleeveId, string> = {
  classic: '/assets/card_back_classic.jpg',
  millennium: '/assets/art_exodia.jpg',
  blue_eyes: '/assets/art_blue_eyes.jpg',
  dark_magician: '/assets/art_dark_magic_circle.jpg',
  slifer_red: '/assets/art_slifer.jpg',
};

interface ThreeArenaCanvasProps {
  aceCardId: number;
  accentColor: string;
}

/**
 * Interactive Full-Screen Three.js WebGL 3D Duel Arena:
 * - Sculpted animated 3D Ace Monster Hologram (Blue-Eyes, Dark Magician, Red-Eyes, Stardust, Cyber End...)
 * - Real double-sided 3D Floating Ace Card with YGOPRODeck artwork texture & gold beveled rim
 * - Glowing 3D Duel Stadium Floor, spinning Summoning Rings & ascending 3D energy particles
 * - 360° touch/pointer swipe rotation with smooth inertia!
 */
export function ThreeArenaCanvas({
  aceCardId,
  accentColor,
}: ThreeArenaCanvasProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const graphicsQuality = useSettingsStore((s) => s.graphicsQuality);
  const cardSleeve = useSettingsStore((s) => s.cardSleeve);
  const duelMatTheme = useSettingsStore((s) => s.duelMatTheme);
  const rotTarget = useRef({ y: 0.25, x: 0.08 });
  const dragging = useRef<{ active: boolean; lastX: number; lastY: number }>({
    active: false,
    lastX: 0,
    lastY: 0,
  });

  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;

    const width = Math.max(1, el.clientWidth);
    const height = Math.max(1, el.clientHeight);

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(42, width / height, 0.1, 100);
    camera.position.set(0, 1.35, 6.2);
    camera.lookAt(0, 0.35, 0);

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
      Math.min(window.devicePixelRatio || 1, isEco ? 1 : 2),
    );
    renderer.setSize(width, height);
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.25;
    el.innerHTML = '';
    el.appendChild(renderer.domElement);

    const accentNum = new THREE.Color(accentColor).getHex();

    // Dramatic Dual-Tone Lighting
    const ambient = new THREE.AmbientLight(0xcbd5e1, 0.85);
    scene.add(ambient);

    const keyLight = new THREE.DirectionalLight(0xffffff, 1.8);
    keyLight.position.set(3.5, 6, 4.5);
    scene.add(keyLight);

    const rimLight = new THREE.PointLight(accentNum, 4.2, 18);
    rimLight.position.set(-2.5, 2.5, -2.5);
    scene.add(rimLight);

    const goldLight = new THREE.PointLight(0xfbbf24, 2.4, 16);
    goldLight.position.set(2.5, -1, 3.2);
    scene.add(goldLight);

    // Master Interactive Stage Pivot
    const stageGroup = new THREE.Group();
    stageGroup.position.set(0, 0.2, 0);
    scene.add(stageGroup);

    // 1. 3D Holographic Duel Stadium Floor & Summoning Pedestal
    const grid = new THREE.GridHelper(16, 20, accentNum, 0x1e293b);
    grid.position.y = -1.65;
    const gridMat = grid.material as THREE.Material;
    gridMat.transparent = true;
    gridMat.opacity = 0.42;
    scene.add(grid);

    const pedestalOuter = new THREE.Mesh(
      new THREE.TorusGeometry(2.05, 0.032, 8, 64),
      new THREE.MeshBasicMaterial({
        color: accentNum,
        transparent: true,
        opacity: 0.85,
      }),
    );
    pedestalOuter.rotation.x = Math.PI / 2;
    pedestalOuter.position.y = -1.55;
    stageGroup.add(pedestalOuter);

    const pedestalInner = new THREE.Mesh(
      new THREE.TorusGeometry(1.45, 0.025, 8, 48),
      new THREE.MeshBasicMaterial({
        color: 0xfbbf24,
        transparent: true,
        opacity: 0.72,
      }),
    );
    pedestalInner.rotation.x = Math.PI / 2;
    pedestalInner.position.y = -1.52;
    stageGroup.add(pedestalInner);

    // Vertical soft hologram projection cone
    const coneMat = new THREE.MeshBasicMaterial({
      color: accentNum,
      transparent: true,
      opacity: 0.09,
      side: THREE.DoubleSide,
      depthWrite: false,
    });
    const holoBeam = new THREE.Mesh(
      new THREE.CylinderGeometry(1.55, 1.95, 3.6, 24, 1, true),
      coneMat,
    );
    holoBeam.position.y = 0.25;
    stageGroup.add(holoBeam);

    // 2. Real Sculpted 3D / GLB Ace Monster Hologram!
    const adaptive = createAdaptiveMonsterRig(aceCardId);
    const monsterRig = adaptive.rig;
    monsterRig.group.position.set(-0.32, 0.15, 0);
    monsterRig.group.scale.setScalar(0.88);
    stageGroup.add(monsterRig.group);

    // 3. Sleek Smaller Double-Sided 3D Floating Ace Card (100% local textures — zero white CORS flash!)
    const cardDef = getCardDefinition(aceCardId);
    const goldEdgeMat = new THREE.MeshStandardMaterial({
      color: 0xd97706,
      emissive: 0x78350f,
      emissiveIntensity: 0.35,
      metalness: 0.85,
      roughness: 0.28,
    });
    const frontMat = new THREE.MeshBasicMaterial({
      color: 0x1e293b,
    });
    const backMat = new THREE.MeshBasicMaterial({
      color: 0x271005,
    });

    const loader = new THREE.TextureLoader();
    loader.setCrossOrigin('anonymous');
    const localFrontUrl = `/assets/monsters/${aceCardId}.jpg`;
    const fallbackUrl = cardDef.imageUrlFull ?? cardDef.imageUrl;
    loader.load(
      localFrontUrl,
      (tex) => {
        tex.colorSpace = THREE.SRGBColorSpace;
        frontMat.color.setHex(0xe2e8f0);
        frontMat.map = tex;
        frontMat.needsUpdate = true;
      },
      undefined,
      () => {
        if (fallbackUrl) {
          loader.load(fallbackUrl, (tex) => {
            tex.colorSpace = THREE.SRGBColorSpace;
            frontMat.color.setHex(0xe2e8f0);
            frontMat.map = tex;
            frontMat.needsUpdate = true;
          });
        }
      },
    );
    loader.load(
      SLEEVE_TEX_URLS[cardSleeve] ?? '/assets/card_back_classic.jpg',
      (tex) => {
        tex.colorSpace = THREE.SRGBColorSpace;
        backMat.color.setHex(0xe2e8f0);
        backMat.map = tex;
        backMat.needsUpdate = true;
      },
    );

    // Illustrated Playmat Medallion Disc on the 3D Arena Floor!
    const matTheme = DUEL_MAT_THEMES[duelMatTheme] ?? DUEL_MAT_THEMES.millennium_gold;
    const discMat = new THREE.MeshBasicMaterial({
      color: 0xffffff,
      transparent: true,
      opacity: 0.28,
      depthWrite: false,
    });
    loader.load(matTheme.matImage, (tex) => {
      tex.colorSpace = THREE.SRGBColorSpace;
      discMat.map = tex;
      discMat.needsUpdate = true;
    });
    const floorDisc = new THREE.Mesh(new THREE.CircleGeometry(2.02, 48), discMat);
    floorDisc.rotation.x = -Math.PI / 2;
    floorDisc.position.y = -1.58;
    stageGroup.add(floorDisc);

    const cardGeom = new THREE.BoxGeometry(0.76, 1.12, 0.036);
    const cardMesh = new THREE.Mesh(cardGeom, [
      goldEdgeMat,
      goldEdgeMat,
      goldEdgeMat,
      goldEdgeMat,
      frontMat,
      backMat,
    ]);
    cardMesh.position.set(1.34, -0.22, 0.56);
    cardMesh.rotation.y = -0.38;
    stageGroup.add(cardMesh);

    // 4. Ascending 3D Energy Spark Particles
    const particleCount = isEco ? 28 : 72;
    const posArr = new Float32Array(particleCount * 3);
    for (let i = 0; i < particleCount; i++) {
      const r = 0.8 + Math.random() * 2.6;
      const ang = Math.random() * Math.PI * 2;
      posArr[i * 3] = Math.cos(ang) * r;
      posArr[i * 3 + 1] = -1.6 + Math.random() * 4.4;
      posArr[i * 3 + 2] = Math.sin(ang) * r;
    }
    const partGeom = new THREE.BufferGeometry();
    partGeom.setAttribute('position', new THREE.BufferAttribute(posArr, 3));
    const partMat = new THREE.PointsMaterial({
      color: 0xfef08a,
      size: 0.075,
      transparent: true,
      opacity: 0.82,
    });
    const particles = new THREE.Points(partGeom, partMat);
    scene.add(particles);

    // Resize Observer
    const ro = new ResizeObserver(() => {
      if (!el) return;
      const w = Math.max(1, el.clientWidth);
      const h = Math.max(1, el.clientHeight);
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
    });
    ro.observe(el);

    // Animation Loop
    const clock = new THREE.Clock();
    let rafId = 0;
    const animate = () => {
      rafId = requestAnimationFrame(animate);
      const t = clock.getElapsedTime();

      // Gentle auto-orbit when user isn't dragging
      if (!dragging.current.active) {
        rotTarget.current.y += 0.0045;
      }
      stageGroup.rotation.y += (rotTarget.current.y - stageGroup.rotation.y) * 0.08;
      stageGroup.rotation.x += (rotTarget.current.x - stageGroup.rotation.x) * 0.08;

      monsterRig.update(t);

      pedestalOuter.rotation.z = t * 0.55;
      pedestalInner.rotation.z = -t * 0.85;

      // Floating 3D Ace Card hover & showcase tilt
      cardMesh.position.y = -0.22 + Math.sin(t * 2.4 + 1.2) * 0.11;
      cardMesh.rotation.y = -0.35 + Math.sin(t * 1.3) * 0.28;

      // Rise energy sparks continuously
      const attr = partGeom.attributes.position as THREE.BufferAttribute;
      for (let i = 0; i < particleCount; i++) {
        let y = attr.getY(i) + 0.012;
        if (y > 2.8) y = -1.6;
        attr.setY(i, y);
      }
      attr.needsUpdate = true;

      renderer.render(scene, camera);
    };
    animate();

    return () => {
      cancelAnimationFrame(rafId);
      ro.disconnect();
      adaptive.dispose();
      renderer.dispose();
      cardGeom.dispose();
      partGeom.dispose();
      partMat.dispose();
      goldEdgeMat.dispose();
      frontMat.dispose();
      backMat.dispose();
      discMat.dispose();
      coneMat.dispose();
    };
  }, [aceCardId, accentColor, graphicsQuality, cardSleeve, duelMatTheme]);

  return (
    <div
      ref={containerRef}
      onPointerDown={(e) => {
        dragging.current = { active: true, lastX: e.clientX, lastY: e.clientY };
      }}
      onPointerMove={(e) => {
        if (!dragging.current.active) return;
        const dx = e.clientX - dragging.current.lastX;
        const dy = e.clientY - dragging.current.lastY;
        dragging.current.lastX = e.clientX;
        dragging.current.lastY = e.clientY;
        rotTarget.current.y += dx * 0.012;
        rotTarget.current.x = Math.max(
          -0.25,
          Math.min(0.35, rotTarget.current.x + dy * 0.006),
        );
      }}
      onPointerUp={() => {
        dragging.current.active = false;
      }}
      onPointerCancel={() => {
        dragging.current.active = false;
      }}
      onPointerLeave={() => {
        dragging.current.active = false;
      }}
      className="w-full h-full touch-none cursor-grab active:cursor-grabbing"
    />
  );
}
