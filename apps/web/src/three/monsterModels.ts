import * as THREE from 'three';

export interface AnimatedMonsterRig {
  group: THREE.Group;
  accentHex: number;
  update: (t: number) => void;
}

interface MonsterHologramProfile {
  accentHex: number;
  secondaryHex: number;
  orbCount: number;
  style: 'ARCANE' | 'DRAGON' | 'GOD' | 'CYBER' | 'SYNCHRO' | 'XYZ' | 'HERO';
}

const MONSTER_PROFILES: Record<number, MonsterHologramProfile> = {
  // Duel Monsters
  46986414: { accentHex: 0xa855f7, secondaryHex: 0x38bdf8, orbCount: 4, style: 'ARCANE' }, // Dark Magician
  38033121: { accentHex: 0xe879f9, secondaryHex: 0xfbbf24, orbCount: 4, style: 'ARCANE' }, // Dark Magician Girl
  70781052: { accentHex: 0x8b5cf6, secondaryHex: 0xf59e0b, orbCount: 3, style: 'ARCANE' }, // Summoned Skull
  5405694:  { accentHex: 0x38bdf8, secondaryHex: 0xfbbf24, orbCount: 4, style: 'HERO' },   // Black Luster Soldier
  89631139: { accentHex: 0x38bdf8, secondaryHex: 0xe0f2fe, orbCount: 4, style: 'DRAGON' }, // Blue-Eyes White Dragon
  23995346: { accentHex: 0x7dd3fc, secondaryHex: 0xffffff, orbCount: 6, style: 'DRAGON' }, // Blue-Eyes Ultimate
  74677422: { accentHex: 0xef4444, secondaryHex: 0xf97316, orbCount: 4, style: 'DRAGON' }, // Red-Eyes Black Dragon
  11901678: { accentHex: 0xf97316, secondaryHex: 0xa855f7, orbCount: 4, style: 'DRAGON' }, // Black Skull Dragon
  77585513: { accentHex: 0x10b981, secondaryHex: 0x94a3b8, orbCount: 3, style: 'CYBER' },  // Jinzo
  12206212: { accentHex: 0x34d399, secondaryHex: 0xc084fc, orbCount: 4, style: 'HERO' },   // Harpie Lady Sisters
  76812113: { accentHex: 0x34d399, secondaryHex: 0xfde047, orbCount: 3, style: 'HERO' },   // Harpie Lady
  64631466: { accentHex: 0xc084fc, secondaryHex: 0xfbbf24, orbCount: 4, style: 'ARCANE' }, // Relinquished
  // Egyptian Gods
  10000010: { accentHex: 0xfbbf24, secondaryHex: 0xfef08a, orbCount: 6, style: 'GOD' },    // Winged Dragon of Ra
  10000000: { accentHex: 0x3b82f6, secondaryHex: 0x93c5fd, orbCount: 6, style: 'GOD' },    // Obelisk
  10000020: { accentHex: 0xf43f5e, secondaryHex: 0xfbbf24, orbCount: 6, style: 'GOD' },    // Slifer
  // GX
  35809262: { accentHex: 0xf97316, secondaryHex: 0x22c55e, orbCount: 4, style: 'HERO' },   // Flame Wingman
  61204971: { accentHex: 0xfacc15, secondaryHex: 0x38bdf8, orbCount: 4, style: 'HERO' },   // Thunder Giant
  1546123:  { accentHex: 0x22d3ee, secondaryHex: 0xe2e8f0, orbCount: 6, style: 'CYBER' },  // Cyber End Dragon
  74157028: { accentHex: 0x38bdf8, secondaryHex: 0xcbd5e1, orbCount: 4, style: 'CYBER' },  // Cyber Twin Dragon
  70095154: { accentHex: 0x67e8f9, secondaryHex: 0xf8fafc, orbCount: 3, style: 'CYBER' },  // Cyber Dragon
  // 5D's
  44508094: { accentHex: 0x34d399, secondaryHex: 0xe0f2fe, orbCount: 6, style: 'SYNCHRO' },// Stardust Dragon
  60800381: { accentHex: 0x60a5fa, secondaryHex: 0xfbbf24, orbCount: 4, style: 'SYNCHRO' },// Junk Warrior
  73580471: { accentHex: 0xf43f5e, secondaryHex: 0xfda4af, orbCount: 5, style: 'SYNCHRO' },// Black Rose Dragon
  7391448:  { accentHex: 0xf59e0b, secondaryHex: 0x34d399, orbCount: 4, style: 'SYNCHRO' },// Goyo Guardian
  // ZEXAL Xyz
  84013237: { accentHex: 0xfbbf24, secondaryHex: 0xa855f7, orbCount: 2, style: 'XYZ' },    // Number 39: Utopia
  12014404: { accentHex: 0xf59e0b, secondaryHex: 0xc084fc, orbCount: 2, style: 'XYZ' },    // Gagaga Cowboy
  // ARC-V Pendulum
  16178681: { accentHex: 0xef4444, secondaryHex: 0x10b981, orbCount: 5, style: 'DRAGON' }, // Odd-Eyes Pendulum Dragon
  // VRAINS Link
  1861629:  { accentHex: 0x0ea5e9, secondaryHex: 0x38bdf8, orbCount: 4, style: 'CYBER' },  // Decode Talker
  5043010:  { accentHex: 0x38bdf8, secondaryHex: 0xfbbf24, orbCount: 6, style: 'CYBER' },  // Firewall Dragon
  // SEVENS & GO RUSH!!
  41721210: { accentHex: 0xa855f7, secondaryHex: 0xf59e0b, orbCount: 5, style: 'ARCANE' }, // Dark Magician the Dragon Knight
  93717133: { accentHex: 0x38bdf8, secondaryHex: 0xe0f2fe, orbCount: 6, style: 'DRAGON' }, // Galaxy-Eyes Photon Dragon
  // 4 Legendary Rivals
  70902743: { accentHex: 0xef4444, secondaryHex: 0xfbbf24, orbCount: 6, style: 'SYNCHRO' },// Red Dragon Archfiend (Jack)
  39272762: { accentHex: 0x38bdf8, secondaryHex: 0xc084fc, orbCount: 6, style: 'XYZ' },    // Neo Galaxy-Eyes (Kite)
  31833038: { accentHex: 0x6366f1, secondaryHex: 0xf43f5e, orbCount: 6, style: 'CYBER' },  // Borreload Dragon (Revolver)
  31829185: { accentHex: 0xa855f7, secondaryHex: 0x10b981, orbCount: 5, style: 'ARCANE' }, // Dark Necrofear (Bakura)
};

