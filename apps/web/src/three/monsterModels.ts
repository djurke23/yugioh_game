import * as THREE from 'three';

export interface AnimatedMonsterRig {
  group: THREE.Group;
  accentHex: number;
  update: (t: number) => void;
}

/**
 * Resolves which iconic 3D Monster Hologram Sculpture to build for a cardId.
 * Supports Blue-Eyes, Dark Magician, Red-Eyes, Stardust Dragon, Cyber End/Twin/Dragon,
 * Elemental HERO Flame Wingman, Egyptian Gods (Obelisk/Slifer/Ra), and Millennium Relics!
 */
export function hasDedicated3DHologram(cardId?: number): boolean {
  if (!cardId) return false;
  return new Set([
    89631139, 23995346, // Blue-Eyes White / Ultimate Dragon
    46986414, 38033121, // Dark Magician / Dark Magician Girl
    74677422, 11901678, // Red-Eyes Black Dragon / Black Skull Dragon
    44508094, 60800381, 73580471, 7391448, // Stardust / Junk / Black Rose / Goyo Guardian
    1546123, 74157028, 70095154, // Cyber End / Twin / Cyber Dragon
    35809262, 61204971, // Elemental HERO Flame Wingman / Thunder Giant
    10000000, 10000010, 10000020, // Obelisk, Ra, Slifer
    5405694, 64631466, // Black Luster Soldier, Relinquished
    70781052, 77585513, // Summoned Skull, Jinzo
    84013237, 12014404, // Number 39: Utopia, Gagaga Cowboy (ZEXAL Xyz!)
  ]).has(cardId);
}

