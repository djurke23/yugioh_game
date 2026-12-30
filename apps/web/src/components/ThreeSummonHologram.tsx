import { useEffect, useRef } from 'react';
import * as THREE from 'three';
import { createAdaptiveMonsterRig } from '../three/gltfMonsterLoader';

interface ThreeSummonHologramProps {
  cardId: number;
}

/**
 * Real Three.js WebGL 3D Monster Summon Hologram Cinematic (Duel Links style!):
 * Erupts out of a glowing 3D summoning portal over the Duel Board when an Ace,
 * Fusion, Synchro, Ritual, or Egyptian God monster is summoned!
 */
export function ThreeSummonHologram({ cardId }: ThreeSummonHologramProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;

    const width = Math.max(1, el.clientWidth);
    const height = Math.max(1, el.clientHeight);

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(45, width / height, 0.1, 100);
    camera.position.set(0, 1.0, 5.4);
    camera.lookAt(0, 0.4, 0);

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

    const adaptive = createAdaptiveMonsterRig(cardId);
    const rig = adaptive.rig;
    const accent = rig.accentHex;

    scene.add(new THREE.AmbientLight(0xe2e8f0, 1.0));
    const key = new THREE.DirectionalLight(0xffffff, 2.2);
    key.position.set(2, 5, 4);
    scene.add(key);
    const rim = new THREE.PointLight(accent, 5.5, 16);
    rim.position.set(0, 2, -2);
    scene.add(rim);

    // Summoning Portal Rings
    const portal1 = new THREE.Mesh(
      new THREE.TorusGeometry(1.9, 0.055, 8, 56),
      new THREE.MeshBasicMaterial({
        color: accent,
        transparent: true,
        opacity: 0.9,
      }),
    );
    portal1.rotation.x = Math.PI / 2;
    portal1.position.y = -1.2;
    scene.add(portal1);

    const portal2 = new THREE.Mesh(
      new THREE.TorusGeometry(1.3, 0.04, 8, 42),
      new THREE.MeshBasicMaterial({
        color: 0xfef08a,
        transparent: true,
        opacity: 0.85,
      }),
    );
    portal2.rotation.x = Math.PI / 2;
    portal2.position.y = -1.16;
    scene.add(portal2);

    // Light Pillar erupting upward
    const pillarMat = new THREE.MeshBasicMaterial({
      color: accent,
      transparent: true,
      opacity: 0.22,
      side: THREE.DoubleSide,
      depthWrite: false,
    });
    const pillar = new THREE.Mesh(
      new THREE.CylinderGeometry(1.35, 1.8, 5.5, 24, 1, true),
      pillarMat,
    );
    pillar.position.y = 1.2;
    scene.add(pillar);

    rig.group.scale.setScalar(0.15);
    rig.group.position.set(0, -1.2, 0);
    scene.add(rig.group);

    // Vortex burst particles
    const pCount = 85;
    const arr = new Float32Array(pCount * 3);
    for (let i = 0; i < pCount; i++) {
      const r = 0.6 + Math.random() * 2.1;
      const a = Math.random() * Math.PI * 2;
      arr[i * 3] = Math.cos(a) * r;
      arr[i * 3 + 1] = -1.4 + Math.random() * 3.8;
      arr[i * 3 + 2] = Math.sin(a) * r;
    }
    const pGeom = new THREE.BufferGeometry();
    pGeom.setAttribute('position', new THREE.BufferAttribute(arr, 3));
    const pMat = new THREE.PointsMaterial({
      color: 0xfef9c3,
      size: 0.09,
      transparent: true,
      opacity: 0.9,
    });
    const pts = new THREE.Points(pGeom, pMat);
    scene.add(pts);

    const clock = new THREE.Clock();
    let rafId = 0;
    const animate = () => {
      rafId = requestAnimationFrame(animate);
      const t = clock.getElapsedTime();

      // Dramatic rise-out-of-portal entrance!
      const rise = Math.min(1, t / 0.55);
      const eased = 1 - Math.pow(1 - rise, 3);
      rig.group.scale.setScalar(0.15 + eased * 0.95);
      rig.group.position.y = -1.2 + eased * 1.55;
      rig.group.rotation.y = -0.7 + eased * 0.85 + t * 0.55;
      rig.update(t);

      // Camera heroic sweep
      camera.position.z = 6.2 - eased * 1.15;
      camera.position.x = Math.sin(t * 1.4) * 0.45;
      camera.lookAt(0, 0.35, 0);

      portal1.rotation.z = t * 2.8;
      portal2.rotation.z = -t * 3.6;
      pillarMat.opacity = Math.max(0.05, 0.28 - t * 0.14);

      const posAttr = pGeom.attributes.position as THREE.BufferAttribute;
      for (let i = 0; i < pCount; i++) {
        let y = posAttr.getY(i) + 0.045;
        if (y > 2.6) y = -1.4;
        posAttr.setY(i, y);
      }
      posAttr.needsUpdate = true;
      pts.rotation.y = t * 1.6;

      renderer.render(scene, camera);
    };
    animate();

    return () => {
      cancelAnimationFrame(rafId);
      adaptive.dispose();
      renderer.dispose();
      pGeom.dispose();
      pMat.dispose();
      pillarMat.dispose();
    };
  }, [cardId]);

  return (
    <div
      ref={containerRef}
      className="w-full h-full pointer-events-none holo-scanlines"
    />
  );
}
