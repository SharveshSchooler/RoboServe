import * as THREE from 'three';
import { TrayItem } from '../types/game';

export interface RobotMeshRefs {
  root: THREE.Group;
  chassisGroup: THREE.Group;
  wheelsFrontLeft: THREE.Object3D;
  wheelsFrontRight: THREE.Object3D;
  wheelsRearLeft: THREE.Object3D;
  wheelsRearRight: THREE.Object3D;
  mopAssembly: THREE.Group;
  mopSpinner: THREE.Object3D;
  servoArmBase: THREE.Group;
  servoLowerArm: THREE.Group;
  servoUpperArm: THREE.Group;
  servoClawLeft: THREE.Object3D;
  servoClawRight: THREE.Object3D;
  headBox: THREE.Group;
  leftTraySlot: THREE.Group;
  rightTraySlot: THREE.Group;
  speakerCone: THREE.Mesh;
  ledStripMaterial: THREE.MeshStandardMaterial;
}

/**
 * Builds a high-poly, physically-based 3D replica of the user's custom robot:
 * - Lower black wheeled chassis with larger white/black front wheels and yellow 5-spoke rear wheels
 * - Front yellow motor + wooden mop brush pad with blue/white cloth bristles
 * - Middle wooden-top base platform with silver/grey side panels
 * - Upper torso with grey cardboard/metallic texture:
 *   - Front side: L-shaped dual grey serving tray arms, circular black speaker with silver ring, ultrasonic eyes, LED strip
 *   - Rear/sloped deck: Black crosshair target stencil, red square sensor module, articulated orange 3D-printed servo arm with blue SG90 servos
 * - Top head box: Tilted grey rectangular head unit with red side switches and green LCD readout
 */
