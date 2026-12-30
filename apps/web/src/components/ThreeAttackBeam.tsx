import { useEffect, useRef } from 'react';
import * as THREE from 'three';

interface ThreeAttackBeamProps {
  cardId?: number;
}

function attackPaletteFor(cardId?: number): {
  core: number;
  outer: number;
  sparks: number;
  triple?: boolean;
} {
  if (cardId === 89631139 || cardId === 23995346) {
    // Blue-Eyes White Lightning (Burst Stream of Destruction!)
    return { core: 0xffffff, outer: 0x38bdf8, sparks: 0xbae6fd };
  }
  if (cardId === 46986414 || cardId === 38033121) {
    // Dark Magician — Dark Magic Attack!
    return { core: 0xf0abfc, outer: 0x7c3aed, sparks: 0x34d399 };
  }
  if (cardId === 74677422 || cardId === 11901678 || cardId === 35809262) {
    // Red-Eyes Inferno Fire Blast / Flame Wingman Flame Shoot!
    return { core: 0xfef08a, outer: 0xef4444, sparks: 0xf97316 };
  }
  if (cardId === 44508094 || cardId === 60800381) {
    // Stardust Dragon — Cosmic Flare!
    return { core: 0xffffff, outer: 0x10b981, sparks: 0xa7f3d0 };
  }
  if (cardId === 1546123 || cardId === 74157028 || cardId === 70095154) {
    // Cyber End Dragon — Triple Eternal Evolution Burst!
    return { core: 0xe0f2fe, outer: 0x0ea5e9, sparks: 0x22d3ee, triple: true };
  }
  return { core: 0xfef9c3, outer: 0xf59e0b, sparks: 0xf43f5e };
}

/**
 * Real Three.js 3D Energy Attack Beam Cinematic (White Lightning, Dark Magic Attack,
 * Inferno Fire Blast, Cosmic Flare, Eternal Evolution Burst!)
 */
export function ThreeAttackBeam({ cardId }: ThreeAttackBeamProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;

    const width = Math.max(1, el.clientWidth);
    const height = Math.max(1, el.clientHeight);
    const palette = attackPaletteFor(cardId);

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(48, width / height, 0.1, 100);
    camera.position.set(0, 0.4, 6);

    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({
        antialias: true,
        alpha: true,
        powerPreference: 'high-performance',
      });
    } catch {
      return;
    }

    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.setSize(width, height);
    el.innerHTML = '';
    el.appendChild(renderer.domElement);

    const beamGroup = new THREE.Group();
    beamGroup.rotation.z = -0.52;
    scene.add(beamGroup);

    const offsets = palette.triple ? [-0.55, 0, 0.55] : [0];
    const outerMats: THREE.MeshBasicMaterial[] = [];

    for (const yOff of offsets) {
      const coreMesh = new THREE.Mesh(
        new THREE.CylinderGeometry(0.14, 0.14, 14, 12),
        new THREE.MeshBasicMaterial({ color: palette.core }),
      );
      coreMesh.rotation.z = Math.PI / 2;
      coreMesh.position.y = yOff;
      beamGroup.add(coreMesh);

      const outerMat = new THREE.MeshBasicMaterial({
        color: palette.outer,
        transparent: true,
        opacity: 0.55,
      });
      outerMats.push(outerMat);
      const outerMesh = new THREE.Mesh(
        new THREE.CylinderGeometry(0.38, 0.38, 14, 14),
        outerMat,
      );
      outerMesh.rotation.z = Math.PI / 2;
      outerMesh.position.y = yOff;
      beamGroup.add(outerMesh);
    }

    // Spiraling Plasma Energy Rings traveling along the beam!
    const rings: THREE.Mesh[] = [];
    for (let i = 0; i < 6; i++) {
      const ring = new THREE.Mesh(
        new THREE.TorusGeometry(0.55 + (i % 2) * 0.25, 0.045, 8, 28),
        new THREE.MeshBasicMaterial({
          color: palette.sparks,
          transparent: true,
          opacity: 0.85,
        }),
      );
      ring.rotation.y = Math.PI / 2;
      ring.position.x = -5 + i * 2;
      beamGroup.add(ring);
      rings.push(ring);
    }

    // Impact Flash Sphere at destination
    const impactMat = new THREE.MeshBasicMaterial({
      color: palette.core,
      transparent: true,
      opacity: 0.9,
    });
    const impactSphere = new THREE.Mesh(
      new THREE.IcosahedronGeometry(0.4, 1),
      impactMat,
    );
    impactSphere.position.set(2.2, -1.2, 0.4);
    scene.add(impactSphere);

    const clock = new THREE.Clock();
    let rafId = 0;
    const animate = () => {
      rafId = requestAnimationFrame(animate);
      const t = clock.getElapsedTime();

      const grow = Math.min(1, t / 0.16);
      beamGroup.scale.set(grow, 0.4 + Math.sin(t * 40) * 0.18 + grow * 0.8, grow);

      rings.forEach((r, idx) => {
        r.position.x = -5 + ((t * 18 + idx * 1.9) % 10);
        r.rotation.x = t * 8;
      });

      const burst = Math.max(0, t - 0.12);
      impactSphere.scale.setScalar(0.5 + burst * 4.5);
      impactMat.opacity = Math.max(0, 0.95 - burst * 1.8);
      for (const m of outerMats) {
        m.opacity = Math.max(0.08, 0.65 - t * 0.65);
      }

      renderer.render(scene, camera);
    };
    animate();

    return () => {
      cancelAnimationFrame(rafId);
      renderer.dispose();
      impactMat.dispose();
      outerMats.forEach((m) => m.dispose());
    };
  }, [cardId]);

  return (
    <div
      ref={containerRef}
      className="absolute inset-0 pointer-events-none"
    />
  );
}