const BUNDLED_LOCAL_IDS = new Set(Object.keys(MONSTER_PROFILES).map(Number));

export function hasDedicated3DHologram(cardId?: number): boolean {
  if (!cardId) return false;
  return BUNDLED_LOCAL_IDS.has(cardId);
}

const HOLO_VERTEX_SHADER = /* glsl */ `
  uniform sampler2D uMap;
  uniform float uHasMap;
  uniform float uTime;
  varying vec2 vUv;
  varying float vLum;

  void main() {
    vUv = uv;
    vec3 pos = position;
    float lum = 0.45;
    if (uHasMap > 0.5) {
      vec3 tex = texture2D(uMap, uv).rgb;
      lum = dot(tex, vec3(0.299, 0.587, 0.114));
      // 3D holographic relief displacement: bright highlights & center silhouette pop forward in 3D!
      float centerWeight = 1.0 - smoothstep(0.15, 0.52, distance(uv, vec2(0.5)));
      pos.z += (lum - 0.32) * 0.36 * centerWeight;
    }
    // Gentle curved shield bend + alive breathing wave
    float dx = uv.x - 0.5;
    pos.z -= dx * dx * 0.45;
    pos.z += sin(uTime * 2.4 + uv.y * 5.0) * 0.028;
    vLum = lum;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(pos, 1.0);
  }
`;

