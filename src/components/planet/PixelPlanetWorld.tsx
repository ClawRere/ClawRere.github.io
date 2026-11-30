import React, { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { Sparkles, Home, User, Car, Ship, CableCar, Compass, Star, Sun, Moon } from 'lucide-react';

export interface PlanetSkin {
  id: string;
  name: string;
  head: string;
  torso: string;
  legs: string;
  accent: string;
}

export const PLANET_SKINS: PlanetSkin[] = [
  { id: 'leidadada', name: '磊大大', head: '#f5cba7', torso: '#D97757', legs: '#334155', accent: '#fbbf24' },
  { id: 'explorer', name: '像素探险家', head: '#fde68a', torso: '#10b981', legs: '#78350f', accent: '#34d399' },
  { id: 'astronaut', name: '赛博宇航员', head: '#e2e8f0', torso: '#3b82f6', legs: '#1e293b', accent: '#38bdf8' },
  { id: 'dragon', name: '暖橙小火龙', head: '#fb923c', torso: '#ea580c', legs: '#9a3412', accent: '#fde047' },
];

type MoveMode = 'walk' | 'swim' | 'car' | 'boat' | 'cable' | 'climb';

function makePixelTexture(
  size: number,
  palette: string[],
  noiseSeed = 1,
  repeat = 1
): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = size;
  c.height = size;
  const ctx = c.getContext('2d')!;
  let s = noiseSeed * 9973;
  const rand = () => {
    s = (s * 16807) % 2147483647;
    return (s - 1) / 2147483646;
  };
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      ctx.fillStyle = palette[Math.floor(rand() * palette.length)];
      ctx.fillRect(x, y, 1, 1);
    }
  }
  const tex = new THREE.CanvasTexture(c);
  tex.magFilter = THREE.NearestFilter;
  tex.minFilter = THREE.NearestFilter;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(repeat, repeat);
  return tex;
}

const DRIFT_BOTTLES = [
  '🌊 漂流瓶：「用 AI 重新定义产品边界，把确定性留给人。」',
  '🍾 漂流瓶：「5W1H 穿透本质，事实与假设分层决策。」',
  '✨ 漂流瓶：「站内隐藏了 93+ 原生动效实验室，欢迎去娱乐馆探索！」',
  '🎵 漂流瓶：「累了可以去音乐馆听一首黑胶轻音乐，或者去雨夜电影院。」',
];

