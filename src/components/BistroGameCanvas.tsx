import React, { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import {
  CameraViewMode,
  DISH_CATALOG,
  DishDefinition,
  FloorSpill,
  RobotTelemetry,
  TableOrder,
  TrayItem,
} from '../types/game';
import { buildCustomRobotMesh, buildDishMesh, RobotMeshRefs } from './RobotAvatarBuilder';

interface BistroGameCanvasProps {
  cameraMode: CameraViewMode;
  isPaused: boolean;
  mopEnabled: boolean;
  onToggleMop: () => void;
  onUpdateTelemetry: (t: RobotTelemetry) => void;
  onUpdateTables: (tables: TableOrder[]) => void;
  onUpdateTray: (tray: (TrayItem | null)[]) => void;
  onUpdateCounterPass: (dishes: DishDefinition[]) => void;
  onUpdateSpills: (spills: FloorSpill[]) => void;
  onScoreEvent: (deltaScore: number, deltaTips: number, message: string, isPenalty?: boolean) => void;
  actionTriggerRef: React.MutableRefObject<(() => void) | null>;
  waveTriggerRef: React.MutableRefObject<(() => void) | null>;
}

const INITIAL_TABLES: TableOrder[] = [
  {
    tableId: 1,
    tableName: 'Table 01 · Window Booth',
    position: { x: -5.5, z: -3.2 },
    seatCount: 2,
    activeDish: DISH_CATALOG.espresso_tonic,
    patience: 100,
    maxPatience: 100,
    servedCount: 0,
    lastServedTime: 0,
  },
  {
    tableId: 2,
    tableName: 'Table 02 · Center Lounge',
    position: { x: 0, z: -2.8 },
    seatCount: 4,
    activeDish: DISH_CATALOG.truffle_ramen,
    patience: 100,
    maxPatience: 100,
    servedCount: 0,
    lastServedTime: 0,
  },
  {
    tableId: 3,
    tableName: 'Table 03 ·VIP Corner',
    position: { x: 5.5, z: -3.2 },
    seatCount: 2,
    activeDish: DISH_CATALOG.matcha_tiramisu,
    patience: 100,
    maxPatience: 100,
    servedCount: 0,
    lastServedTime: 0,
  },
  {
    tableId: 4,
    tableName: 'Table 04 · Patio Side',
    position: { x: -5.5, z: 3.4 },
    seatCount: 4,
    activeDish: DISH_CATALOG.citrus_bento,
    patience: 100,
    maxPatience: 100,
    servedCount: 0,
    lastServedTime: 0,
  },
  {
    tableId: 5,
    tableName: 'Table 05 · Chef View',
    position: { x: 0, z: 3.8 },
    seatCount: 2,
    activeDish: null,
    patience: 100,
    maxPatience: 100,
    servedCount: 0,
    lastServedTime: 0,
  },
  {
    tableId: 6,
    tableName: 'Table 06 · Gallery Nook',
    position: { x: 5.5, z: 3.4 },
    seatCount: 4,
    activeDish: DISH_CATALOG.berry_soda,
    patience: 100,
    maxPatience: 100,
    servedCount: 0,
    lastServedTime: 0,
  },
];

const DISH_LIST = Object.values(DISH_CATALOG);

export const BistroGameCanvas: React.FC<BistroGameCanvasProps> = ({
  cameraMode,
  isPaused,
  mopEnabled,
  onUpdateTelemetry,
  onUpdateTables,
  onUpdateTray,
  onUpdateCounterPass,
  onUpdateSpills,
  onScoreEvent,
  actionTriggerRef,
  waveTriggerRef,
}) => {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const [webglLost, setWebglLost] = useState(false);

  // Refs for mutable simulation state inside requestAnimationFrame
  const cameraModeRef = useRef<CameraViewMode>(cameraMode);
  cameraModeRef.current = cameraMode;

  const isPausedRef = useRef<boolean>(isPaused);
  isPausedRef.current = isPaused;

  const mopEnabledRef = useRef<boolean>(mopEnabled);
  mopEnabledRef.current = mopEnabled;

  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    // ==========================================
    // 1. SCENE, CAMERA & RENDERER SETUP
    // ==========================================
    const scene = new THREE.Scene();
    scene.background = new THREE.Color(0x0b0f17);
    scene.fog = new THREE.FogExp2(0x0b0f17, 0.028);

    const camera = new THREE.PerspectiveCamera(
      50,
      container.clientWidth / container.clientHeight,
      0.1,
      100
    );
    camera.position.set(0, 6.5, 9.5);

    const renderer = new THREE.WebGLRenderer({
      antialias: true,
      powerPreference: 'high-performance',
    });
    renderer.setSize(container.clientWidth, container.clientHeight);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.15;

    container.innerHTML = '';
    container.appendChild(renderer.domElement);

    const handleContextLost = (e: Event) => {
      e.preventDefault();
      setWebglLost(true);
    };
    const handleContextRestored = () => {
      setWebglLost(false);
    };
    renderer.domElement.addEventListener('webglcontextlost', handleContextLost);
    renderer.domElement.addEventListener('webglcontextrestored', handleContextRestored);

    // ==========================================
    // 2. STUDIO & BISTRO THREE-POINT LIGHTING
    // ==========================================
    const ambientLight = new THREE.AmbientLight(0xdbeafe, 0.65);
    scene.add(ambientLight);

    const keyLight = new THREE.DirectionalLight(0xfffbeb, 1.85);
    keyLight.position.set(8, 16, 10);
    keyLight.castShadow = true;
    keyLight.shadow.mapSize.width = 2048;
    keyLight.shadow.mapSize.height = 2048;
    keyLight.shadow.camera.near = 2;
    keyLight.shadow.camera.far = 35;
    const d = 13;
    keyLight.shadow.camera.left = -d;
    keyLight.shadow.camera.right = d;
    keyLight.shadow.camera.top = d;
    keyLight.shadow.camera.bottom = -d;
    keyLight.shadow.bias = -0.0005;
    scene.add(keyLight);

    const rimLight = new THREE.DirectionalLight(0x38bdf8, 0.85);
    rimLight.position.set(-10, 8, -10);
    scene.add(rimLight);

    // Warm kitchen pass pendant light
    const kitchenLight = new THREE.PointLight(0xf59e0b, 2.2, 12);
    kitchenLight.position.set(0, 3.8, -7.2);
    scene.add(kitchenLight);

    // ==========================================
    // 3. ARCHITECTURAL BISTRO ENVIRONMENT
    // ==========================================
    const floorGroup = new THREE.Group();
    scene.add(floorGroup);

    // Main dark slate floor
    const floorGeo = new THREE.PlaneGeometry(24, 22);
    const floorMat = new THREE.MeshStandardMaterial({
      color: 0x131c2e,
      roughness: 0.45,
      metalness: 0.15,
    });
    const floorMesh = new THREE.Mesh(floorGeo, floorMat);
    floorMesh.rotation.x = -Math.PI / 2;
    floorMesh.receiveShadow = true;
    floorGroup.add(floorMesh);

    // Subtle architectural grid lines
    const gridHelper = new THREE.GridHelper(22, 22, 0x334155, 0x1e293b);
    gridHelper.position.y = 0.005;
    floorGroup.add(gridHelper);

    // Perimeter low walls
    const wallMat = new THREE.MeshStandardMaterial({
      color: 0x1e293b,
      roughness: 0.7,
      metalness: 0.2,
    });
    const backWall = new THREE.Mesh(new THREE.BoxGeometry(22, 3.2, 0.4), wallMat);
    backWall.position.set(0, 1.6, -9.8);
    backWall.receiveShadow = true;
    scene.add(backWall);

    // ==========================================
    // 4. KITCHEN PASS COUNTER (NORTH ZONE z = -7.6)
    // ==========================================
    const kitchenGroup = new THREE.Group();
    kitchenGroup.position.set(0, 0, -7.6);
    scene.add(kitchenGroup);

    const counterBody = new THREE.Mesh(
      new THREE.BoxGeometry(8.4, 1.05, 1.5),
      new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.5, metalness: 0.3 })
    );
    counterBody.position.y = 0.525;
    counterBody.castShadow = true;
    counterBody.receiveShadow = true;
    kitchenGroup.add(counterBody);

    const counterTop = new THREE.Mesh(
      new THREE.BoxGeometry(8.6, 0.08, 1.65),
      new THREE.MeshStandardMaterial({ color: 0xe2e8f0, roughness: 0.25, metalness: 0.2 })
    );
    counterTop.position.y = 1.08;
    counterTop.receiveShadow = true;
    kitchenGroup.add(counterTop);

    // Glowing pickup zone floor ring in front of Kitchen Pass
    const pickupZoneGeo = new THREE.RingGeometry(1.1, 1.25, 36);
    pickupZoneGeo.rotateX(-Math.PI / 2);
    const pickupZoneMat = new THREE.MeshBasicMaterial({
      color: 0xf59e0b,
      side: THREE.DoubleSide,
      transparent: true,
      opacity: 0.65,
    });
    const pickupZoneRing = new THREE.Mesh(pickupZoneGeo, pickupZoneMat);
    pickupZoneRing.position.set(0, 0.015, -5.6);
    scene.add(pickupZoneRing);

    // Kitchen Pass Dish Visual Slots
    const kitchenPassSlotGroup = new THREE.Group();
    kitchenPassSlotGroup.position.set(0, 1.12, -7.2);
    scene.add(kitchenPassSlotGroup);

    // ==========================================
    // 5. DINING TABLES & SEATED PATRONS
    // ==========================================
    const tablesState: TableOrder[] = JSON.parse(JSON.stringify(INITIAL_TABLES));
    const tableMeshesMap = new Map<
      number,
      {
        group: THREE.Group;
        ringMat: THREE.MeshBasicMaterial;
        orderBeacon: THREE.Mesh;
        servedDishSlot: THREE.Group;
      }
    >();

    const tableWoodMat = new THREE.MeshStandardMaterial({
      color: 0xb45309,
      roughness: 0.55,
      metalness: 0.1,
    });
    const chairMat = new THREE.MeshStandardMaterial({
      color: 0x334155,
      roughness: 0.6,
    });
    const patronBodyMat = new THREE.MeshStandardMaterial({
      color: 0x475569,
      roughness: 0.5,
    });
    const patronHeadMat = new THREE.MeshStandardMaterial({
      color: 0xfde68a,
      roughness: 0.4,
    });

    tablesState.forEach((table) => {
      const tGroup = new THREE.Group();
      tGroup.position.set(table.position.x, 0, table.position.z);
      scene.add(tGroup);

      // Pedestal base
      const pedBase = new THREE.Mesh(
        new THREE.CylinderGeometry(0.45, 0.5, 0.06, 24),
        new THREE.MeshStandardMaterial({ color: 0x0f172a, metalness: 0.6, roughness: 0.3 })
      );
      pedBase.position.y = 0.03;
      tGroup.add(pedBase);

      const pedCol = new THREE.Mesh(
        new THREE.CylinderGeometry(0.1, 0.1, 0.9, 16),
        new THREE.MeshStandardMaterial({ color: 0x1e293b, metalness: 0.7, roughness: 0.3 })
      );
      pedCol.position.y = 0.48;
      pedCol.castShadow = true;
      tGroup.add(pedCol);

      // Round wooden tabletop
      const topGeo = new THREE.CylinderGeometry(1.05, 1.0, 0.08, 32);
      const topMesh = new THREE.Mesh(topGeo, tableWoodMat);
      topMesh.position.y = 0.94;
      topMesh.castShadow = true;
      topMesh.receiveShadow = true;
      tGroup.add(topMesh);

      // Table interaction floor ring
      const tRingGeo = new THREE.RingGeometry(1.35, 1.48, 36);
      tRingGeo.rotateX(-Math.PI / 2);
      const tRingMat = new THREE.MeshBasicMaterial({
        color: 0x38bdf8,
        side: THREE.DoubleSide,
        transparent: true,
        opacity: 0.35,
      });
      const tRing = new THREE.Mesh(tRingGeo, tRingMat);
      tRing.position.y = 0.012;
      tGroup.add(tRing);

      // Floating order beacon crystal above table when waiting for food
      const beaconGeo = new THREE.OctahedronGeometry(0.18, 0);
      const beaconMat = new THREE.MeshStandardMaterial({
        color: 0xf59e0b,
        emissive: 0xf59e0b,
        emissiveIntensity: 0.8,
        roughness: 0.2,
      });
      const orderBeacon = new THREE.Mesh(beaconGeo, beaconMat);
      orderBeacon.position.y = 1.85;
      tGroup.add(orderBeacon);

      const servedDishSlot = new THREE.Group();
      servedDishSlot.position.y = 0.98;
      tGroup.add(servedDishSlot);

      // Chairs & stylized guests around table
      const chairAngles = table.seatCount === 4 ? [0, Math.PI / 2, Math.PI, (3 * Math.PI) / 2] : [0, Math.PI];
      chairAngles.forEach((ang, idx) => {
        const cGroup = new THREE.Group();
        cGroup.position.set(Math.cos(ang) * 1.38, 0, Math.sin(ang) * 1.38);
        cGroup.rotation.y = -ang + Math.PI / 2;
        tGroup.add(cGroup);

        const seat = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.06, 0.46), chairMat);
        seat.position.y = 0.52;
        seat.castShadow = true;
        cGroup.add(seat);

        const backrest = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.52, 0.06), chairMat);
        backrest.position.set(0, 0.8, -0.2);
        backrest.castShadow = true;
        cGroup.add(backrest);

        // Stylized seated guest on first 2 chairs
        if (idx < 2) {
          const torso = new THREE.Mesh(new THREE.CapsuleGeometry(0.16, 0.28, 8, 16), patronBodyMat);
          torso.position.set(0, 0.82, 0.02);
          torso.castShadow = true;
          cGroup.add(torso);

          const head = new THREE.Mesh(new THREE.SphereGeometry(0.135, 16, 16), patronHeadMat);
          head.position.set(0, 1.22, 0.02);
          head.castShadow = true;
          cGroup.add(head);
        }
      });

      tableMeshesMap.set(table.tableId, {
        group: tGroup,
        ringMat: tRingMat,
        orderBeacon,
        servedDishSlot,
      });
    });

    // ==========================================
    // 6. FLOOR SPILLS (FOR FRONT MOP MODULE)
    // ==========================================
    const spillsState: FloorSpill[] = [
      { id: 'spill-1', x: -2.6, z: -0.2, radius: 0.75, cleanedProgress: 0 },
      { id: 'spill-2', x: 2.8, z: 0.6, radius: 0.7, cleanedProgress: 0 },
    ];
    const spillMeshesMap = new Map<string, THREE.Mesh>();

    function syncSpillMeshes() {
      spillsState.forEach((sp) => {
        let mesh = spillMeshesMap.get(sp.id);
        if (!mesh) {
          const geo = new THREE.CircleGeometry(sp.radius, 24);
          geo.rotateX(-Math.PI / 2);
          const mat = new THREE.MeshStandardMaterial({
            color: 0x0284c7,
            roughness: 0.15,
            metalness: 0.1,
            transparent: true,
            opacity: 0.75,
          });
          mesh = new THREE.Mesh(geo, mat);
          mesh.position.set(sp.x, 0.01, sp.z);
          scene.add(mesh);
          spillMeshesMap.set(sp.id, mesh);
        }
        const scale = Math.max(0.05, 1 - sp.cleanedProgress / 100);
        mesh.scale.set(scale, scale, scale);
      });
    }
    syncSpillMeshes();

    // ==========================================
    // 7. PLAYER ROBOT AVATAR & PHYSICS STATE
    // ==========================================
    const robotRefs: RobotMeshRefs = buildCustomRobotMesh();
    robotRefs.root.position.set(0, 0, -4.2);
    scene.add(robotRefs.root);

    // Physics variables
    const robotPhysics = {
      x: 0,
      z: -4.2,
      vx: 0,
      vz: 0,
      heading: 0, // radians (0 = +Z South, Math.PI = -Z North toward Kitchen)
      angularVel: 0,
      forwardSpeed: 0,
      pitch: 0,
      roll: 0,
      wheelRotationL: 0,
      wheelRotationR: 0,
      servoArmAnimTime: 0,
      servoArmState: 'idle' as 'idle' | 'pickup' | 'serving' | 'wave',
    };

    // Robot Dual L-Tray State (Slot 0 = Left L-Tray, Slot 1 = Right L-Tray)
    const robotTrays: (TrayItem | null)[] = [null, null];

    // Kitchen Counter Ready Queue (4 dishes ready to pick up)
    const kitchenQueue: DishDefinition[] = [
      DISH_CATALOG.espresso_tonic,
      DISH_CATALOG.truffle_ramen,
      DISH_CATALOG.matcha_tiramisu,
      DISH_CATALOG.citrus_bento,
    ];

    function refreshKitchenPassVisuals() {
      while (kitchenPassSlotGroup.children.length > 0) {
        kitchenPassSlotGroup.remove(kitchenPassSlotGroup.children[0]);
      }
      kitchenQueue.forEach((dish, i) => {
        const mesh = buildDishMesh({
          slotIndex: 0,
          dish,
          tiltX: 0,
          tiltZ: 0,
          spillProgress: 0,
        });
        mesh.position.set((i - 1.5) * 1.1, 0, 0);
        kitchenPassSlotGroup.add(mesh);
      });
      onUpdateCounterPass([...kitchenQueue]);
    }

    function refreshRobotTrayVisuals() {
      while (robotRefs.leftTraySlot.children.length > 0) {
        robotRefs.leftTraySlot.remove(robotRefs.leftTraySlot.children[0]);
      }
      while (robotRefs.rightTraySlot.children.length > 0) {
        robotRefs.rightTraySlot.remove(robotRefs.rightTraySlot.children[0]);
      }
      if (robotTrays[0]) {
        const m0 = buildDishMesh(robotTrays[0]);
        robotRefs.leftTraySlot.add(m0);
      }
      if (robotTrays[1]) {
        const m1 = buildDishMesh(robotTrays[1]);
        robotRefs.rightTraySlot.add(m1);
      }
      onUpdateTray([...robotTrays]);
    }

    refreshKitchenPassVisuals();
    refreshRobotTrayVisuals();
    onUpdateTables([...tablesState]);
    onUpdateSpills([...spillsState]);

    // ==========================================
    // 8. KEYBOARD CONTROLS & INTERACTION TRIGGERS
    // ==========================================
    const keysPressed: Record<string, boolean> = {};

    const triggerContextualAction = () => {
      if (isPausedRef.current) return;

      // 1. Check proximity to Kitchen Pass (z < -4.2 and |x| < 4.2)
      const distKitchen = Math.hypot(robotPhysics.x - 0, robotPhysics.z - -5.6);
      if (distKitchen < 2.3) {
        const emptySlotIndex = robotTrays[0] === null ? 0 : robotTrays[1] === null ? 1 : -1;
        if (emptySlotIndex === -1) {
          onScoreEvent(0, 0, 'Both L-shaped serving trays are full! Deliver to tables first.', true);
          return;
        }
        // Pick the dish that matches an active table order first, or first available
        const neededIds = new Set(
          tablesState.filter((t) => t.activeDish !== null).map((t) => t.activeDish!.id)
        );
        let pickIdx = kitchenQueue.findIndex((d) => neededIds.has(d.id));
        if (pickIdx === -1) pickIdx = 0;

        const pickedDish = kitchenQueue[pickIdx];
        if (pickedDish) {
          robotTrays[emptySlotIndex] = {
            slotIndex: emptySlotIndex as 0 | 1,
            dish: pickedDish,
            tiltX: 0,
            tiltZ: 0,
            spillProgress: 0,
          };
          // Replenish kitchen queue with a dish needed by a table or random
          const replacement =
            DISH_LIST[Math.floor(Math.random() * DISH_LIST.length)];
          kitchenQueue[pickIdx] = replacement;

          robotPhysics.servoArmState = 'pickup';
          robotPhysics.servoArmAnimTime = 0;
          refreshKitchenPassVisuals();
          refreshRobotTrayVisuals();
          onScoreEvent(
            15,
            0,
            `Orange Servo Arm loaded ${pickedDish.name} onto ${emptySlotIndex === 0 ? 'Left' : 'Right'} Tray.`
          );
        }
        return;
      }

      // 2. Check proximity to any Dining Table
      let closestTable: TableOrder | null = null;
      let minDist = Infinity;
      for (const t of tablesState) {
        const d = Math.hypot(robotPhysics.x - t.position.x, robotPhysics.z - t.position.z);
        if (d < minDist) {
          minDist = d;
          closestTable = t;
        }
      }

      if (closestTable && minDist < 2.65) {
        if (!closestTable.activeDish) {
          onScoreEvent(0, 0, `${closestTable.tableName} is currently enjoying their meal.`, false);
          return;
        }

        // Check if robot carries the requested dish
        const matchingSlot = robotTrays.findIndex(
          (item) => item && item.dish.id === closestTable!.activeDish!.id
        );

        // Or allow serving any carried dish for partial credit if exact match isn't held
        const fallbackSlot = robotTrays.findIndex((item) => item !== null);
        const slotToUse = matchingSlot !== -1 ? matchingSlot : fallbackSlot;

        if (slotToUse === -1) {
          onScoreEvent(
            0,
            0,
            `Trays empty! Pick up ${closestTable.activeDish.name} at the Kitchen Pass.`,
            true
          );
          return;
        }

        const servedItem = robotTrays[slotToUse]!;
        const isExactMatch = servedItem.dish.id === closestTable.activeDish.id;
        const stabilityMultiplier = Math.max(0.4, (100 - servedItem.spillProgress) / 100);
        const patienceBonus = Math.round((closestTable.patience / 100) * 60);
        const earnedPoints = Math.round(
          (isExactMatch ? servedItem.dish.basePoints : 80) * stabilityMultiplier + patienceBonus
        );
        const earnedTip = isExactMatch ? Math.round(12 * stabilityMultiplier + patienceBonus / 10) : 4;

        // Place dish mesh on the table
        const tableVisual = tableMeshesMap.get(closestTable.tableId);
        if (tableVisual) {
          while (tableVisual.servedDishSlot.children.length > 0) {
            tableVisual.servedDishSlot.remove(tableVisual.servedDishSlot.children[0]);
          }
          const tableDishMesh = buildDishMesh(servedItem);
          tableVisual.servedDishSlot.add(tableDishMesh);
        }

        robotTrays[slotToUse] = null;
        closestTable.activeDish = null;
        closestTable.servedCount += 1;
        closestTable.lastServedTime = performance.now();
        closestTable.patience = 100;

        robotPhysics.servoArmState = 'serving';
        robotPhysics.servoArmAnimTime = 0;

        refreshRobotTrayVisuals();
        onUpdateTables([...tablesState]);
        onScoreEvent(
          earnedPoints,
          earnedTip,
          isExactMatch
            ? `Served ${servedItem.dish.name} to ${closestTable.tableName}! (+$${earnedTip} tip)`
            : `Served ${servedItem.dish.name} (Substitute Order) to ${closestTable.tableName}.`
        );
      }
    };

    const triggerServoWave = () => {
      robotPhysics.servoArmState = 'wave';
      robotPhysics.servoArmAnimTime = 0;
      onScoreEvent(5, 1, 'Robo waved its articulated orange servo arm & played a cheerful chime!');
    };

    actionTriggerRef.current = triggerContextualAction;
    waveTriggerRef.current = triggerServoWave;

    const handleKeyDown = (e: KeyboardEvent) => {
      const key = e.key.toLowerCase();
      keysPressed[key] = true;
      if (key === 'e' || key === ' ') {
        e.preventDefault();
        triggerContextualAction();
      } else if (key === 'q') {
        triggerServoWave();
      }
    };

    const handleKeyUp = (e: KeyboardEvent) => {
      keysPressed[e.key.toLowerCase()] = false;
    };

    window.addEventListener('keydown', handleKeyDown);
    window.addEventListener('keyup', handleKeyUp);

    // ==========================================
    // 9. RESIZE HANDLER
    // ==========================================
    const handleResize = () => {
      if (!container) return;
      camera.aspect = container.clientWidth / container.clientHeight;
      camera.updateProjectionMatrix();
      renderer.setSize(container.clientWidth, container.clientHeight);
    };
    window.addEventListener('resize', handleResize);

    // ==========================================
    // 10. PHYSICS & ANIMATION LOOP
    // ==========================================
    let animationFrameId: number;
    let lastTime = performance.now();
    let hudSyncTimer = 0;

    const animate = (now: number) => {
      animationFrameId = requestAnimationFrame(animate);
      const dt = Math.min((now - lastTime) / 1000, 0.05);
      lastTime = now;

      if (!isPausedRef.current) {
        // --- A. DIFFERENTIAL DRIVE WHEELED PHYSICS ---
        const accelInput =
          (keysPressed['w'] || keysPressed['arrowup'] ? 1 : 0) -
          (keysPressed['s'] || keysPressed['arrowdown'] ? 1 : 0);
        const turnInput =
          (keysPressed['a'] || keysPressed['arrowleft'] ? 1 : 0) -
          (keysPressed['d'] || keysPressed['arrowright'] ? 1 : 0);

        const maxSpeed = mopEnabledRef.current ? 4.4 : 5.8;
        const targetSpeed = accelInput * maxSpeed;
        const prevSpeed = robotPhysics.forwardSpeed;

        // Smooth inertia acceleration and braking
        robotPhysics.forwardSpeed = THREE.MathUtils.lerp(
          robotPhysics.forwardSpeed,
          targetSpeed,
          dt * 6.5
        );
        const targetAngular = turnInput * 2.8;
        robotPhysics.angularVel = THREE.MathUtils.lerp(
          robotPhysics.angularVel,
          targetAngular,
          dt * 8.0
        );

        robotPhysics.heading += robotPhysics.angularVel * dt;

        const moveX = Math.sin(robotPhysics.heading) * robotPhysics.forwardSpeed * dt;
        const moveZ = Math.cos(robotPhysics.heading) * robotPhysics.forwardSpeed * dt;

        let nextX = THREE.MathUtils.clamp(robotPhysics.x + moveX, -9.2, 9.2);
        let nextZ = THREE.MathUtils.clamp(robotPhysics.z + moveZ, -5.8, 8.2);

        // Circle-to-Circle Collision Resolution with Dining Tables
        const robotRadius = 0.85;
        const tableRadius = 1.18;
        for (const t of tablesState) {
          const dx = nextX - t.position.x;
          const dz = nextZ - t.position.z;
          const dist = Math.hypot(dx, dz);
          const minAllowed = robotRadius + tableRadius;
          if (dist < minAllowed && dist > 0.001) {
            const overlap = minAllowed - dist;
            nextX += (dx / dist) * overlap;
            nextZ += (dz / dist) * overlap;
            robotPhysics.forwardSpeed *= 0.65;

            // Bump penalty to tray stability
            robotTrays.forEach((item) => {
              if (item) {
                item.spillProgress = Math.min(100, item.spillProgress + overlap * 45);
              }
            });
          }
        }

        robotPhysics.x = nextX;
        robotPhysics.z = nextZ;

        robotRefs.root.position.set(robotPhysics.x, 0, robotPhysics.z);
        robotRefs.root.rotation.y = robotPhysics.heading;

        // --- B. SUSPENSION PITCH & ROLL + TRAY BALANCE PHYSICS ---
        const forwardAccel = (robotPhysics.forwardSpeed - prevSpeed) / Math.max(dt, 0.008);
        const centrifugal = robotPhysics.forwardSpeed * robotPhysics.angularVel;

        const targetPitch = THREE.MathUtils.clamp(-forwardAccel * 0.018, -0.14, 0.14);
        const targetRoll = THREE.MathUtils.clamp(centrifugal * 0.022, -0.16, 0.16);

        robotPhysics.pitch = THREE.MathUtils.lerp(robotPhysics.pitch, targetPitch, dt * 10);
        robotPhysics.roll = THREE.MathUtils.lerp(robotPhysics.roll, targetRoll, dt * 10);

        robotRefs.chassisGroup.rotation.x = robotPhysics.pitch;
        robotRefs.chassisGroup.rotation.z = robotPhysics.roll;

        // Subtle head bobbing
        robotRefs.headBox.rotation.z = -0.05 - robotPhysics.roll * 0.6;
        robotRefs.headBox.rotation.x = 0.08 + robotPhysics.pitch * 0.5;

        // Update tray dish tilt & spill physics
        let trayChanged = false;
        robotTrays.forEach((item, idx) => {
          if (!item) return;
          const slotGroup = idx === 0 ? robotRefs.leftTraySlot : robotRefs.rightTraySlot;
          item.tiltX = THREE.MathUtils.lerp(
            item.tiltX,
            -robotPhysics.pitch * 1.8 * item.dish.stabilityWeight,
            dt * 8
          );
          item.tiltZ = THREE.MathUtils.lerp(
            item.tiltZ,
            -robotPhysics.roll * 1.8 * item.dish.stabilityWeight,
            dt * 8
          );
          slotGroup.rotation.x = item.tiltX;
          slotGroup.rotation.z = item.tiltZ;

          const tiltMagnitude = Math.hypot(item.tiltX, item.tiltZ);
          if (tiltMagnitude > 0.16) {
            item.spillProgress = Math.min(
              100,
              item.spillProgress + (tiltMagnitude - 0.16) * 55 * dt
            );
            trayChanged = true;
          } else if (item.spillProgress > 0) {
            // Gradually stabilize if driving smoothly
            item.spillProgress = Math.max(0, item.spillProgress - 6 * dt);
            trayChanged = true;
          }

          if (item.spillProgress >= 100) {
            // Dish spilled onto floor!
            const spilledName = item.dish.name;
            robotTrays[idx] = null;
            spillsState.push({
              id: `spill-${Date.now()}-${idx}`,
              x: robotPhysics.x,
              z: robotPhysics.z,
              radius: 0.72,
              cleanedProgress: 0,
            });
            syncSpillMeshes();
            onUpdateSpills([...spillsState]);
            refreshRobotTrayVisuals();
            onScoreEvent(
              -30,
              0,
              `${spilledName} tipped over from sharp cornering! Use your Front Mop to clean the spill.`,
              true
            );
          }
        });

        // --- C. WHEEL ROTATION & FRONT MOP SCRUBBING ---
        const leftWheelVel =
          robotPhysics.forwardSpeed - robotPhysics.angularVel * 0.6;
        const rightWheelVel =
          robotPhysics.forwardSpeed + robotPhysics.angularVel * 0.6;

        robotPhysics.wheelRotationL += leftWheelVel * dt * 4.2;
        robotPhysics.wheelRotationR += rightWheelVel * dt * 4.2;

        robotRefs.wheelsFrontLeft.rotation.x = robotPhysics.wheelRotationL;
        robotRefs.wheelsRearLeft.rotation.x = robotPhysics.wheelRotationL * 1.2;
        robotRefs.wheelsFrontRight.rotation.x = robotPhysics.wheelRotationR;
        robotRefs.wheelsRearRight.rotation.x = robotPhysics.wheelRotationR * 1.2;

        // Front Mop Brush rotation & Floor Spill Cleaning
        if (mopEnabledRef.current) {
          robotRefs.mopSpinner.rotation.y += dt * 14;
          robotRefs.mopAssembly.position.y = 0.135;

          // World position of front mop head
          const mopWorldX = robotPhysics.x + Math.sin(robotPhysics.heading) * 0.88;
          const mopWorldZ = robotPhysics.z + Math.cos(robotPhysics.heading) * 0.88;

          for (let i = spillsState.length - 1; i >= 0; i--) {
            const sp = spillsState[i];
            const distToSpill = Math.hypot(mopWorldX - sp.x, mopWorldZ - sp.z);
            if (distToSpill < sp.radius + 0.55) {
              sp.cleanedProgress += dt * 65;
              syncSpillMeshes();
              if (sp.cleanedProgress >= 100) {
                const mesh = spillMeshesMap.get(sp.id);
                if (mesh) {
                  scene.remove(mesh);
                  spillMeshesMap.delete(sp.id);
                }
                spillsState.splice(i, 1);
                onUpdateSpills([...spillsState]);
                onScoreEvent(
                  45,
                  5,
                  'Front Rotary Mop scrubbed the floor spotless! (+45 Cleanliness Bonus)'
                );
              }
            }
          }
        } else {
          robotRefs.mopAssembly.position.y = 0.175;
        }

        // --- D. ORANGE SERVO ARM ARTICULATION KINEMATICS ---
        robotPhysics.servoArmAnimTime += dt;
        const tArm = robotPhysics.servoArmAnimTime;

        if (robotPhysics.servoArmState === 'pickup' || robotPhysics.servoArmState === 'serving') {
          if (tArm < 1.1) {
            const reachWave = Math.sin((tArm / 1.1) * Math.PI);
            robotRefs.servoArmBase.rotation.y = reachWave * 0.45;
            robotRefs.servoLowerArm.rotation.x = reachWave * 0.55;
            robotRefs.servoUpperArm.rotation.x = -reachWave * 0.4;
          } else {
            robotPhysics.servoArmState = 'idle';
          }
        } else if (robotPhysics.servoArmState === 'wave') {
          if (tArm < 1.4) {
            robotRefs.servoArmBase.rotation.y = Math.sin(tArm * 12) * 0.5;
            robotRefs.servoLowerArm.rotation.x = -0.35 + Math.cos(tArm * 12) * 0.25;
            // Pulse speaker cone
            const sScale = 1 + Math.sin(tArm * 25) * 0.12;
            robotRefs.speakerCone.scale.set(sScale, sScale, sScale);
          } else {
            robotRefs.speakerCone.scale.set(1, 1, 1);
            robotPhysics.servoArmState = 'idle';
          }
        } else {
          // Gentle idle breathing of the orange servo arm
          robotRefs.servoArmBase.rotation.y = Math.sin(now * 0.002) * 0.08;
          robotRefs.servoLowerArm.rotation.x = Math.cos(now * 0.0025) * 0.05;
          robotRefs.servoUpperArm.rotation.x = 0;
        }

        // --- E. TABLE PATIENCE & NEW ORDER SPAWNING ---
        let tablesDirty = false;
        tablesState.forEach((table) => {
          const tMesh = tableMeshesMap.get(table.tableId);
          if (table.activeDish) {
            table.patience = Math.max(0, table.patience - dt * 1.45);
            if (tMesh) {
              tMesh.orderBeacon.visible = true;
              tMesh.orderBeacon.rotation.y += dt * 2.2;
              tMesh.orderBeacon.position.y = 1.85 + Math.sin(now * 0.005 + table.tableId) * 0.1;
              const isHeldByRobot = robotTrays.some(
                (item) => item && item.dish.id === table.activeDish?.id
              );
              tMesh.ringMat.color.setHex(isHeldByRobot ? 0x10b981 : 0xf59e0b);
              tMesh.ringMat.opacity = isHeldByRobot ? 0.8 : 0.45;
            }
            if (table.patience <= 0) {
              // Order timed out; reset with new dish
              const nextDish = DISH_LIST[Math.floor(Math.random() * DISH_LIST.length)];
              table.activeDish = nextDish;
              table.patience = 100;
              tablesDirty = true;
              onScoreEvent(
                -20,
                0,
                `${table.tableName} waited too long and changed their order to ${nextDish.name}.`,
                true
              );
            }
          } else {
            if (tMesh) {
              tMesh.orderBeacon.visible = false;
              tMesh.ringMat.color.setHex(0x38bdf8);
              tMesh.ringMat.opacity = 0.2;
            }
            // Spawn a fresh order 9 seconds after serving
            if (now - table.lastServedTime > 9000) {
              table.activeDish = DISH_LIST[Math.floor(Math.random() * DISH_LIST.length)];
              table.patience = 100;
              tablesDirty = true;
              if (tMesh) {
                while (tMesh.servedDishSlot.children.length > 0) {
                  tMesh.servedDishSlot.remove(tMesh.servedDishSlot.children[0]);
                }
              }
            }
          }
        });

        // Periodic HUD telemetry & table sync (every 120ms for smooth 60fps performance)
        hudSyncTimer += dt;
        if (hudSyncTimer > 0.12 || tablesDirty || trayChanged) {
          hudSyncTimer = 0;
          onUpdateTables([...tablesState]);
          if (trayChanged) {
            onUpdateTray([...robotTrays]);
          }

          // Compute nearest interactive zone
          let nearestZone: RobotTelemetry['nearestZone'] = {
            type: 'none',
            label: 'Patrolling Dining Floor',
            distance: 99,
            canInteract: false,
          };

          const distKitchen = Math.hypot(robotPhysics.x - 0, robotPhysics.z - -5.6);
          if (distKitchen < 2.3) {
            nearestZone = {
              type: 'kitchen',
              label: 'Kitchen Pass · Press [E] or [Space] to Load Dish',
              distance: distKitchen,
              canInteract: true,
            };
          } else {
            for (const t of tablesState) {
              const d = Math.hypot(robotPhysics.x - t.position.x, robotPhysics.z - t.position.z);
              if (d < 2.65 && d < nearestZone.distance) {
                nearestZone = {
                  type: 'table',
                  id: t.tableId,
                  label: t.activeDish
                    ? `${t.tableName} · Press [E] to Serve ${t.activeDish.name}`
                    : `${t.tableName} · Guests Dining`,
                  distance: d,
                  canInteract: Boolean(t.activeDish),
                };
              }
            }
          }

          const maxSpill = Math.max(
            robotTrays[0]?.spillProgress ?? 0,
            robotTrays[1]?.spillProgress ?? 0
          );

          onUpdateTelemetry({
            speedKmh: Math.abs(robotPhysics.forwardSpeed * 2.4),
            headingDeg: ((robotPhysics.heading * 180) / Math.PI) % 360,
            chassisPitchDeg: (robotPhysics.pitch * 180) / Math.PI,
            chassisRollDeg: (robotPhysics.roll * 180) / Math.PI,
            trayStabilityPct: Math.round(100 - maxSpill),
            mopActive: mopEnabledRef.current,
            servoArmState: robotPhysics.servoArmState,
            nearestZone,
          });
        }
      }

      // --- F. CAMERA CHOREOGRAPHY ---
      const mode = cameraModeRef.current;
      if (mode === 'chase') {
        const camDist = 4.8;
        const camHeight = 3.2;
        const idealX = robotPhysics.x - Math.sin(robotPhysics.heading) * camDist;
        const idealZ = robotPhysics.z - Math.cos(robotPhysics.heading) * camDist;
        camera.position.lerp(new THREE.Vector3(idealX, camHeight, idealZ), dt * 6.0);
        const lookAtTarget = new THREE.Vector3(
          robotPhysics.x + Math.sin(robotPhysics.heading) * 1.8,
          1.0,
          robotPhysics.z + Math.cos(robotPhysics.heading) * 1.8
        );
        camera.lookAt(lookAtTarget);
      } else if (mode === 'overhead') {
        camera.position.lerp(new THREE.Vector3(0, 15.5, 4.5), dt * 5.0);
        camera.lookAt(new THREE.Vector3(0, 0, -1.0));
      } else if (mode === 'inspect') {
        // Orbit around the custom robot to admire the 3D replica details
        const orbitAngle = now * 0.0006;
        const inspectX = robotPhysics.x + Math.cos(orbitAngle) * 3.1;
        const inspectZ = robotPhysics.z + Math.sin(orbitAngle) * 3.1;
        camera.position.lerp(new THREE.Vector3(inspectX, 2.05, inspectZ), dt * 6.0);
        camera.lookAt(new THREE.Vector3(robotPhysics.x, 0.95, robotPhysics.z));
      }

      renderer.render(scene, camera);
    };

    animationFrameId = requestAnimationFrame(animate);

    return () => {
      cancelAnimationFrame(animationFrameId);
      window.removeEventListener('keydown', handleKeyDown);
      window.removeEventListener('keyup', handleKeyUp);
      window.removeEventListener('resize', handleResize);
      renderer.domElement.removeEventListener('webglcontextlost', handleContextLost);
      renderer.domElement.removeEventListener('webglcontextrestored', handleContextRestored);
      renderer.dispose();
    };
  }, []);

  if (webglLost) {
    return (
      <div className="w-full h-full flex items-center justify-center bg-[#0B0F17] text-slate-200 p-8">
        <div className="max-w-md text-center space-y-3 border border-white/10 bg-slate-900/80 p-6 rounded-xl">
          <h2 className="text-xl font-bold font-display text-amber-400">
            3D WebGL Context Interrupted
          </h2>
          <p className="text-sm text-slate-300">
            The hardware-accelerated 3D physics viewport was temporarily paused by your browser.
          </p>
        </div>
      </div>
    );
  }

  return <div ref={mountRef} className="w-full h-full relative outline-none" />;
};