const HOLO_FRAGMENT_SHADER = /* glsl */ `
  uniform sampler2D uMap;
  uniform float uHasMap;
  uniform float uTime;
  uniform vec3 uAccent;
  uniform vec3 uSecondary;
  varying vec2 vUv;
  varying float vLum;

  void main() {
    vec2 centered = (vUv - 0.5) * vec2(1.04, 1.0);
    float dist = length(centered);

    // Smooth radial feathered oval cutout — ZERO boxy square edges!
    float mask = 1.0 - smoothstep(0.36, 0.495, dist);
    if (mask < 0.01) discard;

    vec3 baseCol = uAccent * 0.5;
    if (uHasMap > 0.5) {
      baseCol = texture2D(uMap, vUv).rgb;
      // Crisp Master Duel vivid contrast & saturation pop
      baseCol = pow(max(baseCol, vec3(0.0)), vec3(0.95)) * 1.12;
    }

    // Glowing holographic perimeter aura ring
    float edgeBand = smoothstep(0.33, 0.45, dist) * (1.0 - smoothstep(0.45, 0.50, dist));
    float sweep = smoothstep(0.0, 0.14, 0.14 - abs(fract(uTime * 0.32 - vUv.y * 0.75) - 0.5));
    float scanline = sin(vUv.y * 140.0 - uTime * 6.0) * 0.03;

    vec3 finalCol = clamp(
      baseCol
        + uAccent * edgeBand * 0.95
        + uSecondary * sweep * 0.14
        + uAccent * scanline * 0.35,
      vec3(0.0),
      vec3(0.95)
    );

    float alpha = clamp(mask * 0.98 + edgeBand * 0.55, 0.0, 1.0);
    gl_FragColor = vec4(finalCol, alpha);
  }
`;

const sharedTextureLoader = new THREE.TextureLoader();
sharedTextureLoader.setCrossOrigin('anonymous');

/**
 * Builds a Master Duel-grade 1:1 3D Hologram Monster Chamber!
 * Uses the REAL official Yu-Gi-Oh! monster artwork projected onto a curved 3D relief
 * GLSL hologram mesh surrounded by spinning 3D arcane/cyber rings & orbiting energy shards.
 */