function makeProceduralTexture(kind: 'scales' | 'runes' | 'cyber', hex: number): THREE.CanvasTexture | null {
  if (typeof document === 'undefined') return null;
  const canvas = document.createElement('canvas');
  canvas.width = 128;
  canvas.height = 128;
  const ctx = canvas.getContext('2d');
  if (!ctx) return null;
  const col = `#${hex.toString(16).padStart(6, '0')}`;
  ctx.fillStyle = col;
  ctx.fillRect(0, 0, 128, 128);

  if (kind === 'scales') {
    ctx.strokeStyle = 'rgba(255,255,255,0.28)';
    ctx.lineWidth = 2;
    for (let y = 0; y < 140; y += 18) {
      for (let x = 0; x < 140; x += 22) {
        ctx.beginPath();
        ctx.arc(x + ((y / 18) % 2) * 11, y, 11, 0, Math.PI);
        ctx.stroke();
      }
    }
  } else if (kind === 'runes') {
    ctx.strokeStyle = 'rgba(251,191,36,0.45)';
    ctx.lineWidth = 2;
    for (let i = 16; i < 128; i += 28) {
      ctx.strokeRect(i - 8, i - 8, 16, 16);
      ctx.beginPath();
      ctx.arc(64, 64, i * 0.45, 0, Math.PI * 2);
      ctx.stroke();
    }
  } else {
    ctx.strokeStyle = 'rgba(56,189,248,0.45)';
    ctx.lineWidth = 2;
    for (let i = 8; i < 128; i += 16) {
      ctx.beginPath();
      ctx.moveTo(0, i);
      ctx.lineTo(128, i);
      ctx.moveTo(i, 0);
      ctx.lineTo(i, 128);
      ctx.stroke();
    }
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(2, 2);
  return tex;
}

function makeHoloMat(
  color: number,
  emissive: number,
  emissiveIntensity = 0.55,
  opacity = 0.94,
  texKind?: 'scales' | 'runes' | 'cyber',
) {
  const map = texKind ? makeProceduralTexture(texKind, color) : null;
  return new THREE.MeshStandardMaterial({
    color,
    map: map ?? undefined,
    emissive,
    emissiveIntensity,
    metalness: 0.68,
    roughness: 0.2,
    transparent: opacity < 1,
    opacity,
  });
}

function makeWireOverlay(mesh: THREE.Mesh, color: number, opacity = 0.28) {
  const edges = new THREE.EdgesGeometry(mesh.geometry, 24);
  const line = new THREE.LineSegments(
    edges,
    new THREE.LineBasicMaterial({ color, transparent: true, opacity }),
  );
  mesh.add(line);
}

/**
 * 1. BLUE-EYES WHITE DRAGON / RED-EYES / STARDUST / CYBER END — Articulated 3D Dragon Hologram!
 */
function buildDragonHologram(variant: 'blue_eyes' | 'red_eyes' | 'stardust' | 'cyber_end'): AnimatedMonsterRig {
  const root = new THREE.Group();

  const palette = {
    blue_eyes: {
      body: 0xdbeafe,
      emissive: 0x38bdf8,
      wing: 0x93c5fd,
      eye: 0x00f0ff,
      wire: 0x7dd3fc,
      accent: 0x38bdf8,
      heads: 1,
    },
    red_eyes: {
      body: 0x1e1b2e,
      emissive: 0x991b1b,
      wing: 0x450a0a,
      eye: 0xff2a44,
      wire: 0xf97316,
      accent: 0xf97316,
      heads: 1,
    },
    stardust: {
      body: 0xecfdf5,
      emissive: 0x10b981,
      wing: 0xa7f3d0,
      eye: 0x34d399,
      wire: 0x6ee7b7,
      accent: 0x10b981,
      heads: 1,
    },
    cyber_end: {
      body: 0xcbd5e1,
      emissive: 0x0284c7,
      wing: 0x38bdf8,
      eye: 0x22d3ee,
      wire: 0x38bdf8,
      accent: 0x0ea5e9,
      heads: 3,
    },
  }[variant];

  const bodyMat = makeHoloMat(
    palette.body,
    palette.emissive,
    0.42,
    0.94,
    variant === 'cyber_end' ? 'cyber' : 'scales',
  );
  const wingMat = makeHoloMat(palette.wing, palette.emissive, 0.65, 0.78);
  const eyeMat = new THREE.MeshBasicMaterial({ color: palette.eye });

  // Sculpted Torso / Chest Core
  const chest = new THREE.Mesh(new THREE.OctahedronGeometry(0.62, 1), bodyMat);
  chest.scale.set(0.85, 1.15, 0.95);
  chest.position.set(0, 0.2, 0);
  makeWireOverlay(chest, palette.wire, 0.32);
  root.add(chest);

  // Glowing Energy Core inside chest
  const core = new THREE.Mesh(
    new THREE.OctahedronGeometry(0.28, 0),
    new THREE.MeshBasicMaterial({ color: palette.eye }),
  );
  core.position.set(0, 0.24, 0.42);
  root.add(core);

  // Build 1 or 3 Dragon Heads & Curved Necks
  const headPivots: THREE.Group[] = [];
  const headOffsets =
    palette.heads === 3
      ? [
          { x: 0, y: 0.72, z: 0.15, ry: 0, rz: 0 },
          { x: -0.62, y: 0.54, z: 0.05, ry: -0.35, rz: 0.25 },
          { x: 0.62, y: 0.54, z: 0.05, ry: 0.35, rz: -0.25 },
        ]
      : [{ x: 0, y: 0.74, z: 0.1, ry: 0, rz: 0 }];

  for (const off of headOffsets) {
    const neckPivot = new THREE.Group();
    neckPivot.position.set(off.x, off.y, off.z);
    neckPivot.rotation.set(0, off.ry, off.rz);

    // Segmented neck
    for (let i = 0; i < 3; i++) {
      const seg = new THREE.Mesh(
        new THREE.CylinderGeometry(0.18 - i * 0.02, 0.22 - i * 0.02, 0.34, 6),
        bodyMat,
      );
      seg.position.set(0, i * 0.28, i * 0.12);
      seg.rotation.x = 0.28;
      makeWireOverlay(seg, palette.wire, 0.25);
      neckPivot.add(seg);
    }

    // Angular Dragon Head / Snout
    const headGroup = new THREE.Group();
    headGroup.position.set(0, 0.88, 0.44);

    const skull = new THREE.Mesh(new THREE.ConeGeometry(0.28, 0.82, 5), bodyMat);
    skull.rotation.x = Math.PI / 2 + 0.15;
    skull.scale.set(0.95, 1, 0.72);
    makeWireOverlay(skull, palette.wire, 0.38);
    headGroup.add(skull);

    // Lower Jaw
    const jaw = new THREE.Mesh(new THREE.ConeGeometry(0.18, 0.58, 4), bodyMat);
    jaw.rotation.x = Math.PI / 2 + 0.35;
    jaw.position.set(0, -0.14, 0.04);
    headGroup.add(jaw);

    // Swept Back Dragon Horns
    for (const side of [-1, 1]) {
      const horn = new THREE.Mesh(new THREE.ConeGeometry(0.06, 0.65, 4), wingMat);
      horn.position.set(side * 0.18, 0.16, -0.22);
      horn.rotation.x = -0.85;
      horn.rotation.z = side * -0.35;
      headGroup.add(horn);

      // Glowing Dragon Eye!
      const eye = new THREE.Mesh(new THREE.SphereGeometry(0.055, 8, 8), eyeMat);
      eye.position.set(side * 0.14, 0.04, 0.18);
      headGroup.add(eye);
    }

    neckPivot.add(headGroup);
    root.add(neckPivot);
    headPivots.push(neckPivot);
  }

  // Articulated Left & Right Swept Dragon Wings!
  const leftWing = new THREE.Group();
  leftWing.position.set(-0.46, 0.45, -0.15);
  const rightWing = new THREE.Group();
  rightWing.position.set(0.46, 0.45, -0.15);

  const buildWingBlade = (dir: -1 | 1) => {
    const wg = new THREE.Group();
    const shape = new THREE.Shape();
    shape.moveTo(0, 0);
    shape.lineTo(dir * 1.45, 0.92);
    shape.lineTo(dir * 1.95, 0.38);
    shape.lineTo(dir * 1.52, -0.28);
    shape.lineTo(dir * 1.05, -0.12);
    shape.lineTo(dir * 0.68, -0.58);
    shape.lineTo(0, -0.35);
    shape.closePath();

    const extrude = new THREE.ExtrudeGeometry(shape, {
      depth: 0.05,
      bevelEnabled: true,
      bevelThickness: 0.02,
      bevelSize: 0.02,
      bevelSegments: 1,
    });
    const wingMesh = new THREE.Mesh(extrude, wingMat);
    makeWireOverlay(wingMesh, palette.wire, 0.45);
    wg.add(wingMesh);

    // Metallic wing spar bone
    const spar = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.05, 1.75, 5), bodyMat);
    spar.position.set(dir * 0.72, 0.46, 0.04);
    spar.rotation.z = dir * -1.02;
    wg.add(spar);

    return wg;
  };

  leftWing.add(buildWingBlade(-1));
  rightWing.add(buildWingBlade(1));
  root.add(leftWing);
  root.add(rightWing);

  // Sweeping Articulated Tail
  const tailPivot = new THREE.Group();
  tailPivot.position.set(0, -0.36, -0.32);
  for (let i = 0; i < 5; i++) {
    const tSeg = new THREE.Mesh(
      new THREE.ConeGeometry(0.22 - i * 0.034, 0.42, 5),
      bodyMat,
    );
    tSeg.position.set(0, -0.22 - i * 0.24, -0.18 - i * 0.22);
    tSeg.rotation.x = -2.25;
    makeWireOverlay(tSeg, palette.wire, 0.25);
    tailPivot.add(tSeg);
  }
  root.add(tailPivot);

  // Stardust Synchro Halo or Cyber Energy Ring
  let haloRing: THREE.Mesh | null = null;
  if (variant === 'stardust' || variant === 'cyber_end') {
    haloRing = new THREE.Mesh(
      new THREE.TorusGeometry(1.45, 0.032, 8, 48),
      new THREE.MeshBasicMaterial({
        color: palette.eye,
        transparent: true,
        opacity: 0.75,
      }),
    );
    haloRing.position.set(0, 0.45, -0.35);
    root.add(haloRing);
  }

  return {
    group: root,
    accentHex: palette.accent,
    update: (t: number) => {
      root.position.y = Math.sin(t * 2.1) * 0.14;
      // Graceful 3D dragon wing flapping!
      const flap = Math.sin(t * 3.1) * 0.36;
      leftWing.rotation.y = 0.25 + flap;
      leftWing.rotation.z = flap * 0.32;
      rightWing.rotation.y = -0.25 - flap;
      rightWing.rotation.z = -flap * 0.32;
      // Subtle head breathing & tail sway
      headPivots.forEach((hp, i) => {
        hp.rotation.x = Math.sin(t * 2.4 + i) * 0.08;
      });
      tailPivot.rotation.y = Math.sin(t * 2.6) * 0.18;
      core.scale.setScalar(1 + Math.sin(t * 5) * 0.15);
      if (haloRing) {
        haloRing.rotation.z = t * 1.1;
      }
    },
  };
}