export const PixelPlanetWorld: React.FC = () => {
  const mountRef = useRef<HTMLDivElement>(null);
  const [skinIdx, setSkinIdx] = useState(0);
  const [moveMode, setMoveMode] = useState<MoveMode>('walk');
  const [promptText, setPromptText] = useState<string | null>(null);
  const [toastMsg, setToastMsg] = useState<string | null>(null);
  const [starsCollected, setStarsCollected] = useState(0);
  const [isNight, setIsNight] = useState(true);
  const [doorLabel, setDoorLabel] = useState('进入磊大大の小栈');
  const [enteringHome, setEnteringHome] = useState(false);

  const keysRef = useRef<Record<string, boolean>>({});
  const interactTriggerRef = useRef<() => void>(() => {});
  const skinRef = useRef(PLANET_SKINS[0]);

  useEffect(() => {
    skinRef.current = PLANET_SKINS[skinIdx];
  }, [skinIdx]);

  useEffect(() => {
    try {
      const raw = localStorage.getItem('planet_config');
      if (raw) {
        const cfg = JSON.parse(raw);
        if (cfg.doorLabel) setDoorLabel(cfg.doorLabel);
        if (cfg.dayNight === 'day') setIsNight(false);
        if (cfg.defaultSkin) {
          const found = PLANET_SKINS.findIndex((s) => s.id === cfg.defaultSkin);
          if (found >= 0) setSkinIdx(found);
        }
      }
    } catch {}
  }, []);

  const showToast = (msg: string) => {
    setToastMsg(msg);
    window.clearTimeout((showToast as any)._t);
    (showToast as any)._t = window.setTimeout(() => setToastMsg(null), 3200);
  };

  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    // Massive Planet (R = 900) -> flat horizon feel (like Bruno Simon Folio-2019), ~15-25 min full lap on foot!
    const R = 900;
    const scene = new THREE.Scene();
    scene.background = new THREE.Color(isNight ? 0x0b1020 : 0x87ceeb);
    scene.fog = new THREE.FogExp2(isNight ? 0x0b1020 : 0x9bd7f5, 0.0038);

    const camera = new THREE.PerspectiveCamera(
      52,
      container.clientWidth / container.clientHeight,
      0.5,
      2000
    );

    const renderer = new THREE.WebGLRenderer({ antialias: false });
    renderer.setSize(container.clientWidth, container.clientHeight);
    renderer.setPixelRatio(Math.min(2, window.devicePixelRatio || 1));
    container.innerHTML = '';
    container.appendChild(renderer.domElement);

    // Warm Studio Lighting (Bruno Simon inspired warm key + cool fill)
    const ambient = new THREE.AmbientLight(isNight ? 0x8ea4d2 : 0xffffff, isNight ? 0.8 : 0.95);
    scene.add(ambient);
    const sun = new THREE.DirectionalLight(isNight ? 0xffe4b5 : 0xfffbeb, isNight ? 1.15 : 1.35);
    sun.position.set(180, 320, 140);
    scene.add(sun);

    // Reusable 16x16 Pixel Textures (< 5 KB total)
    const texGrass = makePixelTexture(16, ['#4ade80', '#22c55e', '#16a34a', '#15803d'], 11, 80);
    const texWater = makePixelTexture(16, ['#0ea5e9', '#0284c7', '#38bdf8', '#0369a1'], 22, 60);
    const texWood = makePixelTexture(16, ['#92400e', '#b45309', '#78350f', '#a16207'], 55, 1);
    const texLeaf = makePixelTexture(16, ['#16a34a', '#15803d', '#22c55e', '#166534'], 66, 1);
    const texRoof = makePixelTexture(16, ['#dc2626', '#b91c1c', '#ef4444', '#991b1b'], 77, 1);

    // Starfield
    const starGeo = new THREE.BufferGeometry();
    const starVerts: number[] = [];
    for (let i = 0; i < 650; i++) {
      const v = new THREE.Vector3(Math.random() - 0.5, Math.random() - 0.5, Math.random() - 0.5)
        .normalize()
        .multiplyScalar(R + 320 + Math.random() * 240);
      starVerts.push(v.x, v.y, v.z);
    }
    starGeo.setAttribute('position', new THREE.Float32BufferAttribute(starVerts, 3));
    scene.add(
      new THREE.Points(
        starGeo,
        new THREE.PointsMaterial({ color: 0xffffff, size: 2.2, opacity: isNight ? 0.9 : 0.18, transparent: true })
      )
    );

    // Biomes by latitude (dir.y)
    const getBiome = (dir: THREE.Vector3): 'island' | 'water' | 'road' | 'mountain' => {
      if (dir.y > 0.78) return 'island';
      if (dir.y > 0.35) return 'water';
      if (dir.y > -0.35) return 'road';
      return 'mountain';
    };

    const getTerrainRadius = (dir: THREE.Vector3): number => {
      const b = getBiome(dir);
      if (b === 'water') return R - 0.9;
      if (b === 'mountain') {
        const peak = Math.max(0, -dir.y - 0.35) * 45;
        return R + peak;
      }
      return R;
    };

    // Planet Surface Sphere
    const planetGeo = new THREE.IcosahedronGeometry(R, 6);
    const posAttr = planetGeo.attributes.position;
    const colors: number[] = [];
    const cTmp = new THREE.Color();
    for (let i = 0; i < posAttr.count; i++) {
      const dir = new THREE.Vector3(posAttr.getX(i), posAttr.getY(i), posAttr.getZ(i)).normalize();
      const tr = getTerrainRadius(dir);
      posAttr.setXYZ(i, dir.x * tr, dir.y * tr, dir.z * tr);
      const b = getBiome(dir);
      if (b === 'island') cTmp.set(0x4ade80);
      else if (b === 'water') cTmp.set(0x0ea5e9);
      else if (b === 'road') cTmp.set(0x64748b);
      else cTmp.set(dir.y < -0.68 ? 0xf8fafc : 0x94a3b8);
      colors.push(cTmp.r, cTmp.g, cTmp.b);
    }
    planetGeo.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
    planetGeo.computeVertexNormals();
    scene.add(
      new THREE.Mesh(
        planetGeo,
        new THREE.MeshLambertMaterial({ vertexColors: true, map: texGrass, flatShading: true })
      )
    );

    // Water Shell
    scene.add(
      new THREE.Mesh(
        new THREE.SphereGeometry(R - 0.35, 48, 32),
        new THREE.MeshLambertMaterial({ map: texWater, transparent: true, opacity: 0.72 })
      )
    );

    const placeOnSphere = (obj: THREE.Object3D, dir: THREE.Vector3, extraY = 0) => {
      const n = dir.clone().normalize();
      const r = getTerrainRadius(n) + extraY;
      obj.position.copy(n.clone().multiplyScalar(r));
      obj.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), n);
    };

    // === CENTER ISLAND WOODEN CABIN ("磊大大の小栈") ===
    const houseGroup = new THREE.Group();
    const walls = new THREE.Mesh(
      new THREE.BoxGeometry(5.2, 3.4, 4.6),
      new THREE.MeshLambertMaterial({ map: texWood })
    );
    walls.position.y = 1.7;
    houseGroup.add(walls);

    const roof = new THREE.Mesh(
      new THREE.ConeGeometry(4.4, 2.5, 4),
      new THREE.MeshLambertMaterial({ map: texRoof })
    );
    roof.position.y = 4.6;
    roof.rotation.y = Math.PI / 4;
    houseGroup.add(roof);

    const door = new THREE.Mesh(
      new THREE.BoxGeometry(1.4, 2.2, 0.25),
      new THREE.MeshBasicMaterial({ color: 0xfbbf24 })
    );
    door.position.set(0, 1.1, 2.35);
    houseGroup.add(door);

    const winMat = new THREE.MeshBasicMaterial({ color: 0xfde047 });
    const winL = new THREE.Mesh(new THREE.BoxGeometry(0.9, 0.9, 0.25), winMat);
    winL.position.set(-1.5, 1.9, 2.35);
    const winR = new THREE.Mesh(new THREE.BoxGeometry(0.9, 0.9, 0.25), winMat);
    winR.position.set(1.5, 1.9, 2.35);
    houseGroup.add(winL, winR);

    const houseDir = new THREE.Vector3(0, 1, 0.008).normalize();
    placeOnSphere(houseGroup, houseDir, 0);
    scene.add(houseGroup);

    const portalRing = new THREE.Mesh(
      new THREE.RingGeometry(1.6, 2.1, 20),
      new THREE.MeshBasicMaterial({ color: 0xfbbf24, side: THREE.DoubleSide })
    );
    placeOnSphere(portalRing, new THREE.Vector3(0, 1, 0.014).normalize(), 0.12);
    portalRing.rotateX(Math.PI / 2);
    scene.add(portalRing);

    // === INSTANCED PIXEL TREES & GRASS ACROSS THE HUGE ISLAND & BIOMES ===
    const treeCount = 140;
    const trunkInst = new THREE.InstancedMesh(
      new THREE.BoxGeometry(0.8, 2.2, 0.8),
      new THREE.MeshLambertMaterial({ map: texWood }),
      treeCount
    );
    const crownInst = new THREE.InstancedMesh(
      new THREE.BoxGeometry(2.6, 2.5, 2.6),
      new THREE.MeshLambertMaterial({ map: texLeaf }),
      treeCount
    );
    const treePositions: THREE.Vector3[] = [];
    const dummy = new THREE.Object3D();

    for (let i = 0; i < treeCount; i++) {
      const ang = (i * 2.39996) % (Math.PI * 2);
      const rad = 0.03 + ((i % 20) / 20) * 0.56;
      const d = new THREE.Vector3(Math.cos(ang) * rad, 1.0, Math.sin(ang) * rad).normalize();
      placeOnSphere(dummy, d, 1.1);
      dummy.updateMatrix();
      trunkInst.setMatrixAt(i, dummy.matrix);

      placeOnSphere(dummy, d, 3.0);
      dummy.updateMatrix();
      crownInst.setMatrixAt(i, dummy.matrix);
      treePositions.push(dummy.position.clone());
    }
    scene.add(trunkInst, crownInst);

    const grassCount = 260;
    const grassInst = new THREE.InstancedMesh(
      new THREE.BoxGeometry(0.65, 0.75, 0.65),
      new THREE.MeshLambertMaterial({ map: texGrass }),
      grassCount
    );
    const grassPositions: THREE.Vector3[] = [];
    for (let i = 0; i < grassCount; i++) {
      const ang = (i * 1.618033) * Math.PI * 2;
      const rad = 0.02 + ((i % 25) / 25) * 0.58;
      const d = new THREE.Vector3(Math.cos(ang) * rad, 1.0, Math.sin(ang) * rad).normalize();
      placeOnSphere(dummy, d, 0.35);
      dummy.updateMatrix();
      grassInst.setMatrixAt(i, dummy.matrix);
      grassPositions.push(dummy.position.clone());
    }
    scene.add(grassInst);

    // === VEHICLES & CABLE CAR ===
    // 1. Pixel Car parked near the center island road edge
    const carGroup = new THREE.Group();
    const carBody = new THREE.Mesh(new THREE.BoxGeometry(2.1, 0.9, 3.4), new THREE.MeshLambertMaterial({ color: 0xef4444 }));
    carBody.position.y = 0.65;
    const carCabin = new THREE.Mesh(new THREE.BoxGeometry(1.6, 0.7, 1.6), new THREE.MeshLambertMaterial({ color: 0xf8fafc }));
    carCabin.position.set(0, 1.35, -0.15);
    carGroup.add(carBody, carCabin);
    const carDir = new THREE.Vector3(0.032, 1, 0.01).normalize();
    placeOnSphere(carGroup, carDir);
    scene.add(carGroup);

    // 2. Pixel Boat at the Ocean Ring Shore
    const boatGroup = new THREE.Group();
    const boatHull = new THREE.Mesh(new THREE.BoxGeometry(1.9, 0.7, 3.4), new THREE.MeshLambertMaterial({ map: texWood }));
    boatHull.position.y = 0.3;
    const boatMast = new THREE.Mesh(new THREE.BoxGeometry(0.24, 2.6, 0.24), new THREE.MeshLambertMaterial({ map: texWood }));
    boatMast.position.set(0, 1.5, 0);
    const boatSail = new THREE.Mesh(new THREE.BoxGeometry(1.7, 1.5, 0.12), new THREE.MeshBasicMaterial({ color: 0xffffff }));
    boatSail.position.set(0, 2.0, 0.18);
    boatGroup.add(boatHull, boatMast, boatSail);
    const boatDir = new THREE.Vector3(0.58, 0.75, 0.32).normalize();
    placeOnSphere(boatGroup, boatDir, 0.15);
    scene.add(boatGroup);

    // 3. Cable Car on South Mountain
    const cableGroup = new THREE.Group();
    const cableBox = new THREE.Mesh(new THREE.BoxGeometry(1.8, 1.6, 1.8), new THREE.MeshLambertMaterial({ color: 0xf59e0b }));
    cableBox.position.y = 3.0;
    cableGroup.add(cableBox);
    const cableStartDir = new THREE.Vector3(0, -0.36, 0.93).normalize();
    const cableEndDir = new THREE.Vector3(0, -0.94, 0.34).normalize();
    placeOnSphere(cableGroup, cableStartDir, 0);
    scene.add(cableGroup);

    // === MINI-GAMES ===
    const stars: { mesh: THREE.Mesh; collected: boolean }[] = [];
    for (let i = 0; i < 12; i++) {
      const phi = (i / 12) * Math.PI * 2;
      const rad = i < 6 ? 0.06 + i * 0.035 : 0.45 + (i - 6) * 0.12;
      const d = new THREE.Vector3(Math.cos(phi) * rad, i < 8 ? 1.0 : -0.5, Math.sin(phi) * rad).normalize();
      const sm = new THREE.Mesh(new THREE.OctahedronGeometry(0.85, 0), new THREE.MeshBasicMaterial({ color: 0xfde047 }));
      placeOnSphere(sm, d, 1.6);
      scene.add(sm);
      stars.push({ mesh: sm, collected: false });
    }

    const dockDir = new THREE.Vector3(-0.55, 0.76, 0.34).normalize();
    const dockMesh = new THREE.Mesh(new THREE.BoxGeometry(3.0, 0.5, 3.0), new THREE.MeshLambertMaterial({ map: texWood }));
    placeOnSphere(dockMesh, dockDir, 0.25);
    scene.add(dockMesh);

    const summitDir = new THREE.Vector3(0, -1, 0);
    const summitPad = new THREE.Mesh(new THREE.CylinderGeometry(2.4, 2.8, 0.5, 8), new THREE.MeshBasicMaterial({ color: 0xf43f5e }));
    placeOnSphere(summitPad, summitDir, 0.25);
    scene.add(summitPad);

    // === BLOCKY MINECRAFT-STYLE CHARACTER ===
    const playerGroup = new THREE.Group();
    const headMat = new THREE.MeshLambertMaterial({ color: skinRef.current.head });
    const torsoMat = new THREE.MeshLambertMaterial({ color: skinRef.current.torso });
    const legMat = new THREE.MeshLambertMaterial({ color: skinRef.current.legs });

    const head = new THREE.Mesh(new THREE.BoxGeometry(0.85, 0.85, 0.85), headMat);
    head.position.y = 1.85;
    const torso = new THREE.Mesh(new THREE.BoxGeometry(0.8, 0.95, 0.45), torsoMat);
    torso.position.y = 1.05;
    const armL = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.85, 0.28), torsoMat);
    armL.position.set(-0.58, 1.05, 0);
    const armR = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.85, 0.28), torsoMat);
    armR.position.set(0.58, 1.05, 0);
    const legL = new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.72, 0.34), legMat);
    legL.position.set(-0.2, 0.36, 0);
    const legR = new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.72, 0.34), legMat);
    legR.position.set(0.2, 0.36, 0);

    playerGroup.add(head, torso, armL, armR, legL, legR);
    scene.add(playerGroup);

    // === GIMBAL-FREE PARALLEL TRANSPORT SPHERICAL STATE ===
    const playerDir = new THREE.Vector3(0, 1, 0.028).normalize();
    const prevPlayerDir = playerDir.clone();
    // Persistent camera forward vector on the tangent plane (rotated by Q/E & mouse!)
    const camBasisFwd = new THREE.Vector3(0, 0, -1).projectOnPlane(playerDir).normalize();
    const charFacingFwd = camBasisFwd.clone();

    let camPitch = 0.42;
    let camDist = 20;
    let jumpHeight = 0;
    let jumpVel = 0;
    let currentMode: MoveMode = 'walk';
    let cableT = 0;
    let cableRiding = false;
    let cableDirSign = 1;

    // Particle Pool
    const particles: { mesh: THREE.Mesh; vel: THREE.Vector3; life: number }[] = [];
    const spawnBurst = (origin: THREE.Vector3, normal: THREE.Vector3, colorHex: number, count = 8, speed = 0.16) => {
      for (let i = 0; i < count; i++) {
        const pm = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.32, 0.32), new THREE.MeshBasicMaterial({ color: colorHex }));
        pm.position.copy(origin);
        scene.add(pm);
        const vel = normal
          .clone()
          .multiplyScalar(speed * (0.6 + Math.random()))
          .add(new THREE.Vector3((Math.random() - 0.5) * speed, (Math.random() - 0.5) * speed, (Math.random() - 0.5) * speed));
        particles.push({ mesh: pm, vel, life: 1.0 });
      }
    };

    // Mouse Controls: drag or move to steer camera direction smoothly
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
      camPitch = Math.max(0.14, Math.min(1.15, camPitch + dy * 0.0045));
      lastMouse = { x: e.clientX, y: e.clientY };
    };
    const onPointerUp = () => {
      isDragging = false;
    };
    const onWheel = (e: WheelEvent) => {
      camDist = Math.max(10, Math.min(48, camDist + e.deltaY * 0.015));
    };

    renderer.domElement.addEventListener('pointerdown', onPointerDown);
    window.addEventListener('pointermove', onPointerMove);
    window.addEventListener('pointerup', onPointerUp);
    renderer.domElement.addEventListener('wheel', onWheel, { passive: true });

    let activeAction: (() => void) | null = null;
    interactTriggerRef.current = () => {
      if (activeAction) activeAction();
    };

    const onKeyDown = (e: KeyboardEvent) => {
      const k = e.key.toLowerCase();
      keysRef.current[k] = true;
      if (k === 'f') interactTriggerRef.current();
      if (k === 'c') setSkinIdx((s) => (s + 1) % PLANET_SKINS.length);
      if (k === ' ' && jumpHeight === 0) jumpVel = 0.34;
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
    let lastGrassBurst = 0;
    const qTransport = new THREE.Quaternion();

    const animate = () => {
      raf = requestAnimationFrame(animate);
      tickCount++;

      if (lastSkinId !== skinRef.current.id) {
        lastSkinId = skinRef.current.id;
        headMat.color.set(skinRef.current.head);
        torsoMat.color.set(skinRef.current.torso);
        legMat.color.set(skinRef.current.legs);
      }

      const keys = keysRef.current;

      // Q / E Smooth Camera Rotation around Planet Surface Normal!
      if (keys['q']) {
        camBasisFwd.applyAxisAngle(playerDir, 0.032).projectOnPlane(playerDir).normalize();
      }
      if (keys['e']) {
        camBasisFwd.applyAxisAngle(playerDir, -0.032).projectOnPlane(playerDir).normalize();
      }

      // WASD Movement strictly aligned with Camera Direction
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
        cableT += 0.004 * cableDirSign;
        if (cableT >= 1 || cableT <= 0) {
          cableT = Math.max(0, Math.min(1, cableT));
          cableDirSign *= -1;
          cableRiding = false;
          currentMode = 'walk';
          showToast('缆车已到达终点站！');
        }
        prevPlayerDir.copy(playerDir);
        playerDir.lerpVectors(cableStartDir, cableEndDir, cableT).normalize();
        qTransport.setFromUnitVectors(prevPlayerDir, playerDir);
        camBasisFwd.applyQuaternion(qTransport).projectOnPlane(playerDir).normalize();
        placeOnSphere(cableGroup, playerDir, 0);
        placeOnSphere(playerGroup, playerDir, 2.5);
      } else {
        const basisRight = new THREE.Vector3().crossVectors(camBasisFwd, playerDir).normalize();
        const moveVec = new THREE.Vector3()
          .addScaledVector(camBasisFwd, moveF)
          .addScaledVector(basisRight, moveR);

        // Angular speed tuned for R=900 (~15-20 min full lap on foot!)
        const linearSpeed =
          currentMode === 'car'
            ? 0.28
            : currentMode === 'boat'
            ? 0.22
            : currentMode === 'swim'
            ? 0.08
            : 0.11;
        const angSpeed = linearSpeed / R;

        if (moveVec.lengthSq() > 0.001) {
          moveVec.normalize();
          charFacingFwd.copy(moveVec);
          prevPlayerDir.copy(playerDir);
          const axis = new THREE.Vector3().crossVectors(playerDir, moveVec).normalize();
          playerDir.applyAxisAngle(axis, angSpeed).normalize();

          // Parallel-transport camera basis so ZERO gimbal flip anywhere on the planet!
          qTransport.setFromUnitVectors(prevPlayerDir, playerDir);
          camBasisFwd.applyQuaternion(qTransport).projectOnPlane(playerDir).normalize();

          const swing = Math.sin(tickCount * 0.24) * 0.55;
          armL.rotation.x = swing;
          armR.rotation.x = -swing;
          legL.rotation.x = -swing;
          legR.rotation.x = swing;

          if (currentMode === 'car' && tickCount % 5 === 0) {
            spawnBurst(playerGroup.position, playerDir, 0x94a3b8, 2, 0.09);
          } else if (currentMode === 'swim' && tickCount % 8 === 0) {
            spawnBurst(playerGroup.position, playerDir, 0xbae6fd, 3, 0.09);
          }
        } else {
          armL.rotation.x *= 0.82;
          armR.rotation.x *= 0.82;
          legL.rotation.x *= 0.82;
          legR.rotation.x *= 0.82;
        }

        if (jumpHeight > 0 || jumpVel !== 0) {
          jumpHeight += jumpVel;
          jumpVel -= 0.022;
          if (jumpHeight <= 0) {
            jumpHeight = 0;
            jumpVel = 0;
          }
        }

        const extraY = currentMode === 'car' ? 0.95 : currentMode === 'boat' ? 0.55 : jumpHeight;
        placeOnSphere(playerGroup, playerDir, extraY);

        const up = playerDir.clone();
        const fwd = charFacingFwd.clone().projectOnPlane(up).normalize();
        const right = new THREE.Vector3().crossVectors(up, fwd).normalize();
        const mat = new THREE.Matrix4().makeBasis(right, up, fwd);
        playerGroup.quaternion.setFromRotationMatrix(mat);

        if (currentMode === 'car') {
          placeOnSphere(carGroup, playerDir, 0);
          carGroup.quaternion.copy(playerGroup.quaternion);
        } else if (currentMode === 'boat') {
          placeOnSphere(boatGroup, playerDir, 0.15);
          boatGroup.quaternion.copy(playerGroup.quaternion);
        }
      }

      // Tree & Grass Touch Interactions
      if (tickCount - lastTreeBurst > 18) {
        for (const tp of treePositions) {
          if (playerGroup.position.distanceToSquared(tp) < 9.0) {
            lastTreeBurst = tickCount;
            spawnBurst(tp, playerDir, 0x22c55e, 6, 0.14);
            break;
          }
        }
      }
      if (tickCount - lastGrassBurst > 14) {
        for (const gp of grassPositions) {
          if (playerGroup.position.distanceToSquared(gp) < 4.5) {
            lastGrassBurst = tickCount;
            spawnBurst(gp, playerDir, 0xfde047, 3, 0.09);
            break;
          }
        }
      }

      // Collect Pixel Stars
      for (const s of stars) {
        if (s.collected) continue;
        s.mesh.rotation.y += 0.04;
        if (playerGroup.position.distanceToSquared(s.mesh.position) < 7.0) {
          s.collected = true;
          s.mesh.visible = false;
          setStarsCollected((c) => c + 1);
          spawnBurst(s.mesh.position, playerDir, 0xfde047, 12, 0.2);
          showToast('★ 收集到一颗灵感像素星！');
        }
      }

      // Contextual Prompts (F key or click)
      const doorWorld = new THREE.Vector3();
      portalRing.getWorldPosition(doorWorld);
      let nextPrompt: string | null = null;
      activeAction = null;

      if (playerGroup.position.distanceTo(doorWorld) < 4.6) {
        nextPrompt = `[F] ${doorLabel}`;
        activeAction = () => {
          try {
            sessionStorage.setItem('entered_home', '1');
          } catch {}
          setEnteringHome(true);
          setTimeout(() => {
            window.location.href = '/';
          }, 550);
        };
      } else if (currentMode === 'car') {
        nextPrompt = '[F] 下车徒步';
        activeAction = () => {
          currentMode = 'walk';
        };
      } else if (currentMode === 'boat') {
        nextPrompt = '[F] 下船';
        activeAction = () => {
          currentMode = 'walk';
        };
      } else if (!cableRiding && playerGroup.position.distanceTo(carGroup.position) < 4.2) {
        nextPrompt = '[F] 驾驶像素小车 (加速 2.5x)';
        activeAction = () => {
          currentMode = 'car';
          showToast('🚗 已上车！WASD 驾驶，Q/E 旋转视角');
        };
      } else if (!cableRiding && playerGroup.position.distanceTo(boatGroup.position) < 4.5) {
        nextPrompt = '[F] 乘坐像素帆船';
        activeAction = () => {
          currentMode = 'boat';
          showToast('⛵ 已登船！开启海上航行');
        };
      } else if (!cableRiding && playerGroup.position.distanceTo(cableGroup.position) < 4.5) {
        nextPrompt = '[F] 乘坐高山缆车';
        activeAction = () => {
          cableRiding = true;
          currentMode = 'cable';
          showToast('🚡 缆车启动，俯瞰星球雪峰！');
        };
      } else if (playerGroup.position.distanceTo(dockMesh.position) < 4.5) {
        nextPrompt = '[F] 捞起海边漂流瓶';
        activeAction = () => {
          showToast(DRIFT_BOTTLES[Math.floor(Math.random() * DRIFT_BOTTLES.length)]);
        };
      } else if (playerGroup.position.distanceTo(summitPad.position) < 4.5) {
        nextPrompt = '[F] 发射山顶像素烟花';
        activeAction = () => {
          const cols = [0xf43f5e, 0xfbbf24, 0x38bdf8, 0xa855f7];
          spawnBurst(
            summitPad.position.clone().addScaledVector(playerDir, 5.5),
            playerDir,
            cols[Math.floor(Math.random() * cols.length)],
            20,
            0.28
          );
          showToast('🎆 山顶像素烟花绽放！');
        };
      }
      setPromptText(nextPrompt);

      // Update Particles
      for (let i = particles.length - 1; i >= 0; i--) {
        const p = particles[i];
        p.mesh.position.add(p.vel);
        p.life -= 0.03;
        p.mesh.scale.setScalar(Math.max(0.01, p.life));
        if (p.life <= 0) {
          scene.remove(p.mesh);
          particles.splice(i, 1);
        }
      }

      // Smooth Camera strictly behind camBasisFwd (zero gimbal jump!)
      const horizDist = Math.cos(camPitch) * camDist;
      const vertDist = Math.sin(camPitch) * camDist;
      const desiredCam = playerGroup.position
        .clone()
        .addScaledVector(playerDir, vertDist + 1.8)
        .addScaledVector(camBasisFwd, -horizDist);

      camera.position.lerp(desiredCam, 0.14);
      camera.up.lerp(playerDir, 0.14);
      camera.lookAt(playerGroup.position.clone().addScaledVector(playerDir, 1.4));

      renderer.render(scene, camera);
    };

    raf = requestAnimationFrame(animate);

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
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
      window.removeEventListener('pointermove', onPointerMove);
      window.removeEventListener('pointerup', onPointerUp);
      renderer.dispose();
    };
  }, [isNight, doorLabel]);

  const setKey = (k: string, down: boolean) => {
    keysRef.current[k] = down;
  };

  return (
    <div className="fixed inset-0 z-50 bg-[#0b1020] text-white select-none overflow-hidden">
      <div ref={mountRef} className="w-full h-full cursor-grab active:cursor-grabbing" />

      {enteringHome && (
        <div className="fixed inset-0 z-50 bg-cream-50 dark:bg-obsidian flex items-center justify-center transition-opacity duration-500">
          <div className="text-center space-y-2">
            <div className="text-2xl font-serif font-bold text-terracotta">欢迎回家 · {doorLabel}</div>
            <div className="text-xs font-mono opacity-60">正在推开木门...</div>
          </div>
        </div>
      )}

      {/* Top HUD */}
      <div className="fixed top-4 left-4 right-4 z-30 flex flex-wrap items-center justify-between gap-3 pointer-events-none">
        <div className="flex flex-wrap items-center gap-2 pointer-events-auto">
          <button
            type="button"
            onClick={() => setSkinIdx((s) => (s + 1) % PLANET_SKINS.length)}
            className="inline-flex items-center gap-2 px-3.5 py-2 rounded-full bg-black/55 hover:bg-black/75 backdrop-blur-md border border-white/20 text-xs font-mono shadow-lg transition-all"
            title="切换角色皮肤 (快捷键 C)"
          >
            <User className="w-3.5 h-3.5 text-amber-300" />
            <span>角色：{PLANET_SKINS[skinIdx].name}</span>
          </button>

          <div className="inline-flex items-center gap-1.5 px-3 py-2 rounded-full bg-black/55 backdrop-blur-md border border-white/15 text-xs font-mono">
            {moveMode === 'car' ? (
              <Car className="w-3.5 h-3.5 text-rose-400" />
            ) : moveMode === 'boat' ? (
              <Ship className="w-3.5 h-3.5 text-sky-400" />
            ) : moveMode === 'cable' ? (
              <CableCar className="w-3.5 h-3.5 text-amber-400" />
            ) : (
              <Compass className="w-3.5 h-3.5 text-emerald-400" />
            )}
            <span>
              {moveMode === 'car'
                ? '驾驶模式'
                : moveMode === 'boat'
                ? '航行模式'
                : moveMode === 'cable'
                ? '缆车模式'
                : moveMode === 'swim'
                ? '游泳模式'
                : moveMode === 'climb'
                ? '攀爬模式'
                : '徒步探索'}
            </span>
          </div>

          <div className="inline-flex items-center gap-1.5 px-3 py-2 rounded-full bg-black/55 backdrop-blur-md border border-white/15 text-xs font-mono text-amber-300">
            <Star className="w-3.5 h-3.5 fill-current" />
            <span>{starsCollected} / 12</span>
          </div>
        </div>

        <div className="flex items-center gap-2 pointer-events-auto">
          <button
            type="button"
            onClick={() => setIsNight((n) => !n)}
            className="p-2 rounded-full bg-black/55 hover:bg-black/75 backdrop-blur-md border border-white/20 text-amber-300 shadow-lg"
            title="切换昼夜"
          >
            {isNight ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
          </button>
          <a
            href="/"
            onClick={() => {
              try {
                sessionStorage.setItem('entered_home', '1');
              } catch {}
            }}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-terracotta hover:bg-terracotta/90 text-white text-xs font-semibold shadow-lg transition-all"
          >
            <Home className="w-3.5 h-3.5" />
            <span>直达主页</span>
          </a>
        </div>
      </div>

      {/* Contextual Prompt */}
      {promptText && (
        <div className="fixed bottom-28 left-1/2 -translate-x-1/2 z-30">
          <button
            type="button"
            onClick={() => interactTriggerRef.current()}
            className="px-5 py-2.5 rounded-full bg-amber-400 hover:bg-amber-300 text-zinc-950 font-bold text-sm shadow-2xl border-2 border-white animate-bounce"
          >
            {promptText}
          </button>
        </div>
      )}

      {toastMsg && (
        <div className="fixed top-20 left-1/2 -translate-x-1/2 z-30 px-4 py-2 rounded-full bg-black/75 backdrop-blur-md border border-white/20 text-xs sm:text-sm font-mono shadow-xl">
          {toastMsg}
        </div>
      )}

      {/* Bottom Controls Hint + Touch Pad */}
      <div className="fixed bottom-5 left-5 right-5 z-30 flex items-end justify-between pointer-events-none">
        <div className="grid grid-cols-3 gap-1 w-28 pointer-events-auto sm:opacity-75 hover:opacity-100 transition-opacity">
          <button
            onPointerDown={() => setKey('q', true)}
            onPointerUp={() => setKey('q', false)}
            onPointerLeave={() => setKey('q', false)}
            className="h-9 rounded-lg bg-black/55 border border-white/20 text-[10px] font-bold active:bg-terracotta"
          >
            Q↺
          </button>
          <button
            onPointerDown={() => setKey('w', true)}
            onPointerUp={() => setKey('w', false)}
            onPointerLeave={() => setKey('w', false)}
            className="h-9 rounded-lg bg-black/55 border border-white/20 text-xs font-bold active:bg-terracotta"
          >
            ↑
          </button>
          <button
            onPointerDown={() => setKey('e', true)}
            onPointerUp={() => setKey('e', false)}
            onPointerLeave={() => setKey('e', false)}
            className="h-9 rounded-lg bg-black/55 border border-white/20 text-[10px] font-bold active:bg-terracotta"
          >
            E↻
          </button>
          <button
            onPointerDown={() => setKey('a', true)}
            onPointerUp={() => setKey('a', false)}
            onPointerLeave={() => setKey('a', false)}
            className="h-9 rounded-lg bg-black/55 border border-white/20 text-xs font-bold active:bg-terracotta"
          >
            ←
          </button>
          <button
            onPointerDown={() => setKey('s', true)}
            onPointerUp={() => setKey('s', false)}
            onPointerLeave={() => setKey('s', false)}
            className="h-9 rounded-lg bg-black/55 border border-white/20 text-xs font-bold active:bg-terracotta"
          >
            ↓
          </button>
          <button
            onPointerDown={() => setKey('d', true)}
            onPointerUp={() => setKey('d', false)}
            onPointerLeave={() => setKey('d', false)}
            className="h-9 rounded-lg bg-black/55 border border-white/20 text-xs font-bold active:bg-terracotta"
          >
            →
          </button>
        </div>

        <div className="hidden md:flex items-center gap-2 px-4 py-2 rounded-full bg-black/50 backdrop-blur-md border border-white/15 text-[11px] font-mono text-white/80">
          <Sparkles className="w-3.5 h-3.5 text-amber-300" />
          <span>WASD 移动 · Q/E 或鼠标拖拽旋转视角 · Space 跳跃 · F 交互(进屋/坐车/坐船/缆车) · C 换装</span>
        </div>

        <div className="flex gap-2 pointer-events-auto">
          <button
            type="button"
            onClick={() => interactTriggerRef.current()}
            className="px-4 py-2.5 rounded-full bg-amber-400/90 text-zinc-950 font-bold text-xs shadow-lg"
          >
            交互 (F)
          </button>
          <button
            type="button"
            onClick={() => {
              keysRef.current[' '] = true;
              setTimeout(() => (keysRef.current[' '] = false), 120);
            }}
            className="px-4 py-2.5 rounded-full bg-black/60 border border-white/20 text-white font-bold text-xs shadow-lg"
          >
            跳跃
          </button>
        </div>
      </div>
    </div>
  );
};
