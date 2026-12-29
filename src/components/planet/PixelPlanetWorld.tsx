import React, { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import {
  Sparkles,
  User,
  Car,
  Ship,
  CableCar,
  Compass,
  Star,
  Sun,
  Moon,
  ArrowLeft,
  Eye,
  X,
} from 'lucide-react';

// Synthesized Web Audio Foley Engine for Tactile [F] Interactions (Zero external assets)
class PlanetSFX {
  private ctx: AudioContext | null = null;
  private ensure() {
    if (!this.ctx) {
      const AC = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      this.ctx = new AC();
    }
    if (this.ctx.state === 'suspended') this.ctx.resume();
    return this.ctx;
  }
  playTone(freq: number, dur: number, type: OscillatorType = 'sine', vol = 0.12, endFreq?: number, delay = 0) {
    try {
      const ctx = this.ensure();
      const t0 = ctx.currentTime + delay;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = type;
      osc.frequency.setValueAtTime(freq, t0);
      if (endFreq) osc.frequency.exponentialRampToValueAtTime(endFreq, t0 + dur);
      gain.gain.setValueAtTime(0.0001, t0);
      gain.gain.linearRampToValueAtTime(vol, t0 + 0.02);
      gain.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(t0);
      osc.stop(t0 + dur + 0.02);
    } catch {}
  }
  playChord(freqs: number[], dur = 0.55, type: OscillatorType = 'triangle', vol = 0.08) {
    freqs.forEach((f, idx) => this.playTone(f, dur, type, vol, undefined, idx * 0.055));
  }
  playPortal() {
    this.playTone(220, 0.9, 'sine', 0.14, 880, 0);
    this.playChord([440, 554.37, 659.25, 880], 0.9, 'triangle', 0.07);
  }
  playCar() {
    this.playTone(95, 0.28, 'sawtooth', 0.09, 210, 0);
    this.playTone(190, 0.25, 'triangle', 0.08, 320, 0.14);
  }
  playBoat() {
    this.playChord([293.66, 369.99, 440, 587.33], 0.65, 'sine', 0.08);
  }
  playBottle() {
    this.playTone(520, 0.12, 'sine', 0.12, 980, 0);
    this.playChord([523.25, 659.25, 783.99, 1046.5], 0.7, 'sine', 0.07);
  }
  playLighthouse() {
    this.playTone(164.81, 1.1, 'triangle', 0.14, 329.63, 0);
    this.playChord([329.63, 493.88, 659.25], 1.0, 'sine', 0.08);
  }
  playAurora() {
    this.playChord([261.63, 329.63, 392.0, 493.88, 587.33, 783.99], 1.2, 'sine', 0.06);
  }
  playStar(count: number) {
    const scale = [523.25, 587.33, 659.25, 783.99, 880, 1046.5];
    const base = scale[count % scale.length];
    this.playTone(base, 0.22, 'sine', 0.11, base * 1.5);
  }
  playJump() {
    this.playTone(260, 0.16, 'sine', 0.08, 440);
  }
  playBounce(intensity = 1) {
    const f = 150 + Math.min(220, intensity * 180);
    this.playTone(f, 0.11, 'sine', Math.min(0.11, 0.04 + intensity * 0.06), f * 0.6);
  }
}

const planetSFX = new PlanetSFX();

const PLANET_LANDMARKS = [
  { id: 'home', name: '暖木书屋', desc: '返回引力星轨首页 (/)', dir: [0, 1, 0.06] as [number, number, number], href: '/' },
  { id: 'portfolio', name: '造物光刻馆', desc: '进入造物作品展线 (/portfolio)', dir: [0.34, 0.91, 0.24] as [number, number, number], href: '/portfolio' },
  { id: 'effects', name: '动效与AI Wiki塔', desc: '进入 92+ 动效标本展 & 690+ AI Wiki (/effects)', dir: [-0.34, 0.91, 0.24] as [number, number, number], href: '/effects' },
  { id: 'equator', name: '赤道灯塔', desc: '灯塔脉冲 / 思考季刊 (/posts)', dir: [0.06, 0.08, 1] as [number, number, number], href: '/posts' },
  { id: 'sea', name: '东海壁纸码头', desc: '漂流瓶 / 沉浸壁纸馆 (/entertain/gallery)', dir: [0.84, 0.54, 0.05] as [number, number, number], href: '/entertain/gallery' },
  { id: 'postbox', name: '星图邮局', desc: '留言板与灵感星图 (/messageboard)', dir: [-0.88, 0.12, 0.45] as [number, number, number], href: '/messageboard' },
  { id: 'snow', name: '南极观景站', desc: '极光天幕 / 正式简历 (/resume/)', dir: [0, -0.94, 0.34] as [number, number, number], href: '/resume/' },
];

export interface PlanetSkin {
  id: string;
  name: string;
  sprite: string;
  head: string;
  torso: string;
  legs: string;
  accent: string;
  earStyle?: 'cat' | 'bear' | 'fox' | 'sprout';
}

export const PLANET_SKINS: PlanetSkin[] = [
  { id: 'cat', name: '暖橘旅猫 · 派派风', sprite: '', head: '#F59E0B', torso: '#FFFBEB', legs: '#78350F', accent: '#EA580C', earStyle: 'cat' },
  { id: 'ceramic', name: '暖瓷星旅人', sprite: '', head: '#FAF7F2', torso: '#27272A', legs: '#18181B', accent: '#2DD4BF', earStyle: 'sprout' },
  { id: 'panda', name: '竹林小熊猫', sprite: '', head: '#F8FAFC', torso: '#1E293B', legs: '#0F172A', accent: '#34D399', earStyle: 'bear' },
  { id: 'fox', name: '秋日赤狐', sprite: '', head: '#EA580C', torso: '#FEF3C7', legs: '#431407', accent: '#F59E0B', earStyle: 'fox' },
  { id: 'night', name: '暗夜星使', sprite: '', head: '#1E1B4B', torso: '#312E81', legs: '#0F172A', accent: '#C084FC', earStyle: 'sprout' },
  { id: 'snow', name: '南极雪灵', sprite: '', head: '#E0F2FE', torso: '#0284C7', legs: '#0C4A6E', accent: '#FDE047', earStyle: 'bear' },
];

// Landmarks defined above alongside PlanetSFX

type MoveMode = 'walk' | 'swim' | 'car' | 'boat' | 'cable' | 'climb';

const DRIFT_BOTTLES = [
  '🌊 漂流瓶：「用 AI 重新定义产品边界，把确定性留给人。」',
  '🍾 漂流瓶：「少即是多，留白越干净，造物越有呼吸感。」',
  '✨ 漂流瓶：「AI Wiki (aiwiki.ldddd.eu.org) 已收录 690+ 视觉与动效术语标本，支持一键复制提示词。」',
  '🐱 漂流瓶：「身后的橘白小猫是派派，陪你走完每一寸星球弧线。」',
];

// =========================================================================
// HIGH-CRAFT HERO ARCHITECTURE & CHARACTER BUILDERS (Dedicated Polygon Budget)
// =========================================================================

function buildHeroCabin(isNight: boolean): { group: THREE.Group; smokeOrigin: THREE.Vector3 } {
  const g = new THREE.Group();

  const stoneMat = new THREE.MeshStandardMaterial({ color: 0x9ca3af, roughness: 0.9, flatShading: true });
  const timberMat = new THREE.MeshStandardMaterial({ color: 0xb47b4e, roughness: 0.78, flatShading: true });
  const darkBeamMat = new THREE.MeshStandardMaterial({ color: 0x5c3a21, roughness: 0.82 });
  const creamWallMat = new THREE.MeshStandardMaterial({ color: 0xfef7ec, roughness: 0.85 });
  const roofMat = new THREE.MeshStandardMaterial({ color: 0xc85a32, roughness: 0.72, flatShading: true });
  const glowMat = new THREE.MeshStandardMaterial({
    color: 0xfef08a,
    emissive: 0xf59e0b,
    emissiveIntensity: isNight ? 1.7 : 0.45,
    roughness: 0.3,
  });

  // Layered stone plinth + steps
  const base = new THREE.Mesh(new THREE.BoxGeometry(6.4, 0.7, 5.6), stoneMat);
  base.position.y = 0.35;
  base.castShadow = true;
  base.receiveShadow = true;
  g.add(base);

  const step1 = new THREE.Mesh(new THREE.BoxGeometry(2.2, 0.35, 1.0), stoneMat);
  step1.position.set(0, 0.18, 3.15);
  step1.receiveShadow = true;
  g.add(step1);

  // Main plaster & timber-framed cabin body
  const walls = new THREE.Mesh(new THREE.BoxGeometry(5.2, 3.0, 4.4), creamWallMat);
  walls.position.y = 2.2;
  walls.castShadow = true;
  walls.receiveShadow = true;
  g.add(walls);

  // Corner timber beams + horizontal belt
  const cornerCoords = [
    [-2.58, -2.18],
    [2.58, -2.18],
    [-2.58, 2.18],
    [2.58, 2.18],
  ];
  cornerCoords.forEach(([cx, cz]) => {
    const post = new THREE.Mesh(new THREE.BoxGeometry(0.28, 3.1, 0.28), darkBeamMat);
    post.position.set(cx, 2.2, cz);
    post.castShadow = true;
    g.add(post);
  });

  // Pitched Gable Roof (2 angled slabs with generous eaves)
  const roofL = new THREE.Mesh(new THREE.BoxGeometry(3.8, 0.26, 5.4), roofMat);
  roofL.position.set(-1.55, 4.55, 0);
  roofL.rotation.z = 0.62;
  roofL.castShadow = true;
  g.add(roofL);

  const roofR = new THREE.Mesh(new THREE.BoxGeometry(3.8, 0.26, 5.4), roofMat);
  roofR.position.set(1.55, 4.55, 0);
  roofR.rotation.z = -0.62;
  roofR.castShadow = true;
  g.add(roofR);

  // Roof ridge beam + gable triangles
  const ridge = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.32, 5.55), darkBeamMat);
  ridge.position.set(0, 5.65, 0);
  g.add(ridge);

  const gableGeo = new THREE.ConeGeometry(2.65, 2.0, 4);
  const gable = new THREE.Mesh(gableGeo, timberMat);
  gable.scale.set(1.0, 1.0, 0.08);
  gable.rotation.y = Math.PI / 4;
  gable.position.set(0, 4.65, 2.15);
  g.add(gable);
  const gableBack = gable.clone();
  gableBack.position.z = -2.15;
  g.add(gableBack);

  // Brick Chimney
  const chimney = new THREE.Mesh(new THREE.BoxGeometry(0.75, 2.1, 0.75), stoneMat);
  chimney.position.set(1.5, 5.3, -1.1);
  chimney.castShadow = true;
  g.add(chimney);
  const chimneyCap = new THREE.Mesh(new THREE.BoxGeometry(0.95, 0.2, 0.95), darkBeamMat);
  chimneyCap.position.set(1.5, 6.4, -1.1);
  g.add(chimneyCap);

  // Arched Warm Wooden Door + Brass Handle + Porch Canopy
  const doorFrame = new THREE.Mesh(new THREE.BoxGeometry(1.45, 2.1, 0.22), darkBeamMat);
  doorFrame.position.set(0, 1.75, 2.22);
  g.add(doorFrame);
  const doorPanel = new THREE.Mesh(new THREE.BoxGeometry(1.18, 1.9, 0.26), timberMat);
  doorPanel.position.set(0, 1.72, 2.24);
  g.add(doorPanel);
  const doorGlass = new THREE.Mesh(new THREE.BoxGeometry(0.55, 0.65, 0.28), glowMat);
  doorGlass.position.set(0, 2.15, 2.25);
  g.add(doorGlass);

  // Glowing Paned Windows + Flower Boxes
  [-1.65, 1.65].forEach((wx) => {
    const winFrame = new THREE.Mesh(new THREE.BoxGeometry(1.08, 1.08, 0.18), darkBeamMat);
    winFrame.position.set(wx, 2.35, 2.22);
    g.add(winFrame);
    const pane = new THREE.Mesh(new THREE.BoxGeometry(0.86, 0.86, 0.22), glowMat);
    pane.position.set(wx, 2.35, 2.23);
    g.add(pane);
    const flowerBox = new THREE.Mesh(new THREE.BoxGeometry(1.12, 0.26, 0.34), timberMat);
    flowerBox.position.set(wx, 1.72, 2.35);
    g.add(flowerBox);
    const blooms = new THREE.Mesh(
      new THREE.BoxGeometry(0.95, 0.2, 0.24),
      new THREE.MeshStandardMaterial({ color: 0xf43f5e, roughness: 0.8 })
    );
    blooms.position.set(wx, 1.9, 2.35);
    g.add(blooms);
  });

  // Warm Hanging Porch Lantern + Real PointLight
  const lantern = new THREE.Mesh(new THREE.OctahedronGeometry(0.22, 0), glowMat);
  lantern.position.set(0.95, 2.95, 2.6);
  g.add(lantern);

  const cabinLight = new THREE.PointLight(0xffb84d, isNight ? 9 : 2.5, 20, 1.6);
  cabinLight.position.set(0, 3.0, 3.6);
  g.add(cabinLight);

  return { group: g, smokeOrigin: new THREE.Vector3(1.5, 6.65, -1.1) };
}

