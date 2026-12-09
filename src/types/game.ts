export type DishId = 'espresso_tonic' | 'truffle_ramen' | 'matcha_tiramisu' | 'citrus_bento' | 'berry_soda';

export interface DishDefinition {
  id: DishId;
  name: string;
  category: 'Beverage' | 'Main' | 'Dessert';
  basePoints: number;
  stabilityWeight: number; // Higher means easier to tip if driving recklessly
  colorHex: string;
  accentHex: string;
}

export const DISH_CATALOG: Record<DishId, DishDefinition> = {
  espresso_tonic: {
    id: 'espresso_tonic',
    name: 'Yuzu Espresso Tonic',
    category: 'Beverage',
    basePoints: 120,
    stabilityWeight: 1.35,
    colorHex: '#f59e0b',
    accentHex: '#fef3c7',
  },
  truffle_ramen: {
    id: 'truffle_ramen',
    name: 'Black Truffle Ramen',
    category: 'Main',
    basePoints: 180,
    stabilityWeight: 1.15,
    colorHex: '#ef4444',
    accentHex: '#fde68a',
  },
  matcha_tiramisu: {
    id: 'matcha_tiramisu',
    name: 'Kyoto Matcha Terrine',
    category: 'Dessert',
    basePoints: 150,
    stabilityWeight: 0.9,
    colorHex: '#10b981',
    accentHex: '#d1fae5',
  },
  citrus_bento: {
    id: 'citrus_bento',
    name: 'Crispy Katsu Bento',
    category: 'Main',
    basePoints: 160,
    stabilityWeight: 0.85,
    colorHex: '#f97316',
    accentHex: '#ffedd5',
  },
  berry_soda: {
    id: 'berry_soda',
    name: 'Hibiscus Craft Fizz',
    category: 'Beverage',
    basePoints: 110,
    stabilityWeight: 1.4,
    colorHex: '#ec4899',
    accentHex: '#fce7f3',
  },
};

export interface TrayItem {
  slotIndex: 0 | 1; // 0 = Left L-Tray, 1 = Right L-Tray
  dish: DishDefinition;
  tiltX: number;
  tiltZ: number;
  spillProgress: number; // 0 to 100
}

export interface TableOrder {
  tableId: number;
  tableName: string;
  position: { x: number; z: number };
  seatCount: number;
  activeDish: DishDefinition | null;
  patience: number; // 0 to 100
  maxPatience: number;
  servedCount: number;
  lastServedTime: number;
}

export interface FloorSpill {
  id: string;
  x: number;
  z: number;
  radius: number;
  cleanedProgress: number; // 0 to 100
}

export type CameraViewMode = 'chase' | 'overhead' | 'inspect';

export interface RobotTelemetry {
  speedKmh: number;
  headingDeg: number;
  chassisPitchDeg: number;
  chassisRollDeg: number;
  trayStabilityPct: number;
  mopActive: boolean;
  servoArmState: 'idle' | 'pickup' | 'serving' | 'wave';
  nearestZone: {
    type: 'kitchen' | 'table' | 'spill' | 'none';
    id?: number | string;
    label: string;
    distance: number;
    canInteract: boolean;
  };
}
