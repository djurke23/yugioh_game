import { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { getCardDefinition, type BoosterPackDefinition } from '@yugioh/shared';
import { triggerHaptic } from '../utils/haptics';
import { playSfx } from '../utils/soundFx';

interface ThreeBoosterPackProps {
  pack: BoosterPackDefinition;
  onRipped: () => void;
}

/**
 * Interactive Three.js 3D Metallic Foil Booster Pack!
 * Swipe horizontally across the top tear strip (or tap fallback) to physically
 * tear open the 3D foil cap with golden sparks + native iOS Haptics!
 */
export function ThreeBoosterPack({ pack, onRipped }: ThreeBoosterPackProps) {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const [tearPct, setTearPct] = useState(0);
  const tearRef = useRef(0);
  const rippedFired = useRef(false);
  const swipeStart = useRef<number | null>(null);

  useEffect(() => {
    const el = mountRef.current;
    if (!el) return;

    const width = Math.max(1, el.clientWidth);
    const height = Math.max(1, el.clientHeight);

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(40, width / height, 0.1, 100);
    camera.position.set(0, 0.1, 5.2);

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

    scene.add(new THREE.AmbientLight(0xffffff, 1.0));
    const key = new THREE.DirectionalLight(0xfef08a, 2.2);
    key.position.set(2.5, 4, 4);
    scene.add(key);
    const rim = new THREE.PointLight(0x38bdf8, 3.0, 14);
    rim.position.set(-3, 0, 2);
    scene.add(rim);

    // Build custom metallic foil cover texture for this Booster Pack
    const canvas = document.createElement('canvas');
    canvas.width = 256;
    canvas.height = 384;
    const ctx = canvas.getContext('2d');
    if (ctx) {
      const grad = ctx.createLinearGradient(0, 0, 256, 384);
      if (pack.era === '5DS') {
        grad.addColorStop(0, '#047857');
        grad.addColorStop(0.5, '#0f172a');
        grad.addColorStop(1, '#10b981');
      } else if (pack.era === 'GX') {
        grad.addColorStop(0, '#b91c1c');
        grad.addColorStop(0.5, '#1e1b4b');
        grad.addColorStop(1, '#f97316');
      } else {
        grad.addColorStop(0, '#1d4ed8');
        grad.addColorStop(0.5, '#312e81');
        grad.addColorStop(1, '#b45309');
      }
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, 256, 384);

      // Foil metallic border
      ctx.strokeStyle = '#fde047';
      ctx.lineWidth = 8;
      ctx.strokeRect(10, 10, 236, 364);

      // Title Banner
      ctx.fillStyle = 'rgba(2,6,23,0.78)';
      ctx.fillRect(16, 26, 224, 52);
      ctx.fillStyle = '#fef08a';
      ctx.font = 'bold 26px sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(pack.code, 128, 56);
      ctx.fillStyle = '#e2e8f0';
      ctx.font = 'bold 12px sans-serif';
      ctx.fillText('BOOSTER PACK · 5 KARATA', 128, 72);

      // Center Emblem
      ctx.strokeStyle = '#fbbf24';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(128, 196, 68, 0, Math.PI * 2);
      ctx.stroke();

      ctx.fillStyle = '#ffffff';
      ctx.font = 'bold 16px sans-serif';
      ctx.fillText(pack.name.slice(0, 24), 128, 315);
      ctx.fillStyle = '#fbbf24';
      ctx.font = 'bold 13px sans-serif';
      ctx.fillText(getCardDefinition(pack.spotlightCardId).name.slice(0, 26), 128, 342);
    }

    const foilTex = new THREE.CanvasTexture(canvas);
    foilTex.colorSpace = THREE.SRGBColorSpace;

    // Load spotlight monster artwork onto the pack front too!
    const spotlightUrl = getCardDefinition(pack.spotlightCardId).imageUrl;
    if (spotlightUrl && ctx) {
      const img = new Image();
      img.crossOrigin = 'anonymous';
      img.onload = () => {
        ctx.save();
        ctx.beginPath();
        ctx.arc(128, 196, 62, 0, Math.PI * 2);
        ctx.clip();
        ctx.drawImage(img, 62, 118, 132, 170);
        ctx.restore();
        foilTex.needsUpdate = true;
      };
      img.src = spotlightUrl;
    }

    const packGroup = new THREE.Group();
    scene.add(packGroup);

    const sideMat = new THREE.MeshStandardMaterial({
      color: 0xfbbf24,
      metalness: 0.9,
      roughness: 0.18,
    });
    const coverMat = new THREE.MeshStandardMaterial({
      map: foilTex,
      metalness: 0.55,
      roughness: 0.22,
    });

    // Main Booster Pack Body
    const body = new THREE.Mesh(new THREE.BoxGeometry(1.85, 2.35, 0.26), [
      sideMat,
      sideMat,
      sideMat,
      sideMat,
      coverMat,
      coverMat,
    ]);
    body.position.y = -0.18;
    packGroup.add(body);

    // Bottom Metallic Crimp
    const crimpMat = new THREE.MeshStandardMaterial({
      color: 0xfde047,
      emissive: 0x92400e,
      emissiveIntensity: 0.3,
      metalness: 0.92,
      roughness: 0.16,
    });
    const bottomCrimp = new THREE.Mesh(
      new THREE.BoxGeometry(1.9, 0.22, 0.12),
      crimpMat,
    );
    bottomCrimp.position.y = -1.44;
    packGroup.add(bottomCrimp);

    // Top Tear-Off Foil Strip (physically detaches as user swipes!)
    const topStrip = new THREE.Mesh(
      new THREE.BoxGeometry(1.9, 0.34, 0.14),
      crimpMat,
    );
    topStrip.position.y = 1.15;
    packGroup.add(topStrip);

    // Glowing Light Burst inside pack seam!
    const seamGlowMat = new THREE.MeshBasicMaterial({
      color: 0xfef08a,
      transparent: true,
      opacity: 0,
    });
    const seamGlow = new THREE.Mesh(
      new THREE.BoxGeometry(1.75, 0.12, 0.22),
      seamGlowMat,
    );
    seamGlow.position.y = 0.99;
    packGroup.add(seamGlow);

    const clock = new THREE.Clock();
    let rafId = 0;
    const animate = () => {
      rafId = requestAnimationFrame(animate);
      const t = clock.getElapsedTime();
      const pct = tearRef.current;

      packGroup.rotation.y = Math.sin(t * 1.4) * 0.24;
      packGroup.rotation.x = Math.cos(t * 1.1) * 0.06;
      packGroup.position.y = Math.sin(t * 2.2) * 0.07;

      // Physically peel and fly off the top tear strip!
      topStrip.position.x = pct * 1.8;
      topStrip.position.y = 1.15 + pct * 0.65;
      topStrip.rotation.z = -pct * 0.7;
      seamGlowMat.opacity = Math.min(1, pct * 1.4);

      renderer.render(scene, camera);
    };
    animate();

    return () => {
      cancelAnimationFrame(rafId);
      renderer.dispose();
      foilTex.dispose();
      sideMat.dispose();
      coverMat.dispose();
      crimpMat.dispose();
      seamGlowMat.dispose();
    };
  }, [pack]);

  const finishRip = () => {
    if (rippedFired.current) return;
    rippedFired.current = true;
    tearRef.current = 1;
    setTearPct(100);
    playSfx('ace_summon');
    triggerHaptic('heavy');
    setTimeout(onRipped, 320);
  };

  return (
    <div className="flex flex-col items-center gap-3 w-full">
      <div
        ref={mountRef}
        onClick={finishRip}
        onPointerDown={(e) => {
          swipeStart.current = e.clientX;
        }}
        onPointerMove={(e) => {
          if (swipeStart.current === null || rippedFired.current) return;
          const delta = Math.abs(e.clientX - swipeStart.current);
          const pct = Math.min(1, delta / 140);
          tearRef.current = pct;
          setTearPct(Math.round(pct * 100));
          if (pct >= 0.72) {
            finishRip();
          }
        }}
        onPointerUp={() => {
          if (!rippedFired.current && tearRef.current < 0.72) {
            tearRef.current = 0;
            setTearPct(0);
          }
          swipeStart.current = null;
        }}
        className="w-64 h-72 touch-none cursor-grab active:cursor-grabbing relative"
      />

      {/* Interactive Tear Progress Bar */}
      <div className="w-56 space-y-1.5">
        <div className="h-2 rounded-full bg-slate-800 border border-amber-400/30 overflow-hidden">
          <div
            className="h-full rounded-full bg-gradient-to-r from-amber-300 via-yellow-400 to-orange-500 transition-all duration-75"
            style={{ width: `${tearPct}%` }}
          />
        </div>
        <div className="text-[11px] font-black text-amber-300 tracking-wide animate-pulse">
          {tearPct > 5
            ? `CEPANJE PAKETIĆA... ${tearPct}%`
            : '← PREVUCI PRSTOM DA POCEPAŠ 3D PAKETIĆ →'}
        </div>
      </div>
    </div>
  );
}