function buildEquatorLighthouse(isNight: boolean): { group: THREE.Group; beacon: THREE.Object3D } {
  const g = new THREE.Group();
  const whiteMat = new THREE.MeshStandardMaterial({ color: 0xfaf7f2, roughness: 0.72, flatShading: true });
  const redMat = new THREE.MeshStandardMaterial({ color: 0xd94f22, roughness: 0.68, flatShading: true });
  const ironMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.45, metalness: 0.4 });
  const glassMat = new THREE.MeshStandardMaterial({
    color: 0xfef9c3,
    emissive: 0xfacc15,
    emissiveIntensity: isNight ? 1.8 : 0.5,
    transparent: true,
    opacity: 0.88,
  });

  // Octagonal Stone Base
  const base = new THREE.Mesh(new THREE.CylinderGeometry(2.3, 2.8, 1.1, 8), ironMat);
  base.position.y = 0.55;
  base.castShadow = true;
  g.add(base);

  // Striped Tapered Tower (4 alternating bands)
  const bands = [
    { rTop: 1.85, rBot: 2.15, y: 2.1, mat: whiteMat },
    { rTop: 1.55, rBot: 1.85, y: 4.1, mat: redMat },
    { rTop: 1.28, rBot: 1.55, y: 6.1, mat: whiteMat },
    { rTop: 1.05, rBot: 1.28, y: 7.9, mat: redMat },
  ];
  bands.forEach((b) => {
    const seg = new THREE.Mesh(new THREE.CylinderGeometry(b.rTop, b.rBot, 2.0, 8), b.mat);
    seg.position.y = b.y;
    seg.castShadow = true;
    g.add(seg);
  });

  // Observation Gallery Deck + Iron Railing
  const deck = new THREE.Mesh(new THREE.CylinderGeometry(1.55, 1.2, 0.35, 8), ironMat);
  deck.position.y = 9.0;
  g.add(deck);

  // Glass Lantern Room
  const lanternRoom = new THREE.Mesh(new THREE.CylinderGeometry(0.92, 0.92, 1.4, 8), glassMat);
  lanternRoom.position.y = 9.85;
  g.add(lanternRoom);

  // Copper Dome Cap
  const cap = new THREE.Mesh(new THREE.ConeGeometry(1.15, 1.1, 8), redMat);
  cap.position.y = 11.1;
  g.add(cap);

  // Rotating Lighthouse Beam Pivot
  const beacon = new THREE.Group();
  beacon.position.y = 9.85;
  const beamMat = new THREE.MeshBasicMaterial({
    color: 0xfef08a,
    transparent: true,
    opacity: isNight ? 0.22 : 0.08,
    depthWrite: false,
    side: THREE.DoubleSide,
  });
  const beam1 = new THREE.Mesh(new THREE.ConeGeometry(2.6, 16, 12, 1, true), beamMat);
  beam1.rotation.z = -Math.PI / 2;
  beam1.position.x = 8.4;
  beacon.add(beam1);
  const beam2 = beam1.clone();
  beam2.rotation.z = Math.PI / 2;
  beam2.position.x = -8.4;
  beacon.add(beam2);
  g.add(beacon);

  const lhLight = new THREE.PointLight(0xfde047, isNight ? 8 : 2, 22, 1.5);
  lhLight.position.y = 9.9;
  g.add(lhLight);

  return { group: g, beacon };
}

function buildHarborPier(isNight: boolean): THREE.Group {
  const g = new THREE.Group();
  const woodMat = new THREE.MeshStandardMaterial({ color: 0x92623a, roughness: 0.85, flatShading: true });
  const darkWood = new THREE.MeshStandardMaterial({ color: 0x5c3b20, roughness: 0.9 });
  const lampGlow = new THREE.MeshStandardMaterial({
    color: 0xfef08a,
    emissive: 0xf59e0b,
    emissiveIntensity: isNight ? 1.6 : 0.4,
  });

  // Wooden plank deck
  const deck = new THREE.Mesh(new THREE.BoxGeometry(3.4, 0.28, 7.2), woodMat);
  deck.position.set(0, 1.1, 0);
  deck.castShadow = true;
  deck.receiveShadow = true;
  g.add(deck);

  // Support pilings
  [-1.4, 1.4].forEach((px) => {
    [-3.0, -1.0, 1.0, 3.0].forEach((pz) => {
      const post = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.2, 2.2, 6), darkWood);
      post.position.set(px, 0.45, pz);
      g.add(post);
    });
  });

  // Harbor Lantern Post
  const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.12, 3.2, 6), darkWood);
  pole.position.set(1.3, 2.7, 2.9);
  g.add(pole);
  const lamp = new THREE.Mesh(new THREE.OctahedronGeometry(0.28, 0), lampGlow);
  lamp.position.set(1.3, 4.35, 2.9);
  g.add(lamp);

  return g;
}

function buildArcticObservatory(isNight: boolean): THREE.Group {
  const g = new THREE.Group();
  const steelMat = new THREE.MeshStandardMaterial({ color: 0xe2e8f0, roughness: 0.35, metalness: 0.35 });
  const glassMat = new THREE.MeshStandardMaterial({
    color: 0xbae6fd,
    roughness: 0.12,
    metalness: 0.1,
    transparent: true,
    opacity: 0.55,
  });
  const warmCoreMat = new THREE.MeshStandardMaterial({
    color: 0xfde68a,
    emissive: 0xf59e0b,
    emissiveIntensity: isNight ? 1.5 : 0.4,
  });

  const platform = new THREE.Mesh(new THREE.CylinderGeometry(3.6, 4.1, 0.7, 12), steelMat);
  platform.position.y = 0.35;
  platform.receiveShadow = true;
  g.add(platform);

  const dome = new THREE.Mesh(new THREE.SphereGeometry(2.6, 12, 8, 0, Math.PI * 2, 0, Math.PI / 2), glassMat);
  dome.position.y = 0.7;
  g.add(dome);

  const core = new THREE.Mesh(new THREE.CylinderGeometry(1.1, 1.3, 1.4, 8), warmCoreMat);
  core.position.y = 1.4;
  g.add(core);

  const obsLight = new THREE.PointLight(0x7dd3fc, isNight ? 7 : 2, 18, 1.5);
  obsLight.position.y = 2.4;
  g.add(obsLight);

  return g;
}

function buildCraftedHero(skin: PlanetSkin) {
  const group = new THREE.Group();
  const bodyPivot = new THREE.Group();
  group.add(bodyPivot);

  const headMat = new THREE.MeshStandardMaterial({ color: skin.head, roughness: 0.6 });
  const torsoMat = new THREE.MeshStandardMaterial({ color: skin.torso, roughness: 0.65 });
  const legMat = new THREE.MeshStandardMaterial({ color: skin.legs, roughness: 0.7 });
  const accentMat = new THREE.MeshStandardMaterial({ color: skin.accent, roughness: 0.55 });
  const eyeMat = new THREE.MeshStandardMaterial({ color: 0x18181b, roughness: 0.2 });
  const whiteMat = new THREE.MeshBasicMaterial({ color: 0xffffff });
  const blushMat = new THREE.MeshBasicMaterial({ color: 0xfdba74, transparent: true, opacity: 0.65 });

  // Ground contact shadow disc
  const shadowDisc = new THREE.Mesh(
    new THREE.CircleGeometry(0.68, 16),
    new THREE.MeshBasicMaterial({ color: 0x000000, transparent: true, opacity: 0.24, depthWrite: false })
  );
  shadowDisc.rotation.x = -Math.PI / 2;
  shadowDisc.position.y = 0.04;
  group.add(shadowDisc);

  // Rounded Stylized Head
  const headGroup = new THREE.Group();
  headGroup.position.y = 1.92;
  const head = new THREE.Mesh(new THREE.SphereGeometry(0.56, 14, 12), headMat);
  head.scale.set(1.05, 0.94, 0.98);
  head.castShadow = true;
  headGroup.add(head);

  // Expressive Eyes with Catchlights
  [-0.2, 0.2].forEach((ex) => {
    const eye = new THREE.Mesh(new THREE.SphereGeometry(0.085, 8, 8), eyeMat);
    eye.position.set(ex, 0.04, 0.49);
    headGroup.add(eye);
    const sparkle = new THREE.Mesh(new THREE.SphereGeometry(0.03, 6, 6), whiteMat);
    sparkle.position.set(ex + 0.025, 0.07, 0.55);
    headGroup.add(sparkle);
    const blush = new THREE.Mesh(new THREE.SphereGeometry(0.075, 8, 6), blushMat);
    blush.scale.set(1.3, 0.6, 0.3);
    blush.position.set(ex * 1.48, -0.1, 0.48);
    headGroup.add(blush);
  });

  // Cute Ears / Sprout Accent
  const earL = new THREE.Mesh(new THREE.ConeGeometry(0.18, 0.34, 4), headMat);
  earL.position.set(-0.34, 0.48, 0.02);
  earL.rotation.z = 0.32;
  const earR = new THREE.Mesh(new THREE.ConeGeometry(0.18, 0.34, 4), headMat);
  earR.position.set(0.34, 0.48, 0.02);
  earR.rotation.z = -0.32;
  headGroup.add(earL, earR);

  bodyPivot.add(headGroup);

  // Cozy Scarf + Flowing Tail
  const scarf = new THREE.Mesh(new THREE.TorusGeometry(0.42, 0.13, 8, 16), accentMat);
  scarf.rotation.x = Math.PI / 2;
  scarf.position.y = 1.46;
  bodyPivot.add(scarf);

  const scarfTail = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.52, 0.1), accentMat);
  scarfTail.position.set(0.26, 1.24, -0.34);
  scarfTail.rotation.x = 0.28;
  bodyPivot.add(scarfTail);

  // Torso + Explorer Backpack
  const torso = new THREE.Mesh(new THREE.CapsuleGeometry(0.38, 0.45, 6, 12), torsoMat);
  torso.position.y = 1.02;
  torso.castShadow = true;
  bodyPivot.add(torso);

  const pack = new THREE.Mesh(new THREE.BoxGeometry(0.54, 0.62, 0.32), accentMat);
  pack.position.set(0, 1.06, -0.42);
  pack.castShadow = true;
  bodyPivot.add(pack);

  // Articulated Arms & Legs
  const armL = new THREE.Mesh(new THREE.CapsuleGeometry(0.12, 0.46, 4, 8), torsoMat);
  armL.position.set(-0.5, 1.05, 0);
  const armR = new THREE.Mesh(new THREE.CapsuleGeometry(0.12, 0.46, 4, 8), torsoMat);
  armR.position.set(0.5, 1.05, 0);
  const legL = new THREE.Mesh(new THREE.CapsuleGeometry(0.15, 0.36, 4, 8), legMat);
  legL.position.set(-0.2, 0.38, 0);
  const legR = new THREE.Mesh(new THREE.CapsuleGeometry(0.15, 0.36, 4, 8), legMat);
  legR.position.set(0.2, 0.38, 0);

  bodyPivot.add(armL, armR, legL, legR);

  return { group, bodyPivot, headMat, torsoMat, legMat, accentMat, armL, armR, legL, legR, scarfTail };
}

