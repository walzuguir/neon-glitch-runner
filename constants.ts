
export const CANVAS_WIDTH = 800;
export const CANVAS_HEIGHT = 400;
export const GROUND_Y = 350;
export const PLAYER_WIDTH = 30;
export const PLAYER_HEIGHT = 50;
export const JUMP_FORCE = -15;
export const GRAVITY = 0.8;
export const INITIAL_SPEED = 5;
export const SPEED_INCREMENT = 0.0007;
export const SPAWN_RATE = 1500; 
export const POWERUP_DURATION = 4000;

export const PHASE_GOALS: Record<number, number> = {
  1: 50,
  2: 43,   // 72 * 0.6
  3: 90,   // 150 * 0.6
  4: 144,  // 240 * 0.6
  5: 216,  // 360 * 0.6
  6: 306,  // 510 * 0.6
  7: 396,  // 660 * 0.6
  8: 504,  // 840 * 0.6
  9: 648,  // 1080 * 0.6
  10: 900  // 1500 * 0.6
};

export const SECTOR_NAMES: Record<number, string> = {
  1: "Portão de Entrada",
  2: "Nuvem de Dados",
  3: "Vila Glitch",
  4: "Corredor Binário",
  5: "Kernel Profundo",
  6: "Labirinto de Cache",
  7: "Ponte Firewall",
  8: "Cascata Zero-Day",
  9: "Núcleo de Backup",
  10: "Cidadela Mãe"
};