export function buildCustomRobotMesh(): RobotMeshRefs {
  const root = new THREE.Group();

  // Shared PBR Materials
  const greyCardboardMetalMat = new THREE.MeshStandardMaterial({
    color: 0x9ca3af,
    roughness: 0.62,
    metalness: 0.25,
  });

  const darkGreyPanelMat = new THREE.MeshStandardMaterial({
    color: 0x6b7280,
    roughness: 0.7,
    metalness: 0.2,
  });

  const blackChassisMat = new THREE.MeshStandardMaterial({
    color: 0x18181b,
    roughness: 0.55,
    metalness: 0.35,
  });

  const woodPlywoodMat = new THREE.MeshStandardMaterial({
    color: 0xc29b61,
    roughness: 0.78,
    metalness: 0.05,
  });

  const orangePLA = new THREE.MeshStandardMaterial({
    color: 0xff8c00,
    roughness: 0.35,
    metalness: 0.1,
  });

  const servoBlueMat = new THREE.MeshStandardMaterial({
    color: 0x1d4ed8,
    roughness: 0.4,
    metalness: 0.2,
  });

  const yellowMotorMat = new THREE.MeshStandardMaterial({
    color: 0xeab308,
    roughness: 0.4,
    metalness: 0.15,
  });

  const redSensorMat = new THREE.MeshStandardMaterial({
    color: 0xdc2626,
    roughness: 0.35,
    metalness: 0.2,
    emissive: 0x7f1d1d,
    emissiveIntensity: 0.4,
  });

  const silverRimMat = new THREE.MeshStandardMaterial({
    color: 0xe2e8f0,
    roughness: 0.25,
    metalness: 0.8,
  });

  const ledStripMaterial = new THREE.MeshStandardMaterial({
    color: 0x38bdf8,
    emissive: 0x0ea5e9,
    emissiveIntensity: 1.2,
    roughness: 0.2,
  });

  // Main suspended chassis group (tilts with physics acceleration/braking)
  const chassisGroup = new THREE.Group();
  root.add(chassisGroup);

  // ==========================================
  // 1. LOWER BLACK WHEELED CHASSIS
  // ==========================================
  const lowerBaseGeo = new THREE.BoxGeometry(1.15, 0.32, 1.35);
  const lowerBaseMesh = new THREE.Mesh(lowerBaseGeo, blackChassisMat);
  lowerBaseMesh.position.set(0, 0.28, 0);
  lowerBaseMesh.castShadow = true;
  lowerBaseMesh.receiveShadow = true;
  chassisGroup.add(lowerBaseMesh);

  // White/Grey electronics shelf detail at rear of lower base
  const rearShelfGeo = new THREE.BoxGeometry(1.05, 0.04, 0.45);
  const rearShelfMesh = new THREE.Mesh(rearShelfGeo, greyCardboardMetalMat);
  rearShelfMesh.position.set(0, 0.45, -0.45);
  chassisGroup.add(rearShelfMesh);

  // Helper to build front large white-rimmed wheel with black tread
  function createFrontWheel(): THREE.Group {
    const wheelGroup = new THREE.Group();
    const tireGeo = new THREE.CylinderGeometry(0.24, 0.24, 0.16, 28);
    tireGeo.rotateZ(Math.PI / 2);
    const tireMesh = new THREE.Mesh(tireGeo, blackChassisMat);
    tireMesh.castShadow = true;
    wheelGroup.add(tireMesh);

    const rimGeo = new THREE.CylinderGeometry(0.2, 0.2, 0.168, 24);
    rimGeo.rotateZ(Math.PI / 2);
    const whiteMat = new THREE.MeshStandardMaterial({ color: 0xf1f5f9, roughness: 0.4 });
    const rimMesh = new THREE.Mesh(rimGeo, whiteMat);
    wheelGroup.add(rimMesh);

    // Inner hub spokes
    for (let i = 0; i < 6; i++) {
      const spokeGeo = new THREE.BoxGeometry(0.175, 0.03, 0.36);
      const spoke = new THREE.Mesh(spokeGeo, darkGreyPanelMat);
      spoke.rotation.x = (i * Math.PI) / 6;
      wheelGroup.add(spoke);
    }
    return wheelGroup;
  }

  // Helper to build rear yellow 5-spoke RC wheel
  function createRearYellowWheel(): THREE.Group {
    const wheelGroup = new THREE.Group();
    const tireGeo = new THREE.CylinderGeometry(0.19, 0.19, 0.14, 24);
    tireGeo.rotateZ(Math.PI / 2);
    const tireMesh = new THREE.Mesh(tireGeo, blackChassisMat);
    tireMesh.castShadow = true;
    wheelGroup.add(tireMesh);

    const rimGeo = new THREE.CylinderGeometry(0.135, 0.135, 0.146, 20);
    rimGeo.rotateZ(Math.PI / 2);
    const rimMesh = new THREE.Mesh(rimGeo, yellowMotorMat);
    wheelGroup.add(rimMesh);

    for (let i = 0; i < 5; i++) {
      const spokeGeo = new THREE.BoxGeometry(0.152, 0.028, 0.24);
      const spoke = new THREE.Mesh(spokeGeo, blackChassisMat);
      spoke.rotation.x = (i * Math.PI) / 5;
      wheelGroup.add(spoke);
    }
    return wheelGroup;
  }

  const wheelsFrontLeft = createFrontWheel();
  wheelsFrontLeft.position.set(0.64, 0.24, 0.38);
  root.add(wheelsFrontLeft);

  const wheelsFrontRight = createFrontWheel();
  wheelsFrontRight.position.set(-0.64, 0.24, 0.38);
  root.add(wheelsFrontRight);

  const wheelsRearLeft = createRearYellowWheel();
  wheelsRearLeft.position.set(0.63, 0.19, -0.35);
  root.add(wheelsRearLeft);

  const wheelsRearRight = createRearYellowWheel();
  wheelsRearRight.position.set(-0.63, 0.19, -0.35);
  root.add(wheelsRearRight);

  // ==========================================
  // 2. FRONT FLOOR MOP & YELLOW MOTOR MODULE
  // ==========================================
  const mopAssembly = new THREE.Group();
  mopAssembly.position.set(0, 0.16, 0.85);
  chassisGroup.add(mopAssembly);

  // Mounting bracket from chassis to mop
  const bracketGeo = new THREE.BoxGeometry(0.22, 0.08, 0.42);
  const bracketMesh = new THREE.Mesh(bracketGeo, greyCardboardMetalMat);
  bracketMesh.position.set(0, 0.14, -0.15);
  mopAssembly.add(bracketMesh);

  // Yellow DC Gear Motor on top of mop
  const motorGeo = new THREE.CylinderGeometry(0.09, 0.09, 0.26, 16);
  motorGeo.rotateX(Math.PI / 2);
  const motorMesh = new THREE.Mesh(motorGeo, yellowMotorMat);
  motorMesh.position.set(0, 0.14, 0.04);
  mopAssembly.add(motorMesh);

  // Wooden rectangular brush board
  const mopBoardGeo = new THREE.BoxGeometry(0.76, 0.045, 0.28);
  const mopBoardMesh = new THREE.Mesh(mopBoardGeo, woodPlywoodMat);
  mopBoardMesh.position.set(0, 0.02, 0.05);
  mopBoardMesh.castShadow = true;
  mopAssembly.add(mopBoardMesh);

  // Spinning rotary scrubber disc + blue/white cloth bristles
  const mopSpinner = new THREE.Group();
  mopSpinner.position.set(0, -0.04, 0.05);
  mopAssembly.add(mopSpinner);

  const clothBlueMat = new THREE.MeshStandardMaterial({ color: 0x0284c7, roughness: 0.9 });
  const clothWhiteMat = new THREE.MeshStandardMaterial({ color: 0xe2e8f0, roughness: 0.9 });

  for (let i = 0; i < 18; i++) {
    const angle = (i / 18) * Math.PI * 2;
    const bristleGeo = new THREE.BoxGeometry(0.06, 0.09, 0.14);
    const bristle = new THREE.Mesh(bristleGeo, i % 2 === 0 ? clothBlueMat : clothWhiteMat);
    bristle.position.set(Math.cos(angle) * 0.22, 0, Math.sin(angle) * 0.08);
    bristle.rotation.y = angle;
    mopSpinner.add(bristle);
  }

  // ==========================================
  // 3. MIDDLE TIER BOX (GREY SIDES + WOODEN TOP)
  // ==========================================
  const midBoxGeo = new THREE.BoxGeometry(1.06, 0.28, 0.96);
  const midBoxMesh = new THREE.Mesh(midBoxGeo, greyCardboardMetalMat);
  midBoxMesh.position.set(0, 0.58, 0.06);
  midBoxMesh.castShadow = true;
  midBoxMesh.receiveShadow = true;
  chassisGroup.add(midBoxMesh);

  const midWoodTopGeo = new THREE.BoxGeometry(1.04, 0.025, 0.94);
  const midWoodTopMesh = new THREE.Mesh(midWoodTopGeo, woodPlywoodMat);
  midWoodTopMesh.position.set(0, 0.725, 0.06);
  chassisGroup.add(midWoodTopMesh);

  // ==========================================
  // 4. UPPER TORSO (SLOPED DECK + SPEAKER FRONT)
  // ==========================================
  const torsoGroup = new THREE.Group();
  torsoGroup.position.set(0, 0.74, 0.02);
  chassisGroup.add(torsoGroup);

  // Main torso block
  const torsoCoreGeo = new THREE.BoxGeometry(1.02, 0.62, 0.76);
  const torsoCoreMesh = new THREE.Mesh(torsoCoreGeo, greyCardboardMetalMat);
  torsoCoreMesh.position.set(0, 0.31, -0.06);
  torsoCoreMesh.castShadow = true;
  torsoCoreMesh.receiveShadow = true;
  torsoGroup.add(torsoCoreMesh);

  // Sloped front/top wedge panel (where the black crosshair target and orange arm sit)
  const wedgeGeo = new THREE.BoxGeometry(0.98, 0.52, 0.55);
  const wedgeMesh = new THREE.Mesh(wedgeGeo, greyCardboardMetalMat);
  wedgeMesh.position.set(0, 0.30, 0.32);
  wedgeMesh.rotation.x = 0.52; // Sloped panel angle matching photo 1 & 2
  wedgeMesh.castShadow = true;
  torsoGroup.add(wedgeMesh);

  // Black Crosshair Target Ring on the sloped panel (from Photo 1)
  const targetGroup = new THREE.Group();
  targetGroup.position.set(0, 0.42, 0.51);
  targetGroup.rotation.x = 0.52 - Math.PI / 2;
  torsoGroup.add(targetGroup);

  const ringGeo = new THREE.RingGeometry(0.18, 0.25, 32);
  const blackStencilMat = new THREE.MeshBasicMaterial({ color: 0x111827, side: THREE.DoubleSide });
  const ringMesh = new THREE.Mesh(ringGeo, blackStencilMat);
  targetGroup.add(ringMesh);

  const crossBarH = new THREE.Mesh(new THREE.PlaneGeometry(0.62, 0.055), blackStencilMat);
  const crossBarV = new THREE.Mesh(new THREE.PlaneGeometry(0.055, 0.62), blackStencilMat);
  targetGroup.add(crossBarH, crossBarV);

  // Red square sensor module with white circle on top-left of sloped deck (Photo 1)
  const redModuleGeo = new THREE.BoxGeometry(0.18, 0.16, 0.04);
  const redModule = new THREE.Mesh(redModuleGeo, redSensorMat);
  redModule.position.set(0.28, 0.54, 0.42);
  redModule.rotation.x = 0.52 - Math.PI / 2;
  torsoGroup.add(redModule);

  const redModuleDot = new THREE.Mesh(
    new THREE.RingGeometry(0.035, 0.055, 20),
    new THREE.MeshBasicMaterial({ color: 0xffffff, side: THREE.DoubleSide })
  );
  redModuleDot.position.set(0, 0, 0.022);
  redModule.add(redModuleDot);

  // ==========================================
  // 5. ARTICULATED ORANGE SERVO ARM (PHOTO 1 & 2)
  // ==========================================
  const servoArmBase = new THREE.Group();
  servoArmBase.position.set(0.12, 0.46, 0.52);
  torsoGroup.add(servoArmBase);

  // Base SG90 Blue Servo
  const baseServo = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.12, 0.08), servoBlueMat);
  servoArmBase.add(baseServo);

  // Lower Orange Arm Link
  const servoLowerArm = new THREE.Group();
  servoLowerArm.position.set(0, 0.04, 0.04);
  servoArmBase.add(servoLowerArm);

  const link1Geo = new THREE.BoxGeometry(0.09, 0.34, 0.045);
  const link1Mesh = new THREE.Mesh(link1Geo, orangePLA);
  link1Mesh.position.set(0, 0.15, 0);
  link1Mesh.castShadow = true;
  servoLowerArm.add(link1Mesh);

  // Elbow SG90 Blue Servo
  const elbowServo = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.09, 0.07), servoBlueMat);
  elbowServo.position.set(0, 0.31, 0);
  servoLowerArm.add(elbowServo);

  // Upper Orange Arm Link
  const servoUpperArm = new THREE.Group();
  servoUpperArm.position.set(0, 0.32, 0);
  servoLowerArm.add(servoUpperArm);

  const link2Geo = new THREE.BoxGeometry(0.075, 0.32, 0.04);
  const link2Mesh = new THREE.Mesh(link2Geo, orangePLA);
  link2Mesh.position.set(0, -0.15, 0.06);
  link2Mesh.rotation.x = 0.4;
  link2Mesh.castShadow = true;
  servoUpperArm.add(link2Mesh);

  // Gripper Claws at end of orange arm
  const servoClawLeft = new THREE.Mesh(new THREE.BoxGeometry(0.025, 0.12, 0.04), blackChassisMat);
  servoClawLeft.position.set(0.045, -0.32, 0.12);
  servoUpperArm.add(servoClawLeft);

  const servoClawRight = new THREE.Mesh(new THREE.BoxGeometry(0.025, 0.12, 0.04), blackChassisMat);
  servoClawRight.position.set(-0.045, -0.32, 0.12);
  servoUpperArm.add(servoClawRight);

  // ==========================================
  // 6. SPEAKER & DUAL L-SHAPED SERVING ARMS (PHOTO 3)
  // ==========================================
  // Center circular speaker with silver ring on rear/chest face
  const speakerRingGeo = new THREE.TorusGeometry(0.15, 0.025, 16, 32);
  const speakerRing = new THREE.Mesh(speakerRingGeo, silverRimMat);
  speakerRing.position.set(0, 0.28, -0.445);
  torsoGroup.add(speakerRing);

  const speakerConeGeo = new THREE.CylinderGeometry(0.14, 0.08, 0.05, 24);
  speakerConeGeo.rotateX(Math.PI / 2);
  const speakerCone = new THREE.Mesh(speakerConeGeo, blackChassisMat);
  speakerCone.position.set(0, 0.28, -0.43);
  torsoGroup.add(speakerCone);

  // Display slot above speaker
  const chestSlot = new THREE.Mesh(
    new THREE.BoxGeometry(0.28, 0.08, 0.02),
    new THREE.MeshBasicMaterial({ color: 0x090d16 })
  );
  chestSlot.position.set(0, 0.48, -0.445);
  torsoGroup.add(chestSlot);

  // Dual L-Shaped Grey Cardboard/Metal Serving Arms (Left & Right)
  function createLServingArm(isLeft: boolean): { armGroup: THREE.Group; traySlot: THREE.Group } {
    const armGroup = new THREE.Group();
    const xSign = isLeft ? 1 : -1;
    armGroup.position.set(xSign * 0.58, 0.36, -0.12);

    // Vertical shoulder column
    const shoulderGeo = new THREE.BoxGeometry(0.16, 0.56, 0.24);
    const shoulderMesh = new THREE.Mesh(shoulderGeo, greyCardboardMetalMat);
    shoulderMesh.rotation.x = -0.18;
    shoulderMesh.castShadow = true;
    armGroup.add(shoulderMesh);

    // Side vertical LED strip on shoulder (Photo 2 & 3)
    const ledGeo = new THREE.BoxGeometry(0.02, 0.32, 0.05);
    const ledMesh = new THREE.Mesh(ledGeo, ledStripMaterial);
    ledMesh.position.set(xSign * 0.085, 0.04, 0);
    shoulderMesh.add(ledMesh);

    // Horizontal forearm tray extension
    const forearmGeo = new THREE.BoxGeometry(0.18, 0.16, 0.62);
    const forearmMesh = new THREE.Mesh(forearmGeo, greyCardboardMetalMat);
    forearmMesh.position.set(0, -0.24, -0.28);
    forearmMesh.castShadow = true;
    forearmMesh.receiveShadow = true;
    armGroup.add(forearmMesh);

    // Tray bridge platform connecting the L-arm for stable dish placement
    const trayPadGeo = new THREE.CylinderGeometry(0.23, 0.21, 0.03, 24);
    const trayPadMat = new THREE.MeshStandardMaterial({
      color: 0x334155,
      roughness: 0.4,
      metalness: 0.5,
    });
    const trayPad = new THREE.Mesh(trayPadGeo, trayPadMat);
    trayPad.position.set(-xSign * 0.06, -0.145, -0.44);
    trayPad.receiveShadow = true;
    armGroup.add(trayPad);

    const traySlot = new THREE.Group();
    traySlot.position.set(-xSign * 0.06, -0.13, -0.44);
    armGroup.add(traySlot);

    return { armGroup, traySlot };
  }

  const leftArm = createLServingArm(true);
  const rightArm = createLServingArm(false);
  torsoGroup.add(leftArm.armGroup, rightArm.armGroup);

  // ==========================================
  // 7. TOP CUBIC HEAD BOX (TILTED GREY HEAD WITH RED SWITCHES)
  // ==========================================
  const headBox = new THREE.Group();
  headBox.position.set(0, 1.48, -0.02);
  headBox.rotation.z = -0.05; // Slight charming handmade tilt from the photos
  headBox.rotation.x = 0.08;
  chassisGroup.add(headBox);

  // Neck yellow/grey spacer ring
  const neckMesh = new THREE.Mesh(
    new THREE.CylinderGeometry(0.16, 0.18, 0.08, 16),
    yellowMotorMat
  );
  neckMesh.position.set(0, -0.14, 0);
  headBox.add(neckMesh);

  // Head main grey box
  const headCubeGeo = new THREE.BoxGeometry(0.68, 0.44, 0.56);
  const headCubeMesh = new THREE.Mesh(headCubeGeo, greyCardboardMetalMat);
  headCubeMesh.position.set(0, 0.08, 0);
  headCubeMesh.castShadow = true;
  headBox.add(headCubeMesh);

  // Two Red Rocker Switches on the side of the head box (visible in all 3 photos!)
  const switchGeo = new THREE.BoxGeometry(0.04, 0.055, 0.07);
  const topSwitch = new THREE.Mesh(switchGeo, redSensorMat);
  topSwitch.position.set(-0.345, 0.23, 0.18);
  headBox.add(topSwitch);

  const bottomSwitch = new THREE.Mesh(switchGeo, redSensorMat);
  bottomSwitch.position.set(-0.345, -0.06, 0.18);
  headBox.add(bottomSwitch);

  // Green LCD / Sensor strip + white sticker on head face (Photo 3)
  const lcdDisplay = new THREE.Mesh(
    new THREE.BoxGeometry(0.24, 0.07, 0.02),
    new THREE.MeshStandardMaterial({
      color: 0x10b981,
      emissive: 0x059669,
      emissiveIntensity: 0.7,
    })
  );
  lcdDisplay.position.set(0, 0.14, -0.282);
  headBox.add(lcdDisplay);

  const whitePatch = new THREE.Mesh(
    new THREE.PlaneGeometry(0.16, 0.13),
    new THREE.MeshBasicMaterial({ color: 0xf8fafc, side: THREE.DoubleSide })
  );
  whitePatch.position.set(0, -0.05, -0.283);
  headBox.add(whitePatch);

  return {
    root,
    chassisGroup,
    wheelsFrontLeft,
    wheelsFrontRight,
    wheelsRearLeft,
    wheelsRearRight,
    mopAssembly,
    mopSpinner,
    servoArmBase,
    servoLowerArm,
    servoUpperArm,
    servoClawLeft,
    servoClawRight,
    headBox,
    leftTraySlot: leftArm.traySlot,
    rightTraySlot: rightArm.traySlot,
    speakerCone,
    ledStripMaterial,
  };
}