function buildCompanionCat() {
  const g = new THREE.Group();
  const orangeMat = new THREE.MeshStandardMaterial({ color: 0xf59e0b, roughness: 0.65 });
  const whiteMat = new THREE.MeshStandardMaterial({ color: 0xfffbeb, roughness: 0.7 });
  const eyeMat = new THREE.MeshBasicMaterial({ color: 0x18181b });

  const body = new THREE.Mesh(new THREE.CapsuleGeometry(0.24, 0.42, 6, 10), orangeMat);
  body.rotation.x = Math.PI / 2;
  body.position.y = 0.34;
  body.castShadow = true;
  g.add(body);

  const head = new THREE.Mesh(new THREE.SphereGeometry(0.28, 10, 10), orangeMat);
  head.position.set(0, 0.56, 0.34);
  g.add(head);

  const muzzle = new THREE.Mesh(new THREE.SphereGeometry(0.14, 8, 8), whiteMat);
  muzzle.position.set(0, 0.5, 0.54);
  g.add(muzzle);

  [-0.1, 0.1].forEach((ex) => {
    const eye = new THREE.Mesh(new THREE.SphereGeometry(0.045, 6, 6), eyeMat);
    eye.position.set(ex, 0.6, 0.58);
    g.add(eye);
    const ear = new THREE.Mesh(new THREE.ConeGeometry(0.09, 0.18, 4), orangeMat);
    ear.position.set(ex * 1.7, 0.82, 0.32);
    g.add(ear);
  });

  const tail = new THREE.Mesh(new THREE.CapsuleGeometry(0.05, 0.38, 4, 6), orangeMat);
  tail.position.set(0, 0.52, -0.38);
  tail.rotation.x = -0.65;
  g.add(tail);

  return { group: g, tail };
}

