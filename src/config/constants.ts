export type GameState = 'MENU' | 'PLAYING' | 'PAUSED' | 'GAME_OVER';
export const PALETTE = { bgDeep: 0x0f0c1d, panel: 0x1c1633, accent: 0xa78bfa, accentLight: 0xddd6fe, moon: 0xfde68a, danger: 0xf43f5e, textPrimary: '#f5f3ff', textSecondary: '#c4b5fd', textMuted: '#7c6aa6', accentCss: '#a78bfa' } as const;
export const GAME_CONSTANTS = { GAME_ID: 'GAME-008', TITLE: 'SLEEPING GIANT', STORAGE_KEY: 'sleeping_giant_v1', FONT_FAMILY: "-apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Arial, sans-serif", MONO_FAMILY: "'SF Mono', 'Fira Code', Consolas, monospace" } as const;
export const SCENES = { BOOT: 'BootScene', PRELOAD: 'PreloadScene', MENU: 'MenuScene', GAME: 'GameScene', PAUSE: 'PauseScene', GAME_OVER: 'GameOverScene' } as const;
