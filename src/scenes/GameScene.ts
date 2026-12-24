import { addAmbientBackdrop, burstFX } from '../ui/GameFX';
import Phaser from 'phaser';
import { audioManager } from '../audio/AudioManager';
import { GAME_CONSTANTS, GameState, PALETTE, SCENES } from '../config/constants';
import { platformAdapter } from '../platform';
import { saveManager } from '../storage/SaveManager';
import { formatScore, getTextResolution } from '../utils/helpers';
export class GameScene extends Phaser.Scene {
  private state: GameState = 'PLAYING';
  private gfx!: Phaser.GameObjects.Graphics;
  private scoreText!: Phaser.GameObjects.Text;
  private hintText!: Phaser.GameObjects.Text;
  private score = 0; private noise = 0; private scrollX = 0;
  private playerX = 0.24; private playerY = 0; private hopping = false; private hopT = 0;
  private lastTapAt = 0; private handSweep = -1; private breathT = 0;
  private stars: Array<{ x: number; y: number; r: number }> = [];
  private buttons: Array<{ x: number; w: number; h: number }> = [];
  constructor() { super(SCENES.GAME); }
  public create(): void {
    this.cameras.main.setBackgroundColor(PALETTE.bgDeep);
    addAmbientBackdrop(this, PALETTE.accent, 14);
    this.input.on('pointerdown', (p: Phaser.Input.Pointer) => { if (this.state === 'PLAYING') burstFX(this, p.x, p.y, PALETTE.accent, 12); });
    this.state = 'PLAYING'; this.score = 0; this.noise = 0; this.scrollX = 0; this.playerY = 0;
    this.hopping = false; this.hopT = 0; this.lastTapAt = 0; this.handSweep = -1; this.breathT = 0;
    this.stars = Array.from({ length: 24 }, (_, i) => ({ x: ((i * 97) % 100) / 100, y: ((i * 53) % 45) / 100, r: 1 + (i % 3) * 0.6 }));
    this.buttons = Array.from({ length: 6 }, (_, i) => ({ x: i * 190 + 180, w: 46, h: 14 }));
    this.gfx = this.add.graphics();
    const res = getTextResolution();
    this.scoreText = this.add.text(20, 18, '0', { fontFamily: GAME_CONSTANTS.FONT_FAMILY, fontSize: '32px', fontStyle: 'bold', color: PALETTE.textPrimary }).setResolution(res).setDepth(5);
    this.hintText = this.add.text(this.scale.width / 2, 62, 'TAP SOFTLY · SPACE', { fontFamily: GAME_CONSTANTS.MONO_FAMILY, fontSize: '12px', color: PALETTE.textSecondary }).setOrigin(0.5).setResolution(res).setDepth(5);
    const pBtn = this.add.text(this.scale.width - 24, 24, '⏸', { fontSize: '24px', color: '#f5f3ff' }).setOrigin(1, 0).setInteractive({ useHandCursor: true }).setDepth(5);
    pBtn.on('pointerdown', (_p: Phaser.Input.Pointer, _x: number, _y: number, e: Phaser.Types.Input.EventData) => { e.stopPropagation(); this.pauseGame(); });
    this.input.on('pointerdown', (p: Phaser.Input.Pointer) => { if (p.x > this.scale.width - 70 && p.y < 70) return; this.softHop(); });
    const onKey = (e: KeyboardEvent) => { if (e.code === 'Space' || e.code === 'ArrowUp' || e.code === 'ArrowRight') { e.preventDefault(); this.softHop(); } else if (e.code === 'Escape' || e.code === 'KeyP') this.pauseGame(); };
    window.addEventListener('keydown', onKey);
    this.events.once('shutdown', () => window.removeEventListener('keydown', onKey));
    platformAdapter.reportGameStart(); this.expose();
  }
  private softHop(): void {
    if (this.state !== 'PLAYING' || this.handSweep >= 0) return;
    audioManager.unlock(); audioManager.playClick();
    const now = this.time.now;
    const gap = this.lastTapAt > 0 ? now - this.lastTapAt : 900;
    this.lastTapAt = now;
    const penalty = gap < 220 ? 34 : gap < 360 ? 22 : gap < 520 ? 11 : 6;
    this.noise = Math.min(100, this.noise + penalty);
    this.hopping = true; this.hopT = 0; this.score += gap >= 360 ? 2 : 1;
    this.hintText.setVisible(false);
    if (this.noise >= 100) {
      this.handSweep = 0;
      this.cameras.main.shake(180, 0.01);
      audioManager.playCrash();
    }
    this.expose();
  }
  public pauseGame(): void { if (this.state !== 'PLAYING') return; this.state = 'PAUSED'; this.scene.pause(); this.scene.launch(SCENES.PAUSE); this.expose(); }
  public resumeFromPause(): void { if (this.state !== 'PAUSED') return; this.state = 'PLAYING'; this.scene.resume(); this.expose(); }
  private triggerGameOver(): void {
    if (this.state === 'GAME_OVER') return;
    this.state = 'GAME_OVER'; audioManager.playCrash();
    const isNewBest = saveManager.recordRun(this.score, this.score, 0); const bestScore = saveManager.getBestScore();
    platformAdapter.reportScore(this.score); this.expose();
    this.scene.launch(SCENES.GAME_OVER, { score: this.score, bestScore, isNewBest });
  }
  public update(_t: number, d: number): void {
    if (this.state !== 'PLAYING') return;
    const dt = Math.min(d / 1000, 0.05);
    const { width, height } = this.scale;
    this.breathT += dt * 1.4;
    if (this.handSweep >= 0) {
      this.handSweep += dt * 2.1;
      if (this.handSweep >= 1.2) { this.triggerGameOver(); return; }
    } else {
      this.noise = Math.max(0, this.noise - dt * 16);
    }
    if (this.hopping) {
      this.hopT += dt * 3.8;
      this.scrollX += dt * (210 + Math.min(110, this.score * 1.2));
      if (this.hopT >= 1) { this.hopping = false; this.hopT = 0; this.playerY = 0; }
      else this.playerY = Math.sin(this.hopT * Math.PI) * 76;
    } else {
      this.scrollX += dt * 18;
    }
    this.buttons.forEach((b) => { b.x -= dt * (this.hopping ? 210 : 18); if (b.x < -80) b.x = width + 140 + Math.random() * 140; });
    const g = this.gfx; g.clear();
    
    this.stars.forEach((s) => { g.fillStyle(0xe9d5ff, 0.45 + 0.3 * Math.sin(this.breathT + s.x * 9)).fillCircle(s.x * width, s.y * height, s.r); });
    // Moon
    g.fillStyle(PALETTE.moon, 0.1).fillCircle(width * 0.84, height * 0.16, 62);
    g.fillStyle(PALETTE.moon, 0.9).fillCircle(width * 0.84, height * 0.16, 26);
    g.fillStyle(PALETTE.bgDeep, 1).fillCircle(width * 0.84 + 10, height * 0.16 - 7, 22);
    // Quilt ground breathing subtly
    const quiltY = height * 0.68 + Math.sin(this.breathT) * 6;
    const patchW = 120;
    const offset = -(this.scrollX % (patchW * 2));
    for (let x = offset - patchW; x < width + patchW; x += patchW) {
      const idx = Math.floor((x - offset) / patchW);
      g.fillStyle(idx % 2 === 0 ? 0x2a1d54 : 0x3b276e, 1).fillRoundedRect(x, quiltY, patchW - 4, height - quiltY + 30, 12);
      g.lineStyle(2, 0x6d53a8, 0.45).strokeRoundedRect(x + 6, quiltY + 6, patchW - 16, height - quiltY + 12, 8);
    }
    // Giant sleeping ridge / blanket bump
    g.fillStyle(0x1f163d, 0.9).fillEllipse(width * 0.68, quiltY + 14, width * 0.55, 86 + Math.sin(this.breathT) * 14);
    // Quilt buttons
    this.buttons.forEach((b) => { g.fillStyle(0x4c1d95, 1).fillEllipse(b.x, quiltY + 26, b.w, b.h); g.fillStyle(0xddd6fe, 0.6).fillCircle(b.x - 6, quiltY + 26, 2.5).fillCircle(b.x + 6, quiltY + 26, 2.5); });
    // Noise meter bar
    const bw = Math.min(260, width - 100);
    const bx = width / 2 - bw / 2;
    const by = 22;
    g.fillStyle(0x1e1636, 0.95).fillRoundedRect(bx, by, bw, 16, 8);
    const col = this.noise > 75 ? PALETTE.danger : this.noise > 45 ? 0xfbbf24 : PALETTE.accent;
    g.fillStyle(col, 1).fillRoundedRect(bx + 2, by + 2, Math.max(0, (bw - 4) * (this.noise / 100)), 12, 6);
    g.lineStyle(1.5, 0x7c6aa6, 0.9).strokeRoundedRect(bx, by, bw, 16, 8);
    // Player (tiny glowing night creature)
    const px = width * this.playerX;
    const py = quiltY - 18 - this.playerY;
    g.fillStyle(0x000000, 0.35).fillEllipse(px, quiltY + 2, 28 * (1 - this.playerY / 160), 8);
    g.fillStyle(PALETTE.accent, 0.25).fillCircle(px, py, 24);
    g.fillStyle(PALETTE.accentLight, 1).fillCircle(px, py, 14);
    g.fillStyle(0x0f0c1d, 1).fillCircle(px + 5, py - 2, 2.4);
    // Giant hand sweep when woken
    if (this.handSweep >= 0) {
      const hx = width + 180 - this.handSweep * (width + 380);
      g.fillStyle(0xf5d0fe, 0.92).fillRoundedRect(hx, quiltY - 120, 220, 90, 44);
      g.fillStyle(0xc084fc, 0.6).fillRoundedRect(hx - 40, quiltY - 102, 70, 24, 12).fillRoundedRect(hx - 50, quiltY - 72, 80, 24, 12);
    }
    this.scoreText.setText(formatScore(this.score));
    this.expose();
  }
  private expose(): void { (window as unknown as Record<string, unknown>).__SLEEPING_GIANT__ = { state: this.state, score: this.score, noise: Math.round(this.noise) }; }
}
