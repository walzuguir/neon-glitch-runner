
export enum GameState {
  START = 'START',
  PHASE_SELECT = 'PHASE_SELECT',
  SKIN_SELECT = 'SKIN_SELECT',
  PLAYING = 'PLAYING',
  GAMEOVER = 'GAMEOVER',
  PHASE_COMPLETE = 'PHASE_COMPLETE'
}

export enum GamePhase {
  PHASE_1 = 1,
  PHASE_2 = 2,
  PHASE_3 = 3,
  PHASE_4 = 4,
  PHASE_5 = 5,
  PHASE_6 = 6,
  PHASE_7 = 7,
  PHASE_8 = 8,
  PHASE_9 = 9,
  PHASE_10 = 10
}

export type SkinStyle = 'CLASSIC' | 'PHANTOM' | 'MAGMA';

export interface GameObject {
  x: number;
  y: number;
  width: number;
  height: number;
}

export interface Obstacle extends GameObject {
  id: number;
  speed: number;
  label: string;
  type: 'GROUND' | 'AIR' | 'MOVING' | 'BUGGY_CODE' | 'LEGACY_SOURCE' | 'DATA_WAVE' | 'TROJAN_PROCESS' | 'ZERO_DAY' | 'ROOTKIT' | 'LOGIC_BOMB' | 'CORRUPTION_WORM' | 'LOGIC_GATE';
  offsetY?: number; 
  velocityX?: number;
  baseY?: number;
}

export interface PowerUp extends GameObject {
  id: number;
  type: 'INVISIBILITY';
}

export interface SectorStat {
  bestScore: number;
  completed: boolean;
}

export interface StatsMap {
  [key: number]: SectorStat;
}

export interface Mission {
  id: string;
  description: string;
  goal: number;
  current: number;
  completed: boolean;
}