export function buildMonsterHologramForCard(cardId: number): AnimatedMonsterRig {
  const profile: MonsterHologramProfile = MONSTER_PROFILES[cardId] ?? {
    accentHex: 0xfbbf24,
    secondaryHex: 0x38bdf8,
    orbCount: 3,
    style: 'ARCANE',
  };

  const group = new THREE.Group();
  const accentColor = new THREE.Color(profile.accentHex);
  const secondaryColor = new THREE.Color(profile.secondaryHex);

  // 1. Real Official Monster Artwork 3D Relief Hologram Mesh!
  const uniforms = {
    uMap: { value: null as THREE.Texture | null },
    uHasMap: { value: 0.0 },
    uTime: { value: 0.0 },
    uAccent: { value: accentColor },
    uSecondary: { value: secondaryColor },
  };

  const artUrl = BUNDLED_LOCAL_IDS.has(cardId)
    ? `/assets/monsters/${cardId}.jpg`
    : `https://images.ygoprodeck.com/images/cards_cropped/${cardId}.jpg`;

  sharedTextureLoader.load(
    artUrl,
    (tex) => {
      tex.colorSpace = THREE.SRGBColorSpace;
      tex.minFilter = THREE.LinearFilter;
      tex.magFilter = THREE.LinearFilter;
      uniforms.uMap.value = tex;
      uniforms.uHasMap.value = 1.0;
    },
    undefined,
    () => {
      // keep glowing fallback
    },
  );

  const holoMat = new THREE.ShaderMaterial({
    uniforms,
    vertexShader: HOLO_VERTEX_SHADER,
    fragmentShader: HOLO_FRAGMENT_SHADER,
    transparent: true,
    side: THREE.DoubleSide,
    depthWrite: false,
  });

  const reliefMesh = new THREE.Mesh(new THREE.PlaneGeometry(2.75, 2.75, 28, 28), holoMat);
  reliefMesh.position.set(0, 0.25, 0);
  group.add(reliefMesh);

  // 2. Glowing 3D Summoning Halo Rings Behind the Monster (True 3D Depth!)
  const backRingOuter = new THREE.Mesh(
    new THREE.TorusGeometry(1.42, 0.032, 10, 64),
    new THREE.MeshBasicMaterial({
      color: profile.accentHex,
      transparent: true,
      opacity: 0.85,
    }),
  );
  backRingOuter.position.set(0, 0.25, -0.34);
  group.add(backRingOuter);

  const backRingInner = new THREE.Mesh(
    new THREE.TorusGeometry(1.18, 0.02, 8, 48),
    new THREE.MeshBasicMaterial({
      color: profile.secondaryHex,
      transparent: true,
      opacity: 0.65,
    }),
  );
  backRingInner.position.set(0, 0.25, -0.26);
  group.add(backRingInner);

  // 3. Tilted 3D Orbital Ring Wrapping Around the Monster (Gives strong 3D volume on swipe!)
  const orbitRing = new THREE.Mesh(
    new THREE.TorusGeometry(1.52, 0.022, 8, 64),
    new THREE.MeshBasicMaterial({
      color: profile.secondaryHex,
      transparent: true,
      opacity: 0.55,
    }),
  );
  orbitRing.position.set(0, 0.25, 0);
  orbitRing.rotation.x = Math.PI * 0.36;
  orbitRing.rotation.y = 0.3;
  group.add(orbitRing);

  // 4. Orbiting 3D Energy Shards / Overlay Units (True 3D foreground & background depth!)
  const orbPivot = new THREE.Group();
  orbPivot.position.set(0, 0.25, 0);
  group.add(orbPivot);

  const shardGeom =
    profile.style === 'XYZ'
      ? new THREE.SphereGeometry(0.11, 14, 14)
      : new THREE.OctahedronGeometry(0.1, 0);
  const shardMat = new THREE.MeshStandardMaterial({
    color: profile.secondaryHex,
    emissive: profile.accentHex,
    emissiveIntensity: 1.4,
    metalness: 0.7,
    roughness: 0.15,
  });

  const shards: { mesh: THREE.Mesh; angle: number; radius: number; yOff: number }[] = [];
  for (let i = 0; i < profile.orbCount; i++) {
    const angle = (i / profile.orbCount) * Math.PI * 2;
    const radius = profile.style === 'XYZ' ? 1.48 : 1.38 + (i % 2) * 0.22;
    const yOff = ((i % 3) - 1) * 0.38;
    const m = new THREE.Mesh(shardGeom, shardMat);
    m.position.set(Math.cos(angle) * radius, yOff, Math.sin(angle) * radius * 0.65);
    orbPivot.add(m);
    shards.push({ mesh: m, angle, radius, yOff });
  }

  return {
    group,
    accentHex: profile.accentHex,
    update: (t: number) => {
      uniforms.uTime.value = t;
      // Smooth alive hover & subtle 3D breathing
      reliefMesh.position.y = 0.25 + Math.sin(t * 2.1) * 0.08;
      backRingOuter.rotation.z = t * 0.55;
      backRingInner.rotation.z = -t * 0.9;
      orbitRing.rotation.z = t * 0.75;
      orbitRing.rotation.x = Math.PI * 0.36 + Math.sin(t * 1.1) * 0.12;

      for (const s of shards) {
        const a = s.angle + t * (profile.style === 'XYZ' ? 1.4 : 0.95);
        s.mesh.position.set(
          Math.cos(a) * s.radius,
          s.yOff + Math.sin(t * 2.6 + s.angle) * 0.14,
          Math.sin(a) * s.radius * 0.72,
        );
        s.mesh.rotation.y = t * 2.4;
        s.mesh.rotation.x = t * 1.6;
      }
    },
  };
}