/**
 * Builds a high-poly 3D dish model for the robot's serving trays or tables
 */
export function buildDishMesh(trayItem: TrayItem): THREE.Group {
  const group = new THREE.Group();
  const primaryColor = new THREE.Color(trayItem.dish.colorHex);
  const accentColor = new THREE.Color(trayItem.dish.accentHex);

  // Ceramic plate / coaster base
  const plateGeo = new THREE.CylinderGeometry(0.18, 0.14, 0.03, 24);
  const plateMat = new THREE.MeshStandardMaterial({
    color: 0xf8fafc,
    roughness: 0.2,
    metalness: 0.1,
  });
  const plate = new THREE.Mesh(plateGeo, plateMat);
  plate.position.y = 0.015;
  plate.castShadow = true;
  group.add(plate);

  if (trayItem.dish.category === 'Beverage') {
    // Tall glass with glowing beverage + garnish
    const glassGeo = new THREE.CylinderGeometry(0.085, 0.065, 0.24, 20);
    const glassMat = new THREE.MeshPhysicalMaterial({
      color: primaryColor,
      roughness: 0.15,
      transmission: 0.35,
      transparent: true,
      opacity: 0.9,
    });
    const glass = new THREE.Mesh(glassGeo, glassMat);
    glass.position.y = 0.14;
    glass.castShadow = true;
    group.add(glass);

    // Foam top
    const foam = new THREE.Mesh(
      new THREE.CylinderGeometry(0.082, 0.082, 0.03, 20),
      new THREE.MeshStandardMaterial({ color: accentColor, roughness: 0.6 })
    );
    foam.position.y = 0.255;
    group.add(foam);
  } else if (trayItem.dish.category === 'Main') {
    // Deep artisan ramen/bento bowl
    const bowlGeo = new THREE.CylinderGeometry(0.16, 0.1, 0.12, 24);
    const bowlMat = new THREE.MeshStandardMaterial({
      color: 0x1e293b,
      roughness: 0.35,
    });
    const bowl = new THREE.Mesh(bowlGeo, bowlMat);
    bowl.position.y = 0.08;
    bowl.castShadow = true;
    group.add(bowl);

    const brothGeo = new THREE.CylinderGeometry(0.145, 0.145, 0.02, 24);
    const brothMat = new THREE.MeshStandardMaterial({
      color: primaryColor,
      roughness: 0.25,
    });
    const broth = new THREE.Mesh(brothGeo, brothMat);
    broth.position.y = 0.135;
    group.add(broth);

    // Garnish spheres
    const egg = new THREE.Mesh(
      new THREE.SphereGeometry(0.04, 16, 12),
      new THREE.MeshStandardMaterial({ color: accentColor })
    );
    egg.scale.set(1, 0.6, 1);
    egg.position.set(0.04, 0.15, 0.02);
    group.add(egg);
  } else {
    // Matcha / Dessert layered terrine
    const cakeGeo = new THREE.BoxGeometry(0.18, 0.11, 0.14);
    const cakeMat = new THREE.MeshStandardMaterial({
      color: primaryColor,
      roughness: 0.5,
    });
    const cake = new THREE.Mesh(cakeGeo, cakeMat);
    cake.position.y = 0.08;
    cake.castShadow = true;
    group.add(cake);

    const creamTop = new THREE.Mesh(
      new THREE.BoxGeometry(0.16, 0.025, 0.12),
      new THREE.MeshStandardMaterial({ color: accentColor, roughness: 0.4 })
    );
    creamTop.position.y = 0.145;
    group.add(creamTop);
  }

  return group;
}
