import { addAmbientBackdrop, burstFX, showInstructionsModal } from '../ui/GameFX';
import Phaser from 'phaser';
import { audioManager } from '../audio/AudioManager';
import { GAME_CONSTANTS, PALETTE, SCENES } from '../config/constants';
import { saveManager } from '../storage/SaveManager';
import { createButton } from '../ui/Theme';
import { formatScore, getTextResolution } from '../utils/helpers';
export class MenuScene extends Phaser.Scene {
  constructor() { super(SCENES.MENU); }
  public create(): void {
    this.cameras.main.setBackgroundColor(PALETTE.bgDeep);
    addAmbientBackdrop(this, PALETTE.accent, 22);
    this.input.on('pointerdown', (p: Phaser.Input.Pointer) => burstFX(this, p.x, p.y, PALETTE.accent, 10));
    const { width, height } = this.scale; const res = getTextResolution();
    const g = this.add.graphics();
    
    g.fillStyle(PALETTE.moon, 0.12).fillCircle(width * 0.82, height * 0.18, 72);
    g.fillStyle(PALETTE.moon, 0.92).fillCircle(width * 0.82, height * 0.18, 30);
    g.fillStyle(PALETTE.bgDeep, 1).fillCircle(width * 0.82 + 12, height * 0.18 - 8, 26);
    for (let i = 0; i < 6; i++) {
      const pw = width / 6;
      g.fillStyle(i % 2 === 0 ? 0x261a4a : 0x322261, 1).fillRoundedRect(i * pw + 4, height * 0.84, pw - 8, height * 0.2, 12);
    }
    this.add.text(width / 2, Math.max(48, height * 0.12), `BEST  ${formatScore(saveManager.getBestScore())}`, { fontFamily: GAME_CONSTANTS.MONO_FAMILY, fontSize: '13px', fontStyle: 'bold', color: PALETTE.accentCss, backgroundColor: '#1c1633', padding: { x: 14, y: 6 } }).setOrigin(0.5).setResolution(res);
    this.add.text(width / 2, height * 0.3, 'SLEEPING\nGIANT', { fontFamily: GAME_CONSTANTS.FONT_FAMILY, fontSize: `${width < 480 ? 46 : 62}px`, fontStyle: 'bold', color: PALETTE.textPrimary, align: 'center', lineSpacing: -4 }).setOrigin(0.5).setResolution(res);
    this.add.text(width / 2, height * 0.45, 'Tap softly to hop across the quilt. Rush and the noise bar wakes the giant!', { fontFamily: GAME_CONSTANTS.FONT_FAMILY, fontSize: `${width < 480 ? 13 : 15}px`, color: PALETTE.textSecondary, align: 'center', wordWrap: { width: Math.min(370, width - 36) } }).setOrigin(0.5).setResolution(res);
    const bw = Math.min(240, width - 64);
    createButton(this, width / 2, height * 0.58, { w: bw, h: 54, label: 'PLAY', primary: true, onClick: () => { audioManager.unlock(); audioManager.playClick(); this.scene.start(SCENES.GAME); } });
    createButton(this, width / 2, height * 0.68, { w: Math.min(180, bw), h: 40, label: audioManager.isMuted() ? 'SOUND: OFF' : 'SOUND: ON', primary: false, onClick: () => { audioManager.unlock(); audioManager.toggleMute(); this.scene.restart(); } });
    createButton(this, width / 2, Math.min(height - 64, height * 0.77), {
      w: Math.min(180, bw),
      h: 40,
      label: 'HOW TO PLAY',
      primary: false,
      onClick: () => {
        audioManager.unlock();
        audioManager.playClick();
        showInstructionsModal(this, {"title":"SLEEPING GIANT","goal":"Hop softly across the breathing quilt without filling the noise meter and waking the giant!","desktop":"Space / Up / Right or click gently to hop · Esc/P to pause","mobile":"Tap gently to hop · Top-right ❚❚ to pause","tip":"Wait briefly between taps — spamming quickly spikes the noise meter."});
      },
    });

    const onKey = (e: KeyboardEvent) => { if (e.code === 'Space' || e.code === 'Enter') { audioManager.unlock(); audioManager.playClick(); this.scene.start(SCENES.GAME); } };
    window.addEventListener('keydown', onKey); const onResize = () => this.scene.restart();
    this.scale.on('resize', onResize);
    this.events.once('shutdown', () => window.removeEventListener('keydown', onKey));
    (window as unknown as Record<string, unknown>).__SLEEPING_GIANT__ = { state: 'MENU', bestScore: saveManager.getBestScore() };
  }
}