/**
 * 2. DARK MAGICIAN — Sculpted 3D Spellcaster + Dark Magic Circle + Levitating Staff!
 */
function buildDarkMagicianHologram(): AnimatedMonsterRig {
  const root = new THREE.Group();
  const cloakMat = makeHoloMat(0x5b21b6, 0x7c3aed, 0.48, 0.94, 'runes');
  const armorMat = makeHoloMat(0xc4b5fd, 0x8b5cf6, 0.35, 0.95);
  const goldMat = makeHoloMat(0xfbbf24, 0xd97706, 0.55, 0.96);
  const orbMat = new THREE.MeshBasicMaterial({ color: 0x34d399 });

  // Flowing Arcane Robe Body
  const robe = new THREE.Mesh(new THREE.ConeGeometry(0.68, 1.55, 7), cloakMat);
  robe.position.set(0, -0.15, 0);
  makeWireOverlay(robe, 0xc084fc, 0.32);
  root.add(robe);

  // Armored Pauldrons (Shoulders)
  for (const side of [-1, 1]) {
    const sh = new THREE.Mesh(new THREE.ConeGeometry(0.32, 0.52, 5), armorMat);
    sh.position.set(side * 0.54, 0.52, 0.04);
    sh.rotation.z = side * -0.95;
    makeWireOverlay(sh, 0xfbbf24, 0.35);
    root.add(sh);
  }

  // Head + Glowing Eyes
  const head = new THREE.Mesh(new THREE.OctahedronGeometry(0.26, 1), armorMat);
  head.position.set(0, 0.78, 0.05);
  root.add(head);

  for (const side of [-1, 1]) {
    const eye = new THREE.Mesh(new THREE.SphereGeometry(0.038, 6, 6), orbMat);
    eye.position.set(side * 0.09, 0.79, 0.25);
    root.add(eye);
  }

  // Iconic Swept Tall Wizard Hat!
  const hatBrim = new THREE.Mesh(new THREE.CylinderGeometry(0.56, 0.62, 0.07, 8), goldMat);
  hatBrim.position.set(0, 0.98, 0.02);
  hatBrim.rotation.x = -0.15;
  root.add(hatBrim);

  const hatCone = new THREE.Mesh(new THREE.ConeGeometry(0.36, 1.05, 6), cloakMat);
  hatCone.position.set(0, 1.48, -0.12);
  hatCone.rotation.x = -0.34;
  makeWireOverlay(hatCone, 0xfbbf24, 0.45);
  root.add(hatCone);

  // Levitating Dark Magic Staff with Glowing Green Crystal Orb
  const staffGroup = new THREE.Group();
  staffGroup.position.set(0.76, 0.3, 0.35);
  const rod = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.04, 2.0, 8), goldMat);
  staffGroup.add(rod);
  const staffOrb = new THREE.Mesh(new THREE.OctahedronGeometry(0.22, 1), orbMat);
  staffOrb.position.set(0, 1.08, 0);
  staffGroup.add(staffOrb);
  const staffRing = new THREE.Mesh(new THREE.TorusGeometry(0.3, 0.03, 6, 24), goldMat);
  staffRing.position.set(0, 1.08, 0);
  staffGroup.add(staffRing);
  root.add(staffGroup);

  // Iconic Spinning 3D DARK MAGIC CIRCLE behind him!
  const magicCircle = new THREE.Group();
  magicCircle.position.set(0, 0.45, -0.58);
  const outerRing = new THREE.Mesh(
    new THREE.TorusGeometry(1.38, 0.035, 8, 48),
    new THREE.MeshBasicMaterial({ color: 0x34d399, transparent: true, opacity: 0.8 }),
  );
  const innerRing = new THREE.Mesh(
    new THREE.TorusGeometry(1.06, 0.025, 8, 36),
    new THREE.MeshBasicMaterial({ color: 0xfbbf24, transparent: true, opacity: 0.78 }),
  );
  const hexRune = new THREE.Mesh(
    new THREE.RingGeometry(0.95, 1.02, 6),
    new THREE.MeshBasicMaterial({
      color: 0xc084fc,
      side: THREE.DoubleSide,
      transparent: true,
      opacity: 0.65,
    }),
  );
  magicCircle.add(outerRing, innerRing, hexRune);
  root.add(magicCircle);

  return {
    group: root,
    accentHex: 0xa855f7,
    update: (t: number) => {
      root.position.y = Math.sin(t * 2.0) * 0.12;
      magicCircle.rotation.z = t * 0.9;
      staffGroup.position.y = 0.3 + Math.sin(t * 3.0) * 0.12;
      staffRing.rotation.y = t * 2.5;
      staffOrb.scale.setScalar(1 + Math.sin(t * 5) * 0.14);
    },
  };
}