export const PixelPlanetWorld: React.FC = () => {
  const mountRef = useRef<HTMLDivElement>(null);
  const [skinIdx, setSkinIdx] = useState(0);
  const [moveMode, setMoveMode] = useState<MoveMode>('walk');
  const [promptText, setPromptText] = useState<string | null>(null);
  const [toastMsg, setToastMsg] = useState<string | null>(null);
  const [starsCollected, setStarsCollected] = useState(0);
  const [isNight, setIsNight] = useState(false);
  const [doorLabel, setDoorLabel] = useState('返回引力星轨首页');
  const [enteringHome, setEnteringHome] = useState(false);
  const [showOverview, setShowOverview] = useState(false);
  const [showSkinModal, setShowSkinModal] = useState(false);
  const [bottleLetter, setBottleLetter] = useState<string | null>(null);
  const [activePromptKind, setActivePromptKind] = useState<string | null>(null);

  const keysRef = useRef<Record<string, boolean>>({});
  const interactTriggerRef = useRef<() => void>(() => {});
  const teleportRef = useRef<(dir: [number, number, number], label: string) => void>(() => {});
  const overviewRef = useRef(false);
  const skinRef = useRef(PLANET_SKINS[0]);

  useEffect(() => {
    overviewRef.current = showOverview;
  }, [showOverview]);

  useEffect(() => {
    skinRef.current = PLANET_SKINS[skinIdx];
  }, [skinIdx]);

  useEffect(() => {
    const hour = new Date().getHours();
    setIsNight(hour >= 19 || hour < 6);
    try {
      const raw = localStorage.getItem('planet_config');
      if (raw) {
        const cfg = JSON.parse(raw);
        if (cfg.doorLabel) setDoorLabel(cfg.doorLabel);
        if (cfg.dayNight === 'day') setIsNight(false);
        if (cfg.dayNight === 'night') setIsNight(true);
        if (cfg.defaultSkin) {
          const found = PLANET_SKINS.findIndex((s) => s.id === cfg.defaultSkin);
          if (found >= 0) setSkinIdx(found);
        }
      }
    } catch {}
  }, []);

  const showToast = (msg: string) => {
    setToastMsg(msg);
    window.clearTimeout((showToast as unknown as { _t?: number })._t);
    (showToast as unknown as { _t?: number })._t = window.setTimeout(() => setToastMsg(null), 3200);
  };

  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    // Cozy Miniature Diorama Planet Radius (R = 54 -> iconic gentle curvature, ~45s full lap!)
    const R = 54;
    const scene = new THREE.Scene();
    scene.background = new THREE.Color(isNight ? 0x0b1020 : 0xdbeafe);
    scene.fog = new THREE.FogExp2(isNight ? 0x0b1020 : 0xdbeafe, 0.0052);

    const camera = new THREE.PerspectiveCamera(
      48,
      container.clientWidth / container.clientHeight,
      0.5,
      600
    );

    const renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
    renderer.setSize(container.clientWidth, container.clientHeight);
    renderer.setPixelRatio(Math.min(2, window.devicePixelRatio || 1));
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = isNight ? 1.05 : 1.1;
    container.innerHTML = '';
    container.appendChild(renderer.domElement);

    // Three-point Miniature Studio Lighting
    const hemi = new THREE.HemisphereLight(
      isNight ? 0x64748b : 0xfffdf7,
      isNight ? 0x0f172a : 0x6b8e78,
      isNight ? 0.65 : 1.05
    );
    scene.add(hemi);

    const sun = new THREE.DirectionalLight(isNight ? 0xbcd4ff : 0xfff5e0, isNight ? 0.95 : 1.55);
    sun.position.set(70, 110, 65);
    sun.castShadow = true;
    sun.shadow.mapSize.width = 1024;
    sun.shadow.mapSize.height = 1024;
    sun.shadow.camera.near = 20;
    sun.shadow.camera.far = 240;
    const dShadow = 72;
    sun.shadow.camera.left = -dShadow;
    sun.shadow.camera.right = dShadow;
    sun.shadow.camera.top = dShadow;
    sun.shadow.camera.bottom = -dShadow;
    sun.shadow.bias = -0.0008;
    scene.add(sun);

    const rimLight = new THREE.DirectionalLight(isNight ? 0x38bdf8 : 0xfdba74, isNight ? 0.55 : 0.4);
    rimLight.position.set(-80, -40, -60);
    scene.add(rimLight);

    // Biomes & Elevation Function
    const getBiome = (dir: THREE.Vector3): 'island' | 'water' | 'road' | 'mountain' => {
      if (dir.y > 0.74) return 'island';
      if (dir.y > 0.34) return 'water';
      if (dir.y > -0.38) return 'road';
      return 'mountain';
    };

    const getTerrainRadius = (dir: THREE.Vector3): number => {
      const b = getBiome(dir);
      const wave =
        Math.sin(dir.x * 7.5 + dir.z * 6.2) * 0.45 +
        Math.cos(dir.y * 9.0 - dir.x * 5.0) * 0.35;
      if (b === 'water') return R - 1.15;
      if (b === 'mountain') {
        const peak = Math.max(0, -dir.y - 0.38) * 5.2;
        return R + peak + Math.abs(wave) * 0.8;
      }
      if (b === 'island') return R + 0.5 + wave * 0.35;
      return R + wave * 0.25;
    };

    // === 1. STYLIZED LOW-POLY PLANET CORE & TRANSLUCENT OCEAN (Lightweight Vertex-Colored Sphere) ===
    const terrainGeo = new THREE.IcosahedronGeometry(R, 4);
    const posAttr = terrainGeo.attributes.position;
    const colors: number[] = [];
    const tmpV = new THREE.Vector3();
    const cColor = new THREE.Color();

    for (let i = 0; i < posAttr.count; i++) {
      tmpV.fromBufferAttribute(posAttr, i).normalize();
      const r = getTerrainRadius(tmpV);
      posAttr.setXYZ(i, tmpV.x * r, tmpV.y * r, tmpV.z * r);

      const b = getBiome(tmpV);
      if (b === 'island') cColor.setHex(tmpV.y > 0.88 ? 0x65a30d : 0x84cc16);
      else if (b === 'water') cColor.setHex(0xd6c7a1); // warm seabed sand
      else if (b === 'road') cColor.setHex(Math.abs(tmpV.y) < 0.12 ? 0xe7dcc8 : 0x5f9e6e);
      else cColor.setHex(tmpV.y < -0.72 ? 0xf8fafc : 0xcbd5e1);
      colors.push(cColor.r, cColor.g, cColor.b);
    }
    terrainGeo.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
    terrainGeo.computeVertexNormals();

    const terrainMesh = new THREE.Mesh(
      terrainGeo,
      new THREE.MeshStandardMaterial({
        vertexColors: true,
        roughness: 0.88,
        metalness: 0.02,
        flatShading: true,
      })
    );
    terrainMesh.receiveShadow = true;
    scene.add(terrainMesh);

    const oceanMesh = new THREE.Mesh(
      new THREE.IcosahedronGeometry(R - 0.22, 3),
      new THREE.MeshStandardMaterial({
        color: isNight ? 0x0e4f6e : 0x38bdf8,
        roughness: 0.22,
        metalness: 0.12,
        transparent: true,
        opacity: 0.78,
        flatShading: true,
      })
    );
    scene.add(oceanMesh);

    // Starfield
    const starGeo = new THREE.BufferGeometry();
    const starVerts: number[] = [];
    for (let i = 0; i < 600; i++) {
      const v = new THREE.Vector3(Math.random() - 0.5, Math.random() - 0.5, Math.random() - 0.5)
        .normalize()
        .multiplyScalar(R + 85 + Math.random() * 140);
      starVerts.push(v.x, v.y, v.z);
    }
    starGeo.setAttribute('position', new THREE.Float32BufferAttribute(starVerts, 3));
    scene.add(
      new THREE.Points(
        starGeo,
        new THREE.PointsMaterial({ color: 0xfef9c3, size: 1.4, opacity: isNight ? 0.9 : 0.15, transparent: true })
      )
    );

    const placeOnSphere = (obj: THREE.Object3D, dir: THREE.Vector3, extraY = 0) => {
      const n = dir.clone().normalize();
      const r = getTerrainRadius(n) + extraY;
      obj.position.copy(n.clone().multiplyScalar(r));
      obj.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), n);
    };

    // === 2. HIGHLY REUSED INSTANCED ENVIRONMENT (6 Draw Calls Total!) ===
    const dummy = new THREE.Object3D();

    // 2a. Instanced Stylized Pine Trees (Trunk + 2-tier conical foliage, colored by biome)
    const treeDirs: THREE.Vector3[] = [];
    for (let i = 0; i < 160; i++) {
      const phi = Math.acos(1 - (2 * (i + 0.5)) / 160);
      const theta = Math.PI * (1 + Math.sqrt(5)) * i;
      const d = new THREE.Vector3(
        Math.sin(phi) * Math.cos(theta),
        Math.cos(phi),
        Math.sin(phi) * Math.sin(theta)
      ).normalize();
      const b = getBiome(d);
      if (b === 'water') continue;
      if (d.y > 0.96) continue; // keep North Pole cabin plaza clear
      if (Math.abs(d.y) < 0.14) continue; // keep equator highway clear
      treeDirs.push(d);
    }

    const trunkInst = new THREE.InstancedMesh(
      new THREE.CylinderGeometry(0.18, 0.28, 1.3, 6),
      new THREE.MeshStandardMaterial({ color: 0x7c4a26, roughness: 0.9, flatShading: true }),
      treeDirs.length
    );
    const crownLowInst = new THREE.InstancedMesh(
      new THREE.ConeGeometry(1.25, 2.2, 6),
      new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.8, flatShading: true }),
      treeDirs.length
    );
    const crownTopInst = new THREE.InstancedMesh(
      new THREE.ConeGeometry(0.88, 1.7, 6),
      new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.78, flatShading: true }),
      treeDirs.length
    );
    trunkInst.castShadow = true;
    crownLowInst.castShadow = true;
    crownTopInst.castShadow = true;

    const treePositions: THREE.Vector3[] = [];
    const foliagePalette = [0x2d6a4f, 0x40916c, 0x52b788, 0xd97757, 0xe9c46a];
    treeDirs.forEach((d, idx) => {
      const sc = 0.78 + (idx % 5) * 0.12;
      placeOnSphere(dummy, d, 0.55 * sc);
      dummy.scale.setScalar(sc);
      dummy.updateMatrix();
      trunkInst.setMatrixAt(idx, dummy.matrix);

      placeOnSphere(dummy, d, 1.85 * sc);
      dummy.scale.setScalar(sc);
      dummy.updateMatrix();
      crownLowInst.setMatrixAt(idx, dummy.matrix);

      placeOnSphere(dummy, d, 2.95 * sc);
      dummy.scale.setScalar(sc);
      dummy.updateMatrix();
      crownTopInst.setMatrixAt(idx, dummy.matrix);

      const isSnow = getBiome(d) === 'mountain';
      cColor.setHex(isSnow ? 0xe2e8f0 : foliagePalette[idx % foliagePalette.length]);
      crownLowInst.setColorAt(idx, cColor);
      crownTopInst.setColorAt(idx, cColor);
      treePositions.push(dummy.position.clone());
    });
    scene.add(trunkInst, crownLowInst, crownTopInst);

    // 2b. Instanced Stylized Rocks
    const rockCount = 56;
    const rockInst = new THREE.InstancedMesh(
      new THREE.DodecahedronGeometry(0.75, 0),
      new THREE.MeshStandardMaterial({ color: 0x94a3b8, roughness: 0.92, flatShading: true }),
      rockCount
    );
    for (let i = 0; i < rockCount; i++) {
      const ang = i * 2.39996;
      const lat = -0.82 + (i / rockCount) * 1.65;
      const rad = Math.sqrt(Math.max(0.01, 1 - lat * lat));
      const d = new THREE.Vector3(Math.cos(ang) * rad, lat, Math.sin(ang) * rad).normalize();
      placeOnSphere(dummy, d, 0.2);
      dummy.scale.set(0.7 + (i % 3) * 0.35, 0.5 + (i % 2) * 0.3, 0.7 + ((i + 1) % 3) * 0.3);
      dummy.updateMatrix();
      rockInst.setMatrixAt(i, dummy.matrix);
    }
    scene.add(rockInst);

    // 2c. Instanced Equator Warm Street Lamps
    const lampCount = 24;
    const lampPoleInst = new THREE.InstancedMesh(
      new THREE.CylinderGeometry(0.08, 0.1, 2.4, 6),
      new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.5 }),
      lampCount
    );
    const lampBulbInst = new THREE.InstancedMesh(
      new THREE.SphereGeometry(0.24, 8, 8),
      new THREE.MeshStandardMaterial({
        color: 0xfef08a,
        emissive: 0xf59e0b,
        emissiveIntensity: isNight ? 1.8 : 0.3,
      }),
      lampCount
    );
    for (let i = 0; i < lampCount; i++) {
      const ang = (i / lampCount) * Math.PI * 2;
      const d = new THREE.Vector3(Math.cos(ang), 0.11, Math.sin(ang)).normalize();
      placeOnSphere(dummy, d, 1.15);
      dummy.scale.setScalar(1);
      dummy.updateMatrix();
      lampPoleInst.setMatrixAt(i, dummy.matrix);
      placeOnSphere(dummy, d, 2.45);
      dummy.updateMatrix();
      lampBulbInst.setMatrixAt(i, dummy.matrix);
    }
    scene.add(lampPoleInst, lampBulbInst);

    // 2d. Instanced Floating Low-Poly Clouds
    const cloudGroup = new THREE.Group();
    const cloudCount = 22;
    const cloudInst = new THREE.InstancedMesh(
      new THREE.DodecahedronGeometry(2.2, 1),
      new THREE.MeshStandardMaterial({
        color: isNight ? 0x334155 : 0xffffff,
        roughness: 0.9,
        transparent: true,
        opacity: isNight ? 0.45 : 0.86,
        flatShading: true,
      }),
      cloudCount
    );
    for (let i = 0; i < cloudCount; i++) {
      const phi = Math.acos(1 - (2 * (i + 0.5)) / cloudCount);
      const theta = Math.PI * (1 + Math.sqrt(5)) * i;
      const d = new THREE.Vector3(
        Math.sin(phi) * Math.cos(theta),
        Math.cos(phi),
        Math.sin(phi) * Math.sin(theta)
      ).normalize();
      dummy.position.copy(d.multiplyScalar(R + 14 + (i % 3) * 3.5));
      dummy.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.clone().normalize());
      dummy.scale.set(1.5, 0.55, 1.0);
      dummy.updateMatrix();
      cloudInst.setMatrixAt(i, dummy.matrix);
    }
    cloudGroup.add(cloudInst);
    scene.add(cloudGroup);

    // === 3. 4 HIGH-CRAFT HERO LANDMARK BUILDINGS ===
    const houseDir = new THREE.Vector3(0, 1, 0.02).normalize();
    const { group: houseGroup, smokeOrigin } = buildHeroCabin(isNight);
    placeOnSphere(houseGroup, houseDir, -0.05);
    scene.add(houseGroup);

    const portalRing = new THREE.Mesh(
      new THREE.TorusGeometry(1.75, 0.12, 8, 28),
      new THREE.MeshStandardMaterial({ color: 0xfbbf24, emissive: 0xf59e0b, emissiveIntensity: 0.9 })
    );
    placeOnSphere(portalRing, new THREE.Vector3(0, 1, 0.13).normalize(), 0.25);
    portalRing.rotateX(Math.PI / 2);
    scene.add(portalRing);

    const lighthouseDir = new THREE.Vector3(0.06, 0.08, 1).normalize();
    const { group: lighthouseGroup, beacon } = buildEquatorLighthouse(isNight);
    placeOnSphere(lighthouseGroup, lighthouseDir, -0.1);
    scene.add(lighthouseGroup);

    const dockDir = new THREE.Vector3(0.84, 0.54, 0.05).normalize();
    const dockGroup = buildHarborPier(isNight);
    placeOnSphere(dockGroup, dockDir, -0.2);
    scene.add(dockGroup);

    const summitDir = new THREE.Vector3(0, -0.94, 0.34).normalize();
    const observatoryGroup = buildArcticObservatory(isNight);
    placeOnSphere(observatoryGroup, summitDir, -0.1);
    scene.add(observatoryGroup);

    // === 3b. 3 NEW SITE PORTAL LANDMARKS (Portfolio Pavilion, Effects Crystal Tower, Star Postbox) ===
    const portfolioDir = new THREE.Vector3(0.34, 0.91, 0.24).normalize();
    const portfolioGroup = new THREE.Group();
    const pfBase = new THREE.Mesh(
      new THREE.CylinderGeometry(2.4, 2.7, 0.45, 8),
      new THREE.MeshStandardMaterial({ color: 0x1c1917, roughness: 0.5 })
    );
    pfBase.position.y = 0.22;
    const pfGlass = new THREE.Mesh(
      new THREE.BoxGeometry(2.6, 2.2, 0.25),
      new THREE.MeshStandardMaterial({ color: 0xe8744a, emissive: 0xc85a32, emissiveIntensity: 0.65, transparent: true, opacity: 0.85 })
    );
    pfGlass.position.y = 1.9;
    const pfGlass2 = new THREE.Mesh(
      new THREE.BoxGeometry(2.1, 1.7, 0.2),
      new THREE.MeshStandardMaterial({ color: 0xfef3c7, transparent: true, opacity: 0.7 })
    );
    pfGlass2.position.set(0.55, 2.2, 0.45);
    portfolioGroup.add(pfBase, pfGlass, pfGlass2);
    placeOnSphere(portfolioGroup, portfolioDir, -0.05);
    scene.add(portfolioGroup);

    const effectsDir = new THREE.Vector3(-0.34, 0.91, 0.24).normalize();
    const effectsGroup = new THREE.Group();
    const efBase = new THREE.Mesh(
      new THREE.CylinderGeometry(2.1, 2.5, 0.45, 6),
      new THREE.MeshStandardMaterial({ color: 0x1e1b4b, roughness: 0.5 })
    );
    efBase.position.y = 0.22;
    const efCrystal = new THREE.Mesh(
      new THREE.OctahedronGeometry(1.55, 0),
      new THREE.MeshStandardMaterial({ color: 0x38bdf8, emissive: 0x6366f1, emissiveIntensity: 0.9, roughness: 0.15, metalness: 0.2 })
    );
    efCrystal.position.y = 2.6;
    effectsGroup.add(efBase, efCrystal);
    placeOnSphere(effectsGroup, effectsDir, -0.05);
    scene.add(effectsGroup);

    const postboxDir = new THREE.Vector3(-0.88, 0.12, 0.45).normalize();
    const postboxGroup = new THREE.Group();
    const pbStand = new THREE.Mesh(
      new THREE.CylinderGeometry(0.28, 0.36, 1.8, 8),
      new THREE.MeshStandardMaterial({ color: 0x27272a, roughness: 0.6 })
    );
    pbStand.position.y = 0.9;
    const pbBox = new THREE.Mesh(
      new THREE.BoxGeometry(1.6, 1.25, 1.2),
      new THREE.MeshStandardMaterial({ color: 0x10b981, emissive: 0x059669, emissiveIntensity: 0.45, roughness: 0.4 })
    );
    pbBox.position.y = 2.2;
    const pbRoof = new THREE.Mesh(
      new THREE.CylinderGeometry(0.65, 0.65, 1.7, 10, 1, false, 0, Math.PI),
      new THREE.MeshStandardMaterial({ color: 0xfef3c7, roughness: 0.5 })
    );
    pbRoof.rotation.z = Math.PI / 2;
    pbRoof.position.y = 2.82;
    postboxGroup.add(pbStand, pbBox, pbRoof);
    placeOnSphere(postboxGroup, postboxDir, -0.05);
    scene.add(postboxGroup);

    // === 3c. LIGHTWEIGHT NATIVE SPHERICAL RIGID-BODY PHYSICS PROPS (Zero Extra Dependencies!) ===
    interface PhysicsProp {
      mesh: THREE.Mesh;
      dir: THREE.Vector3;
      vel: THREE.Vector3; // tangential velocity on unit sphere
      height: number;
      radVel: number;
      radius: number;
      isBall: boolean;
    }
    const physicsProps: PhysicsProp[] = [];
    const physBallGeo = new THREE.SphereGeometry(0.95, 14, 12);
    const physCrateGeo = new THREE.BoxGeometry(1.35, 1.35, 1.35);
    const ballColors = [0xf59e0b, 0x2dd4bf, 0xf43f5e, 0x818cf8];
    const physSeeds: [number, number, number, boolean][] = [
      [0.12, 0.98, 0.14, true],
      [-0.14, 0.98, 0.12, true],
      [0.08, 0.97, -0.18, true],
      [0.14, 0.12, 0.98, true],
      [-0.08, 0.97, 0.22, false],
      [0.2, 0.96, 0.08, false],
      [-0.18, 0.96, -0.1, false],
      [-0.04, 0.14, 0.99, false],
    ];
    physSeeds.forEach(([sx, sy, sz, isBall], idx) => {
      const mat = isBall
        ? new THREE.MeshStandardMaterial({
            color: ballColors[idx % ballColors.length],
            emissive: ballColors[idx % ballColors.length],
            emissiveIntensity: isNight ? 0.45 : 0.15,
            roughness: 0.25,
            metalness: 0.1,
          })
        : new THREE.MeshStandardMaterial({
            color: 0xd97757,
            roughness: 0.72,
            flatShading: true,
          });
      const mesh = new THREE.Mesh(isBall ? physBallGeo : physCrateGeo, mat);
      mesh.castShadow = true;
      const d = new THREE.Vector3(sx, sy, sz).normalize();
      placeOnSphere(mesh, d, isBall ? 0.95 : 0.72);
      scene.add(mesh);
      physicsProps.push({
        mesh,
        dir: d,
        vel: new THREE.Vector3(),
        height: isBall ? 0.95 : 0.72,
        radVel: 0,
        radius: isBall ? 0.95 : 0.82,
        isBall,
      });
    });

    // Arctic Shimmering Aurora Ribbon (Unfurls when pressing [F] at South Pole Observatory!)
    const auroraGroup = new THREE.Group();
    const auroraMat = new THREE.MeshBasicMaterial({
      color: 0x2dd4bf,
      transparent: true,
      opacity: 0,
      side: THREE.DoubleSide,
      depthWrite: false,
    });
    const auroraRibbon = new THREE.Mesh(
      new THREE.CylinderGeometry(16, 18, 8.5, 36, 1, true),
      auroraMat
    );
    auroraRibbon.position.y = 10.5;
    auroraGroup.add(auroraRibbon);
    placeOnSphere(auroraGroup, summitDir, 0);
    scene.add(auroraGroup);

    // Diegetic 3D World-Space Focus Ring (pulses beneath whichever interactable is nearby)
    const focusRing = new THREE.Mesh(
      new THREE.RingGeometry(2.3, 2.75, 32),
      new THREE.MeshBasicMaterial({
        color: 0xfde047,
        transparent: true,
        opacity: 0,
        side: THREE.DoubleSide,
        depthWrite: false,
      })
    );
    scene.add(focusRing);

    // 3D Portal Vortex Pillar (rises dramatically when pressing [F] at Cabin Portal)
    const vortexGroup = new THREE.Group();
    const vortexMat = new THREE.MeshBasicMaterial({
      color: 0xfbbf24,
      transparent: true,
      opacity: 0,
      side: THREE.DoubleSide,
      depthWrite: false,
    });
    const vortexCyl = new THREE.Mesh(new THREE.CylinderGeometry(1.7, 1.9, 14, 24, 1, true), vortexMat);
    vortexCyl.position.y = 7;
    vortexGroup.add(vortexCyl);
    placeOnSphere(vortexGroup, new THREE.Vector3(0, 1, 0.13).normalize(), 0);
    scene.add(vortexGroup);

    // === 4. CRAFTED VEHICLES (Retro Roadster, Twin-Mast Sailboat, Glass Cable Car) ===
    const carGroup = new THREE.Group();
    const carBody = new THREE.Mesh(
      new THREE.BoxGeometry(2.0, 0.72, 3.4),
      new THREE.MeshStandardMaterial({ color: 0xd94f22, roughness: 0.35, metalness: 0.15 })
    );
    carBody.position.y = 0.65;
    carBody.castShadow = true;
    const carCabin = new THREE.Mesh(
      new THREE.BoxGeometry(1.55, 0.62, 1.5),
      new THREE.MeshStandardMaterial({ color: 0xfef7ec, roughness: 0.4 })
    );
    carCabin.position.set(0, 1.25, -0.2);
    const wheelMat = new THREE.MeshStandardMaterial({ color: 0x18181b, roughness: 0.8 });
    [[-1.02, 0.4, 1.0], [1.02, 0.4, 1.0], [-1.02, 0.4, -1.0], [1.02, 0.4, -1.0]].forEach(([wx, wy, wz]) => {
      const w = new THREE.Mesh(new THREE.CylinderGeometry(0.4, 0.4, 0.28, 10), wheelMat);
      w.rotation.z = Math.PI / 2;
      w.position.set(wx, wy, wz);
      carGroup.add(w);
    });
    carGroup.add(carBody, carCabin);
    const carDir = new THREE.Vector3(0.16, 0.08, 0.98).normalize();
    placeOnSphere(carGroup, carDir, 0);
    scene.add(carGroup);

    const boatGroup = new THREE.Group();
    const boatHull = new THREE.Mesh(
      new THREE.BoxGeometry(1.8, 0.65, 3.6),
      new THREE.MeshStandardMaterial({ color: 0x92623a, roughness: 0.8 })
    );
    boatHull.position.y = 0.32;
    const boatMast = new THREE.Mesh(
      new THREE.CylinderGeometry(0.08, 0.1, 3.1, 6),
      new THREE.MeshStandardMaterial({ color: 0x5c3b20 })
    );
    boatMast.position.set(0, 1.75, 0);
    const boatSail = new THREE.Mesh(
      new THREE.ConeGeometry(1.35, 2.3, 3),
      new THREE.MeshStandardMaterial({ color: 0xfffdf7, roughness: 0.85, side: THREE.DoubleSide })
    );
    boatSail.scale.set(0.25, 1, 1);
    boatSail.position.set(0, 2.15, 0.35);
    boatGroup.add(boatHull, boatMast, boatSail);
    const boatDir = new THREE.Vector3(0.76, 0.56, 0.32).normalize();
    placeOnSphere(boatGroup, boatDir, 0.85);
    scene.add(boatGroup);

    const cableGroup = new THREE.Group();
    const cableBox = new THREE.Mesh(
      new THREE.BoxGeometry(1.8, 1.6, 1.8),
      new THREE.MeshStandardMaterial({ color: 0xf59e0b, roughness: 0.35 })
    );
    cableBox.position.y = 2.6;
    cableGroup.add(cableBox);
    const cableStartDir = new THREE.Vector3(0, -0.42, 0.9).normalize();
    const cableEndDir = summitDir.clone();
    placeOnSphere(cableGroup, cableStartDir, 0);
    scene.add(cableGroup);

    // Collectible Glowing Stars
    const stars: { mesh: THREE.Mesh; collected: boolean }[] = [];
    for (let i = 0; i < 12; i++) {
      const phi = (i / 12) * Math.PI * 2;
      const lat = i < 6 ? 0.82 : i < 9 ? 0.05 : -0.68;
      const rad = Math.sqrt(Math.max(0.01, 1 - lat * lat));
      const d = new THREE.Vector3(Math.cos(phi) * rad, lat, Math.sin(phi) * rad).normalize();
      const sm = new THREE.Mesh(
        new THREE.OctahedronGeometry(0.72, 0),
        new THREE.MeshStandardMaterial({ color: 0xfde047, emissive: 0xf59e0b, emissiveIntensity: 1.1 })
      );
      placeOnSphere(sm, d, 1.8);
      scene.add(sm);
      stars.push({ mesh: sm, collected: false });
    }

    // === 5. CRAFTED HERO CHARACTER + COMPANION CAT PAIPAI ===
    const hero = buildCraftedHero(skinRef.current);
    scene.add(hero.group);

    const companion = buildCompanionCat();
    scene.add(companion.group);

    // Spherical Parallel-Transport Motion State
    const playerDir = new THREE.Vector3(0, 0.985, 0.17).normalize();
    const catDir = new THREE.Vector3(0.04, 0.982, 0.18).normalize();
    const prevPlayerDir = playerDir.clone();
    const camBasisFwd = new THREE.Vector3(0, 0, -1).projectOnPlane(playerDir).normalize();
    const charFacingFwd = camBasisFwd.clone();

    let camPitch = 0.44;
    let camDist = 17;
    let camFovBoost = 0;
    let camShake = 0;
    let beaconBoost = 0;
    let auroraTargetOpacity = 0;
    let vortexActive = false;
    let vehicleBounceTarget: THREE.Object3D | null = null;
    let vehicleBouncePhase = 0;
    let jumpHeight = 0;
    let jumpVel = 0;
    let currentMode: MoveMode = 'walk';
    let cableT = 0;
    let cableRiding = false;
    let cableDirSign = 1;

    // 3D Expanding Shockwave Rings Pool
    const shockwaves: { mesh: THREE.Mesh; scale: number; maxScale: number; mat: THREE.MeshBasicMaterial }[] = [];
    const spawnShockwave = (dir: THREE.Vector3, colorHex: number, maxScale = 12) => {
      const mat = new THREE.MeshBasicMaterial({
        color: colorHex,
        transparent: true,
        opacity: 0.9,
        side: THREE.DoubleSide,
        depthWrite: false,
      });
      const ring = new THREE.Mesh(new THREE.RingGeometry(0.9, 1.35, 32), mat);
      placeOnSphere(ring, dir, 0.35);
      ring.rotateX(Math.PI / 2);
      scene.add(ring);
      shockwaves.push({ mesh: ring, scale: 1, maxScale, mat });
    };

    // 3D Flying Drift Bottle Arc Pool
    const flyingBottles: { mesh: THREE.Mesh; start: THREE.Vector3; target: THREE.Vector3; normal: THREE.Vector3; t: number }[] = [];
    const launchBottleArc = (origin: THREE.Vector3, target: THREE.Vector3, normal: THREE.Vector3) => {
      const bottle = new THREE.Mesh(
        new THREE.CapsuleGeometry(0.28, 0.65, 6, 10),
        new THREE.MeshStandardMaterial({
          color: 0x7dd3fc,
          emissive: 0x38bdf8,
          emissiveIntensity: 0.9,
          transparent: true,
          opacity: 0.9,
        })
      );
      bottle.position.copy(origin);
      scene.add(bottle);
      flyingBottles.push({ mesh: bottle, start: origin.clone(), target: target.clone(), normal: normal.clone(), t: 0 });
    };

    // Lightweight Particle Pool (chimney smoke + bursts)
    const particles: { mesh: THREE.Mesh; vel: THREE.Vector3; life: number }[] = [];
    const partGeo = new THREE.SphereGeometry(0.24, 6, 6);
    const spawnBurst = (origin: THREE.Vector3, normal: THREE.Vector3, colorHex: number, count = 6, speed = 0.12) => {
      for (let i = 0; i < count; i++) {
        const pm = new THREE.Mesh(partGeo, new THREE.MeshBasicMaterial({ color: colorHex, transparent: true, opacity: 0.85 }));
        pm.position.copy(origin);
        scene.add(pm);
        const vel = normal
          .clone()
          .multiplyScalar(speed * (0.6 + Math.random()))
          .add(new THREE.Vector3((Math.random() - 0.5) * speed, (Math.random() - 0.5) * speed, (Math.random() - 0.5) * speed));
        particles.push({ mesh: pm, vel, life: 1.0 });
      }
    };

    // Mouse / Wheel Camera Control
    let isDragging = false;
    let lastMouse = { x: 0, y: 0 };
    const onPointerDown = (e: PointerEvent) => {
      isDragging = true;
      lastMouse = { x: e.clientX, y: e.clientY };
    };
    const onPointerMove = (e: PointerEvent) => {
      if (!isDragging) return;
      const dx = e.clientX - lastMouse.x;
      const dy = e.clientY - lastMouse.y;
      camBasisFwd.applyAxisAngle(playerDir, -dx * 0.0055).projectOnPlane(playerDir).normalize();
      camPitch = Math.max(0.14, Math.min(1.18, camPitch + dy * 0.0045));
      lastMouse = { x: e.clientX, y: e.clientY };
    };
    const onPointerUp = () => {
      isDragging = false;
    };
    const onWheel = (e: WheelEvent) => {
      camDist = Math.max(9, Math.min(46, camDist + e.deltaY * 0.015));
    };

    renderer.domElement.addEventListener('pointerdown', onPointerDown);
    window.addEventListener('pointermove', onPointerMove);
    window.addEventListener('pointerup', onPointerUp);
    renderer.domElement.addEventListener('wheel', onWheel, { passive: true });

    let activeAction: (() => void) | null = null;
    interactTriggerRef.current = () => {
      if (activeAction) activeAction();
    };

    teleportRef.current = (dirTuple, label) => {
      const target = new THREE.Vector3(...dirTuple).normalize();
      const q = new THREE.Quaternion().setFromUnitVectors(playerDir, target);
      playerDir.copy(target);
      catDir.copy(target).add(new THREE.Vector3(0.04, 0, 0.04)).normalize();
      camBasisFwd.applyQuaternion(q).projectOnPlane(playerDir).normalize();
      charFacingFwd.copy(camBasisFwd);
      currentMode = 'walk';
      cableRiding = false;
      setShowOverview(false);
      showToast(`✦ 已传送至：${label}`);
    };

    const onKeyDown = (e: KeyboardEvent) => {
      const k = e.key.toLowerCase();
      keysRef.current[k] = true;
      if (k === 'f') interactTriggerRef.current();
      if (k === 'c') setSkinIdx((s) => (s + 1) % PLANET_SKINS.length);
      if (k === ' ' && jumpHeight === 0) {
        jumpVel = 0.32;
        planetSFX.playJump();
      }
    };
    const onKeyUp = (e: KeyboardEvent) => {
      keysRef.current[e.key.toLowerCase()] = false;
    };
    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);

    let raf = 0;
    let tickCount = 0;
    let lastSkinId = skinRef.current.id;
    let lastTreeBurst = 0;
    const qTransport = new THREE.Quaternion();
    const smokeWorld = new THREE.Vector3();

    const animate = () => {
      raf = requestAnimationFrame(animate);
      tickCount++;

      // Rotate clouds, lighthouse beacon & floating portal sculptures
      cloudGroup.rotation.y += 0.00055;
      beacon.rotation.y += 0.018 + beaconBoost * 0.14;
      beaconBoost *= 0.975;
      efCrystal.rotation.y += 0.025;
      efCrystal.position.y = 2.6 + Math.sin(tickCount * 0.05) * 0.22;
      pfGlass2.position.y = 2.2 + Math.cos(tickCount * 0.04) * 0.12;

      // Update Lightweight Spherical Rigid-Body Physics Props (Kick, Bounce, Roll & Collide!)
      const heroPos = hero.group.position;
      const kickPower = currentMode === 'car' ? 0.012 : 0.0072;
      for (let i = 0; i < physicsProps.length; i++) {
        const p = physicsProps[i];
        const distToHero = p.mesh.position.distanceTo(heroPos);
        const minHit = p.radius + (currentMode === 'car' ? 1.8 : 1.15);
        if (distToHero < minHit && distToHero > 0.001) {
          const pushDir = p.mesh.position.clone().sub(heroPos).projectOnPlane(p.dir).normalize();
          p.vel.addScaledVector(pushDir, kickPower);
          p.radVel = Math.max(p.radVel, currentMode === 'car' ? 0.36 : 0.24);
          planetSFX.playBounce(currentMode === 'car' ? 1.2 : 0.7);
          spawnBurst(p.mesh.position, p.dir, p.isBall ? 0xfde047 : 0xe8744a, 4, 0.1);
        }

        // Prop-to-prop elastic collisions
        for (let j = i + 1; j < physicsProps.length; j++) {
          const q = physicsProps[j];
          const dPQ = p.mesh.position.distanceTo(q.mesh.position);
          const minPQ = p.radius + q.radius;
          if (dPQ < minPQ && dPQ > 0.001) {
            const sep = p.mesh.position.clone().sub(q.mesh.position).projectOnPlane(p.dir).normalize();
            p.vel.addScaledVector(sep, 0.003);
            q.vel.addScaledVector(sep, -0.003);
            p.radVel = Math.max(p.radVel, 0.12);
            q.radVel = Math.max(q.radVel, 0.12);
          }
        }

        // Integrate tangential motion on sphere + radial gravity bounce
        const speedSq = p.vel.lengthSq();
        if (speedSq > 0.00000004) {
          p.dir.add(p.vel).normalize();
          p.vel.projectOnPlane(p.dir).multiplyScalar(p.isBall ? 0.968 : 0.91);
          p.mesh.rotation.x += p.vel.length() * 14;
          p.mesh.rotation.z -= p.vel.length() * 10;
        } else {
          p.vel.set(0, 0, 0);
        }

        const baseH = p.isBall ? 0.95 : 0.72;
        if (p.height > baseH || p.radVel !== 0) {
          p.height += p.radVel;
          p.radVel -= 0.022;
          if (p.height <= baseH) {
            p.height = baseH;
            if (Math.abs(p.radVel) > 0.08) {
              p.radVel = -p.radVel * (p.isBall ? 0.56 : 0.32);
              planetSFX.playBounce(Math.abs(p.radVel) * 2.2);
            } else {
              p.radVel = 0;
            }
          }
        }
        placeOnSphere(p.mesh, p.dir, p.height);
      }

      // Aurora shimmer animation
      auroraMat.opacity += (auroraTargetOpacity - auroraMat.opacity) * 0.04;
      if (auroraMat.opacity > 0.01) {
        auroraRibbon.rotation.y += 0.012;
        auroraMat.color.setHSL(0.47 + Math.sin(tickCount * 0.025) * 0.08, 0.85, 0.6);
      }

      // Portal Vortex Pillar animation
      if (vortexActive) {
        vortexMat.opacity = Math.min(0.75, vortexMat.opacity + 0.05);
        vortexGroup.rotation.y += 0.15;
        hero.group.position.addScaledVector(playerDir, 0.12);
      }

      // Vehicle squash-and-stretch spring bounce on mount/dismount
      if (vehicleBounceTarget && vehicleBouncePhase > 0.01) {
        vehicleBouncePhase *= 0.88;
        const s = 1 + Math.sin(vehicleBouncePhase * 12) * vehicleBouncePhase * 0.28;
        vehicleBounceTarget.scale.set(1 / Math.sqrt(s), s, 1 / Math.sqrt(s));
        if (vehicleBouncePhase <= 0.015) {
          vehicleBounceTarget.scale.set(1, 1, 1);
          vehicleBounceTarget = null;
        }
      }

      // Cozy chimney smoke puff
      if (tickCount % 38 === 0) {
        smokeWorld.copy(smokeOrigin);
        houseGroup.localToWorld(smokeWorld);
        spawnBurst(smokeWorld, houseDir, 0xf8fafc, 1, 0.045);
      }

      if (lastSkinId !== skinRef.current.id) {
        lastSkinId = skinRef.current.id;
        hero.headMat.color.set(skinRef.current.head);
        hero.torsoMat.color.set(skinRef.current.torso);
        hero.legMat.color.set(skinRef.current.legs);
        hero.accentMat.color.set(skinRef.current.accent);
      }

      const keys = keysRef.current;
      if (keys['q']) camBasisFwd.applyAxisAngle(playerDir, 0.032).projectOnPlane(playerDir).normalize();
      if (keys['e']) camBasisFwd.applyAxisAngle(playerDir, -0.032).projectOnPlane(playerDir).normalize();

      let moveF = 0;
      let moveR = 0;
      if (keys['w'] || keys['arrowup']) moveF += 1;
      if (keys['s'] || keys['arrowdown']) moveF -= 1;
      if (keys['a'] || keys['arrowleft']) moveR -= 1;
      if (keys['d'] || keys['arrowright']) moveR += 1;

      const biome = getBiome(playerDir);
      if (currentMode !== 'car' && currentMode !== 'boat' && currentMode !== 'cable') {
        currentMode = biome === 'water' ? 'swim' : biome === 'mountain' ? 'climb' : 'walk';
      }
      setMoveMode(currentMode);

      if (cableRiding) {
        cableT += 0.005 * cableDirSign;
        if (cableT >= 1 || cableT <= 0) {
          cableT = Math.max(0, Math.min(1, cableT));
          cableDirSign *= -1;
          cableRiding = false;
          currentMode = 'walk';
          showToast('缆车已抵达观景站！');
        }
        prevPlayerDir.copy(playerDir);
        playerDir.lerpVectors(cableStartDir, cableEndDir, cableT).normalize();
        qTransport.setFromUnitVectors(prevPlayerDir, playerDir);
        camBasisFwd.applyQuaternion(qTransport).projectOnPlane(playerDir).normalize();
        placeOnSphere(cableGroup, playerDir, 0);
        placeOnSphere(hero.group, playerDir, 2.2);
      } else {
        const basisRight = new THREE.Vector3().crossVectors(camBasisFwd, playerDir).normalize();
        const moveVec = new THREE.Vector3()
          .addScaledVector(camBasisFwd, moveF)
          .addScaledVector(basisRight, moveR);

        const linearSpeed =
          currentMode === 'car' ? 0.34 : currentMode === 'boat' ? 0.28 : currentMode === 'swim' ? 0.14 : 0.2;
        const angSpeed = linearSpeed / R;

        if (moveVec.lengthSq() > 0.001) {
          moveVec.normalize();
          charFacingFwd.copy(moveVec);
          prevPlayerDir.copy(playerDir);
          const axis = new THREE.Vector3().crossVectors(playerDir, moveVec).normalize();
          playerDir.applyAxisAngle(axis, angSpeed).normalize();

          qTransport.setFromUnitVectors(prevPlayerDir, playerDir);
          camBasisFwd.applyQuaternion(qTransport).projectOnPlane(playerDir).normalize();

          const swing = Math.sin(tickCount * 0.26) * 0.58;
          hero.armL.rotation.x = swing;
          hero.armR.rotation.x = -swing;
          hero.legL.rotation.x = -swing;
          hero.legR.rotation.x = swing;
          hero.bodyPivot.position.y = Math.abs(Math.sin(tickCount * 0.26)) * 0.14;
          hero.scarfTail.rotation.x = 0.45 + Math.sin(tickCount * 0.24) * 0.18;
        } else {
          hero.armL.rotation.x *= 0.82;
          hero.armR.rotation.x *= 0.82;
          hero.legL.rotation.x *= 0.82;
          hero.legR.rotation.x *= 0.82;
          hero.bodyPivot.position.y = Math.sin(tickCount * 0.06) * 0.03;
          hero.scarfTail.rotation.x = 0.25 + Math.sin(tickCount * 0.07) * 0.06;
        }

        if (jumpHeight > 0 || jumpVel !== 0) {
          jumpHeight += jumpVel;
          jumpVel -= 0.022;
          if (jumpHeight <= 0) {
            jumpHeight = 0;
            jumpVel = 0;
          }
        }

        const extraY = currentMode === 'car' ? 0.95 : currentMode === 'boat' ? 0.85 : jumpHeight;
        placeOnSphere(hero.group, playerDir, extraY);

        const up = playerDir.clone();
        const fwd = charFacingFwd.clone().projectOnPlane(up).normalize();
        const right = new THREE.Vector3().crossVectors(up, fwd).normalize();
        hero.group.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(right, up, fwd));

        if (currentMode === 'car') {
          placeOnSphere(carGroup, playerDir, 0);
          carGroup.quaternion.copy(hero.group.quaternion);
        } else if (currentMode === 'boat') {
          placeOnSphere(boatGroup, playerDir, 0.85);
          boatGroup.quaternion.copy(hero.group.quaternion);
        }
      }

      // Companion Cat Paipai follows gracefully behind hero
      const targetCatDir = playerDir.clone().addScaledVector(charFacingFwd, -0.055).normalize();
      catDir.lerp(targetCatDir, 0.06).normalize();
      placeOnSphere(companion.group, catDir, 0);
      const catUp = catDir.clone();
      const catFwd = playerDir.clone().sub(catDir).projectOnPlane(catUp);
      if (catFwd.lengthSq() > 0.00001) {
        catFwd.normalize();
        const catRight = new THREE.Vector3().crossVectors(catUp, catFwd).normalize();
        companion.group.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(catRight, catUp, catFwd));
      }
      companion.tail.rotation.z = Math.sin(tickCount * 0.14) * 0.38;

      // Tree touch sparkle
      if (tickCount - lastTreeBurst > 24) {
        for (const tp of treePositions) {
          if (hero.group.position.distanceToSquared(tp) < 7.5) {
            lastTreeBurst = tickCount;
            spawnBurst(tp, playerDir, 0x52b788, 5, 0.1);
            break;
          }
        }
      }

      // Collect Stars
      for (const s of stars) {
        if (s.collected) continue;
        s.mesh.rotation.y += 0.04;
        if (hero.group.position.distanceToSquared(s.mesh.position) < 8.5) {
          s.collected = true;
          s.mesh.visible = false;
          setStarsCollected((c) => {
            planetSFX.playStar(c);
            return c + 1;
          });
          camFovBoost = 3.5;
          spawnShockwave(playerDir, 0xfde047, 7);
          spawnBurst(s.mesh.position, playerDir, 0xfde047, 14, 0.18);
          showToast('★ 收集到一颗灵感星尘！');
        }
      }

      // Proximity Context Prompts + Diegetic 3D Focus Ring
      const pPos = hero.group.position;
      let focusDir: THREE.Vector3 | null = null;
      if (pPos.distanceTo(portalRing.position) < 6.0) {
        focusDir = new THREE.Vector3(0, 1, 0.13).normalize();
        setActivePromptKind('portal');
        setPromptText(`${doorLabel}`);
        activeAction = () => {
          vortexActive = true;
          camFovBoost = 14;
          camShake = 0.45;
          planetSFX.playPortal();
          spawnShockwave(focusDir!, 0xfbbf24, 16);
          spawnBurst(portalRing.position, playerDir, 0xfde047, 26, 0.24);
          setEnteringHome(true);
          setTimeout(() => {
            window.location.href = '/';
          }, 720);
        };
      } else if (pPos.distanceTo(portfolioGroup.position) < 6.0) {
        focusDir = portfolioDir;
        setActivePromptKind('portfolio');
        setPromptText('进入「造物作品展线」(/portfolio)');
        activeAction = () => {
          planetSFX.playPortal();
          camFovBoost = 11;
          spawnShockwave(portfolioDir, 0xe8744a, 14);
          setEnteringHome(true);
          setTimeout(() => { window.location.href = '/portfolio'; }, 520);
        };
      } else if (pPos.distanceTo(effectsGroup.position) < 6.0) {
        focusDir = effectsDir;
        setActivePromptKind('effects');
        setPromptText('进入「92+ 动效展 & 690+ AI Wiki」(/effects)');
        activeAction = () => {
          planetSFX.playPortal();
          camFovBoost = 11;
          spawnShockwave(effectsDir, 0x38bdf8, 14);
          setEnteringHome(true);
          setTimeout(() => { window.location.href = '/effects'; }, 520);
        };
      } else if (pPos.distanceTo(postboxGroup.position) < 6.0) {
        focusDir = postboxDir;
        setActivePromptKind('postbox');
        setPromptText('进入「留言板与灵感星图」(/messageboard)');
        activeAction = () => {
          planetSFX.playPortal();
          camFovBoost = 10;
          spawnShockwave(postboxDir, 0x10b981, 14);
          setEnteringHome(true);
          setTimeout(() => { window.location.href = '/messageboard'; }, 520);
        };
      } else if (pPos.distanceTo(carGroup.position) < 5.5) {
        focusDir = carGroup.position.clone().normalize();
        setActivePromptKind('car');
        setPromptText(currentMode === 'car' ? '下车漫步' : '点火驾驶复古敞篷小车');
        activeAction = () => {
          currentMode = currentMode === 'car' ? 'walk' : 'car';
          planetSFX.playCar();
          camFovBoost = currentMode === 'car' ? 8 : 3;
          camShake = 0.35;
          vehicleBounceTarget = carGroup;
          vehicleBouncePhase = 1.0;
          spawnShockwave(playerDir, 0xd94f22, 9);
          spawnBurst(carGroup.position, playerDir, 0xfbbf24, 16, 0.18);
          showToast(currentMode === 'car' ? '🚗 引擎轰鸣！沿赤道敞篷兜风' : '🚶 已停稳下车');
        };
      } else if (pPos.distanceTo(lighthouseGroup.position) < 7.5) {
        focusDir = lighthouseDir;
        setActivePromptKind('lighthouse');
        setPromptText('点亮赤道灯塔 · 释放全星光脉冲');
        activeAction = () => {
          beaconBoost = 1.0;
          camFovBoost = 9;
          camShake = 0.32;
          planetSFX.playLighthouse();
          spawnShockwave(lighthouseDir, 0xfef08a, 28);
          spawnBurst(lighthouseGroup.position, lighthouseDir, 0xfde047, 24, 0.26);
          showToast('🗼 灯塔超频！金色星光波扫过整颗星球');
        };
      } else if (pPos.distanceTo(boatGroup.position) < 6.0) {
        focusDir = boatGroup.position.clone().normalize();
        setActivePromptKind('boat');
        setPromptText(currentMode === 'boat' ? '靠岸下船' : '扬帆起航 · 东海巡游');
        activeAction = () => {
          currentMode = currentMode === 'boat' ? 'walk' : 'boat';
          planetSFX.playBoat();
          camFovBoost = currentMode === 'boat' ? 7 : 3;
          vehicleBounceTarget = boatGroup;
          vehicleBouncePhase = 1.0;
          spawnShockwave(playerDir, 0x38bdf8, 11);
          spawnBurst(boatGroup.position, playerDir, 0xbae6fd, 18, 0.18);
          showToast(currentMode === 'boat' ? '⛵ 白帆鼓风！驶入东海蔚蓝航道' : '🚶 帆船已靠岸');
        };
      } else if (pPos.distanceTo(dockGroup.position) < 6.8) {
        focusDir = dockDir;
        setActivePromptKind('dock');
        setPromptText('从东海捞起一枚发光漂流瓶');
        activeAction = () => {
          planetSFX.playBottle();
          camFovBoost = 5;
          spawnShockwave(dockDir, 0x7dd3fc, 10);
          const seaOrigin = dockGroup.position.clone().addScaledVector(dockDir, 1.0);
          launchBottleArc(seaOrigin, hero.group.position.clone().addScaledVector(playerDir, 2.2), playerDir);
          const msg = DRIFT_BOTTLES[Math.floor(Math.random() * DRIFT_BOTTLES.length)];
          setTimeout(() => setBottleLetter(msg), 520);
        };
      } else if (pPos.distanceTo(observatoryGroup.position) < 7.5) {
        focusDir = summitDir;
        setActivePromptKind('aurora');
        setPromptText(auroraTargetOpacity > 0.1 ? '收起南极极光天幕' : '唤醒南极极光天幕');
        activeAction = () => {
          const turningOn = auroraTargetOpacity < 0.1;
          auroraTargetOpacity = turningOn ? 0.55 : 0;
          planetSFX.playAurora();
          camFovBoost = 8;
          spawnShockwave(summitDir, 0x2dd4bf, 22);
          spawnBurst(observatoryGroup.position, summitDir, 0x2dd4bf, 24, 0.22);
          showToast(turningOn ? '🌌 南极玻璃穹顶共振，极光天幕已展开！' : '✨ 极光缓缓隐入星海');
        };
      } else if (pPos.distanceTo(cableGroup.position) < 6.0) {
        focusDir = cableGroup.position.clone().normalize();
        setActivePromptKind('cable');
        setPromptText('乘坐南极悬空观光缆车');
        activeAction = () => {
          cableRiding = true;
          currentMode = 'cable';
          planetSFX.playBoat();
          camFovBoost = 7;
          vehicleBounceTarget = cableGroup;
          vehicleBouncePhase = 1.0;
          spawnShockwave(playerDir, 0xf59e0b, 10);
          showToast('🚡 缆车铃响！正在升空前往南极观景站');
        };
      } else {
        setActivePromptKind(null);
        setPromptText(null);
        activeAction = null;
      }

      // Animate Diegetic 3D World Focus Ring
      if (focusDir) {
        placeOnSphere(focusRing, focusDir, 0.32);
        focusRing.rotateX(Math.PI / 2);
        const pulse = 1 + Math.sin(tickCount * 0.14) * 0.16;
        focusRing.scale.setScalar(pulse);
        (focusRing.material as THREE.MeshBasicMaterial).opacity = 0.72;
      } else {
        (focusRing.material as THREE.MeshBasicMaterial).opacity = 0;
      }

      // Update Shockwave Rings
      for (let i = shockwaves.length - 1; i >= 0; i--) {
        const sw = shockwaves[i];
        sw.scale += (sw.maxScale - sw.scale) * 0.1 + 0.18;
        sw.mesh.scale.setScalar(sw.scale);
        sw.mat.opacity *= 0.91;
        if (sw.mat.opacity < 0.02) {
          scene.remove(sw.mesh);
          shockwaves.splice(i, 1);
        }
      }

      // Update 3D Flying Drift Bottle Arcs
      for (let i = flyingBottles.length - 1; i >= 0; i--) {
        const fb = flyingBottles[i];
        fb.t += 0.032;
        const p = new THREE.Vector3().lerpVectors(fb.start, fb.target, Math.min(1, fb.t));
        p.addScaledVector(fb.normal, Math.sin(fb.t * Math.PI) * 5.2);
        fb.mesh.position.copy(p);
        fb.mesh.rotation.x += 0.16;
        fb.mesh.rotation.z += 0.12;
        if (fb.t >= 1) {
          spawnBurst(fb.target, fb.normal, 0x7dd3fc, 16, 0.16);
          scene.remove(fb.mesh);
          flyingBottles.splice(i, 1);
        }
      }

      // Update Particles
      for (let i = particles.length - 1; i >= 0; i--) {
        const pt = particles[i];
        pt.mesh.position.add(pt.vel);
        pt.life -= 0.022;
        pt.mesh.scale.setScalar(Math.max(0.01, pt.life));
        if (pt.life <= 0) {
          scene.remove(pt.mesh);
          particles.splice(i, 1);
        }
      }

      // Camera Positioning + Dynamic FOV Kick & Micro-Shake Juice
      const targetFov = 48 + camFovBoost;
      if (Math.abs(camera.fov - targetFov) > 0.05) {
        camera.fov += (targetFov - camera.fov) * 0.16;
        camera.updateProjectionMatrix();
      }
      camFovBoost *= 0.91;
      camShake *= 0.85;

      if (overviewRef.current) {
        const t = tickCount * 0.004;
        const ovPos = new THREE.Vector3(Math.cos(t) * (R * 2.55), R * 0.95, Math.sin(t) * (R * 2.55));
        camera.position.lerp(ovPos, 0.06);
        camera.up.lerp(new THREE.Vector3(0, 1, 0), 0.06);
        camera.lookAt(0, 0, 0);
      } else {
        const up = playerDir.clone();
        const back = camBasisFwd.clone().negate();
        const targetCamPos = hero.group.position
          .clone()
          .addScaledVector(back, camDist * Math.cos(camPitch))
          .addScaledVector(up, camDist * Math.sin(camPitch) + 2.4);
        if (camShake > 0.02) {
          targetCamPos.x += (Math.random() - 0.5) * camShake;
          targetCamPos.y += (Math.random() - 0.5) * camShake;
        }
        camera.position.lerp(targetCamPos, 0.12);
        camera.up.lerp(up, 0.14);
        camera.lookAt(hero.group.position.clone().addScaledVector(up, 1.4));
      }

      renderer.render(scene, camera);
    };

    animate();

    const onResize = () => {
      if (!container) return;
      camera.aspect = container.clientWidth / container.clientHeight;
      camera.updateProjectionMatrix();
      renderer.setSize(container.clientWidth, container.clientHeight);
    };
    window.addEventListener('resize', onResize);

    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener('resize', onResize);
      window.removeEventListener('pointermove', onPointerMove);
      window.removeEventListener('pointerup', onPointerUp);
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
      renderer.domElement.removeEventListener('pointerdown', onPointerDown);
      renderer.domElement.removeEventListener('wheel', onWheel);
      renderer.dispose();
    };
  }, [isNight, doorLabel]);

  const modeBadge = {
    walk: { label: '漫步', icon: User },
    swim: { label: '涉水', icon: Ship },
    car: { label: '敞篷车', icon: Car },
    boat: { label: '双桅帆船', icon: Ship },
    cable: { label: '悬空缆车', icon: CableCar },
    climb: { label: '踏雪', icon: Compass },
  }[moveMode];
  const ModeIcon = modeBadge.icon;

  return (
    <div className={`relative w-full h-[100dvh] overflow-hidden select-none transition-opacity duration-500 ${enteringHome ? 'opacity-0 scale-105' : 'opacity-100'}`}>
      <div ref={mountRef} className="w-full h-full cursor-grab active:cursor-grabbing" />

      {/* Top-Left Minimal Glass Back + Status */}
      <div className="fixed top-4 left-4 sm:top-6 sm:left-6 z-30 flex items-center gap-2">
        <a
          href="/"
          className="min-h-[40px] px-3.5 rounded-full bg-white/80 dark:bg-zinc-900/75 backdrop-blur-xl border border-black/10 dark:border-white/15 text-stone-900 dark:text-stone-100 text-xs font-medium inline-flex items-center gap-1.5 shadow-lg hover:scale-[1.02] transition-transform"
        >
          <ArrowLeft className="w-3.5 h-3.5" />
          <span>返回星轨</span>
        </a>
        <div className="hidden sm:inline-flex items-center gap-2 min-h-[40px] px-3.5 rounded-full bg-white/75 dark:bg-zinc-900/70 backdrop-blur-xl border border-black/10 dark:border-white/15 text-stone-800 dark:text-stone-200 text-xs font-mono shadow-lg">
          <ModeIcon className="w-3.5 h-3.5 text-[#C85A32]" />
          <span>{modeBadge.label}</span>
          <span className="opacity-30">|</span>
          <Star className="w-3.5 h-3.5 text-amber-500 fill-amber-400" />
          <span>{starsCollected}/12</span>
        </div>
      </div>

      {/* Top-Right Compact Controls */}
      <div className="fixed top-4 right-4 sm:top-6 sm:right-6 z-30 flex items-center gap-1.5">
        <button
          type="button"
          onClick={() => setShowOverview((v) => !v)}
          className={`min-h-[40px] px-3.5 rounded-full backdrop-blur-xl border text-xs font-medium inline-flex items-center gap-1.5 shadow-lg transition-colors ${
            showOverview
              ? 'bg-[#1C1917] text-[#F6F3EC] border-transparent'
              : 'bg-white/80 dark:bg-zinc-900/75 border-black/10 dark:border-white/15 text-stone-800 dark:text-stone-100'
          }`}
        >
          <Eye className="w-3.5 h-3.5" />
          <span className="hidden sm:inline">{showOverview ? '回到角色' : '全景微缩'}</span>
        </button>

        <button
          type="button"
          onClick={() => setShowSkinModal((v) => !v)}
          className="min-h-[40px] px-3.5 rounded-full bg-white/80 dark:bg-zinc-900/75 backdrop-blur-xl border border-black/10 dark:border-white/15 text-stone-800 dark:text-stone-100 text-xs font-medium inline-flex items-center gap-1.5 shadow-lg"
        >
          <Sparkles className="w-3.5 h-3.5 text-[#C85A32]" />
          <span className="hidden sm:inline">换装</span>
        </button>

        <button
          type="button"
          onClick={() => setIsNight((v) => !v)}
          className="w-10 h-10 rounded-full bg-white/80 dark:bg-zinc-900/75 backdrop-blur-xl border border-black/10 dark:border-white/15 text-stone-800 dark:text-stone-100 grid place-items-center shadow-lg"
          aria-label="切换星球昼夜"
        >
          {isNight ? <Sun className="w-4 h-4 text-amber-300" /> : <Moon className="w-4 h-4 text-stone-700" />}
        </button>
      </div>

      {/* Bottom Landmark Teleport & Direct Site Portal Bar */}
      <div className="fixed bottom-4 left-1/2 -translate-x-1/2 z-30 flex items-center gap-1 px-2 py-1.5 rounded-full bg-white/80 dark:bg-zinc-900/75 backdrop-blur-xl border border-black/10 dark:border-white/15 shadow-xl max-w-[95vw] overflow-x-auto scrollbar-none">
        {PLANET_LANDMARKS.map((lm) => (
          <button
            key={lm.id}
            type="button"
            onClick={() => teleportRef.current(lm.dir, lm.name)}
            onDoubleClick={() => { window.location.href = lm.href; }}
            className="min-h-[36px] px-3 rounded-full text-xs font-medium text-stone-700 dark:text-stone-200 hover:bg-stone-900/10 dark:hover:bg-white/10 whitespace-nowrap transition-colors"
            title={`${lm.desc}（单击传送至地标 · 双击直达页面）`}
          >
            {lm.name}
          </button>
        ))}
      </div>

      {/* Tactile Keycap Contextual Action Prompt */}
      {promptText && (
        <button
          type="button"
          onClick={() => interactTriggerRef.current()}
          className="group fixed bottom-20 left-1/2 -translate-x-1/2 z-30 pl-2.5 pr-5 py-2 rounded-full bg-[#1C1917]/92 text-[#F6F3EC] text-xs sm:text-sm font-medium shadow-[0_14px_40px_rgba(0,0,0,0.4)] border border-amber-300/35 backdrop-blur-xl hover:bg-[#C85A32] hover:border-white/40 transition-all duration-300 hover:scale-105 inline-flex items-center gap-2.5"
        >
          <span className="w-7 h-7 rounded-full bg-amber-400 text-[#1C1917] font-mono font-bold text-xs grid place-items-center shadow-[0_0_16px_rgba(251,191,36,0.75)] group-hover:scale-110 transition-transform">
            F
          </span>
          <span className="whitespace-nowrap">{promptText}</span>
        </button>
      )}

      {/* Glass Drift Bottle Letter Modal */}
      {bottleLetter && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div className="absolute inset-0 bg-black/45 backdrop-blur-sm" onClick={() => setBottleLetter(null)} />
          <div className="relative z-10 max-w-md w-full rounded-3xl bg-[#FAF8F3]/95 dark:bg-[#14171F]/95 border border-sky-400/30 p-6 sm:p-7 shadow-[0_24px_70px_rgba(0,0,0,0.35)] text-center space-y-4">
            <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-sky-500/12 text-sky-600 dark:text-sky-300 text-[11px] font-mono">
              <span>🍾 东海漂流瓶信笺</span>
            </div>
            <p className="font-serif text-base sm:text-lg text-stone-900 dark:text-stone-100 leading-relaxed">
              {bottleLetter}
            </p>
            <button
              type="button"
              onClick={() => setBottleLetter(null)}
              className="min-h-[40px] px-5 rounded-full bg-[#1C1917] dark:bg-[#F5F2EB] text-[#F6F3EC] dark:text-[#0E1014] text-xs font-semibold inline-flex items-center gap-1.5 hover:opacity-90 transition-opacity"
            >
              <X className="w-3.5 h-3.5" />
              <span>收好信笺</span>
            </button>
          </div>
        </div>
      )}

      {/* Toast Message */}
      {toastMsg && (
        <div className="fixed top-20 left-1/2 -translate-x-1/2 z-40 px-4 py-2 rounded-full bg-[#1C1917]/90 text-[#F6F3EC] text-xs font-mono shadow-xl backdrop-blur-md">
          {toastMsg}
        </div>
      )}

      {/* Compact Skin Picker Modal */}
      {showSkinModal && (
        <div className="fixed top-20 right-4 sm:right-6 z-40 w-64 p-3 rounded-2xl bg-white/95 dark:bg-zinc-900/95 backdrop-blur-xl border border-black/10 dark:border-white/15 shadow-2xl space-y-1.5">
          <div className="px-2 py-1 text-[11px] font-mono text-stone-500 dark:text-stone-400">
            选择手办角色配色（快捷键 C）
          </div>
          {PLANET_SKINS.map((sk, idx) => (
            <button
              key={sk.id}
              type="button"
              onClick={() => {
                setSkinIdx(idx);
                setShowSkinModal(false);
              }}
              className={`w-full flex items-center gap-2.5 px-2.5 py-2 rounded-xl text-xs font-medium transition-colors ${
                idx === skinIdx
                  ? 'bg-[#C85A32]/15 text-[#C85A32]'
                  : 'text-stone-700 dark:text-stone-200 hover:bg-black/5 dark:hover:bg-white/10'
              }`}
            >
              <span className="w-4 h-4 rounded-full border border-black/15 shrink-0" style={{ background: sk.head }} />
              <span className="w-2.5 h-2.5 rounded-full shrink-0 -ml-1.5" style={{ background: sk.accent }} />
              <span>{sk.name}</span>
            </button>
          ))}
        </div>
      )}

      {/* Subtle Bottom-Left Controls Legend */}
      <div className="hidden lg:block fixed bottom-5 left-6 z-20 text-[11px] font-mono text-stone-600 dark:text-stone-400 bg-white/60 dark:bg-zinc-900/55 px-3 py-1.5 rounded-full backdrop-blur-md border border-black/5 dark:border-white/10">
        WASD 移动 · 拖拽视角 · Space 跳跃 · F 互动
      </div>
    </div>
  );
};