/**
 * 3. ELEMENTAL HERO FLAME WINGMAN / EGYPTIAN GOD / MILLENNIUM GUARDIAN
 */
function buildHeroOrGodHologram(variant: 'hero' | 'god' | 'millennium'): AnimatedMonsterRig {
  const root = new THREE.Group();
  const cfg = {
    hero: { primary: 0xef4444, secondary: 0x10b981, glow: 0xfbbf24, accent: 0xef4444 },
    god: { primary: 0xf59e0b, secondary: 0x7c3aed, glow: 0xfef08a, accent: 0xfbbf24 },
    millennium: { primary: 0xf59e0b, secondary: 0x3b0764, glow: 0xfde047, accent: 0xfbbf24 },
  }[variant];

  const mat1 = makeHoloMat(cfg.primary, cfg.primary, 0.45, 0.95);
  const mat2 = makeHoloMat(cfg.secondary, cfg.glow, 0.55, 0.85);
  const glowMat = new THREE.MeshBasicMaterial({ color: cfg.glow });

  if (variant === 'millennium') {
    // 3D Floating Golden Millennium Pyramid!
    const pyramid = new THREE.Mesh(new THREE.ConeGeometry(0.95, 1.45, 4), mat1);
    pyramid.rotation.x = Math.PI;
    pyramid.position.y = 0.25;
    makeWireOverlay(pyramid, 0xfef08a, 0.65);
    root.add(pyramid);

    const halo = new THREE.Mesh(
      new THREE.TorusGeometry(1.35, 0.035, 8, 48),
      glowMat,
    );
    halo.position.y = 0.25;
    root.add(halo);

    return {
      group: root,
      accentHex: cfg.accent,
      update: (t: number) => {
        pyramid.rotation.y = t * 0.8;
        root.position.y = Math.sin(t * 2.2) * 0.14;
        halo.rotation.x = t * 0.7;
        halo.rotation.y = t * 0.5;
      },
    };
  }

  // Hero / Egyptian God Armored Torso & Soaring Wings
  const torso = new THREE.Mesh(new THREE.OctahedronGeometry(0.62, 1), mat1);
  torso.scale.set(0.95, 1.3, 0.75);
  torso.position.y = 0.25;
  makeWireOverlay(torso, cfg.glow, 0.4);
  root.add(torso);

  const helm = new THREE.Mesh(new THREE.ConeGeometry(0.32, 0.62, 5), mat2);
  helm.position.y = 1.15;
  makeWireOverlay(helm, cfg.glow, 0.45);
  root.add(helm);

  const leftWing = new THREE.Mesh(new THREE.ConeGeometry(0.45, 1.85, 4), mat2);
  leftWing.position.set(-0.98, 0.58, -0.18);
  leftWing.rotation.z = 1.05;
  makeWireOverlay(leftWing, cfg.glow, 0.4);
  root.add(leftWing);

  const rightWing = new THREE.Mesh(new THREE.ConeGeometry(0.45, 1.85, 4), mat2);
  rightWing.position.set(0.98, 0.58, -0.18);
  rightWing.rotation.z = -1.05;
  makeWireOverlay(rightWing, cfg.glow, 0.4);
  root.add(rightWing);

  const auraRing = new THREE.Mesh(
    new THREE.TorusGeometry(1.3, 0.032, 8, 42),
    glowMat,
  );
  auraRing.position.set(0, 0.35, -0.35);
  root.add(auraRing);

  return {
    group: root,
    accentHex: cfg.accent,
    update: (t: number) => {
      root.position.y = Math.sin(t * 2.2) * 0.14;
      const flap = Math.sin(t * 3.3) * 0.22;
      leftWing.rotation.y = flap;
      rightWing.rotation.y = -flap;
      auraRing.rotation.z = t * 1.2;
    },
  };
}

export function buildMonsterHologramForCard(cardId: number): AnimatedMonsterRig {
  if (cardId === 89631139 || cardId === 23995346) {
    return buildDragonHologram('blue_eyes');
  }
  if (cardId === 74677422 || cardId === 11901678) {
    return buildDragonHologram('red_eyes');
  }
  if (cardId === 44508094 || cardId === 60800381) {
    return buildDragonHologram('stardust');
  }
  if (cardId === 1546123 || cardId === 74157028 || cardId === 70095154) {
    return buildDragonHologram('cyber_end');
  }
  if (cardId === 46986414 || cardId === 38033121) {
    return buildDarkMagicianHologram();
  }
  if (cardId === 35809262 || cardId === 61204971 || cardId === 5405694) {
    return buildHeroOrGodHologram('hero');
  }
  if (cardId === 10000000 || cardId === 10000010 || cardId === 10000020 || cardId === 84013237 || cardId === 12014404) {
    return buildHeroOrGodHologram('god');
  }
  return buildHeroOrGodHologram('millennium');
}
