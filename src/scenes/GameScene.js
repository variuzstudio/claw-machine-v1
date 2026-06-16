import Phaser from 'phaser';
import {
  GAME_WIDTH,
  GAME_HEIGHT,
  PRIZE_TYPES,
  LAYOUT,
  CLAW,
  SCALE,
  px,
  spriteScale,
} from '../config.js';
import { showCelebration } from '../ui/CelebrationOverlay.js';

const STATE = {
  IDLE: 'idle',
  DROPPING: 'dropping',
  GRABBING: 'grabbing',
  RETRACTING: 'retracting',
  DELIVERING: 'delivering',
  DELIVERING_WAIT: 'delivering_wait',
};

const ASSETS = [
  'bg_environment',
  'bg_clawmachine',
  'claw_machine-box',
  'claw_machine-controlpanel',
  'logo_clawmachine',
  'separator',
  'claw_open',
  'claw_closed',
  'btn_left_normal',
  'btn_left_pressed',
  'btn_right_normal',
  'btn_right_pressed',
  'btn_grab_normal',
  'btn_grab_pressed',
  ...PRIZE_TYPES.map((prize) => prize.key),
];

export default class GameScene extends Phaser.Scene {
  constructor() {
    super('GameScene');
  }

  preload() {
    ASSETS.forEach((key) => {
      this.load.image(key, `./assets/${key}.png`);
    });
  }

  create() {
    this.state = STATE.IDLE;
    this.score = 0;
    this.grabbedPrize = null;
    this.targetPrize = null;
    this.moveDirection = 0;
    this.slipChecked = false;

    this.createBackground();
    this.createMachine();
    this.createShelves();
    this.createDropZone();
    this.createPrizes();
    this.createClaw();
    this.createControls();
    this.createHud();

    this.scoreText = this.add
      .text(px(LAYOUT.hud.score.x), px(LAYOUT.hud.score.y), `Score: ${this.score}`, {
        fontFamily: 'Arial, sans-serif',
        fontSize: `${Math.round(px(5))}px`,
        color: '#ffffff',
        stroke: '#000000',
        strokeThickness: 3,
      })
      .setOrigin(1, 0)
      .setDepth(30);
  }

  placeDesignSprite(key, designX, designY, options = {}) {
    const {
      originX = 0,
      originY = 0,
      depth = 1,
      scale = spriteScale(key),
    } = options;

    return this.add
      .image(px(designX), px(designY), key)
      .setOrigin(originX, originY)
      .setScale(scale)
      .setDepth(depth);
  }

  createBackground() {
    this.add.image(0, 0, 'bg_environment').setOrigin(0, 0).setDepth(0);
  }

  createMachine() {
    this.placeDesignSprite(
      'claw_machine-box',
      LAYOUT.machineBox.x,
      LAYOUT.machineBox.y,
      { depth: 15 },
    );

    const it = LAYOUT.interior;
    this.add
      .image(px(it.x), px(it.y), 'bg_clawmachine')
      .setOrigin(0, 0)
      .setDisplaySize(px(it.width), px(it.height))
      .setDepth(2);

    this.placeDesignSprite(
      'claw_machine-controlpanel',
      LAYOUT.controlPanel.x,
      LAYOUT.controlPanel.y,
      { depth: 16 },
    );

    this.placeDesignSprite('logo_clawmachine', LAYOUT.logo.x, LAYOUT.logo.y, {
      originX: 0.5,
      originY: 0.5,
      depth: 17,
      scale: LAYOUT.logo.scale,
    });
  }

  createShelves() {
    LAYOUT.grid.shelves.forEach((shelfY) => {
      const shelf = this.add
        .image(px(75), px(shelfY), 'separator')
        .setOrigin(0.5)
        .setScale(spriteScale('separator'))
        .setDepth(4);

      const targetWidth = px(LAYOUT.interior.width - 20);
      shelf.setScale(targetWidth / shelf.width, spriteScale('separator'));
    });
  }

  createDropZone() {
    const zone = LAYOUT.dropZone;

    this.dropZoneGraphics = this.add.graphics().setDepth(6);
    this.drawDropZone(false);

    this.dropZoneLabel = this.add
      .text(
        px(zone.x + zone.width / 2),
        px(zone.y + zone.height / 2),
        'DROP\nHERE',
        {
          fontFamily: 'Arial Black, Arial, sans-serif',
          fontSize: `${Math.round(px(5.5))}px`,
          color: '#ffffff',
          align: 'center',
          lineSpacing: 2,
          stroke: '#1a1a3a',
          strokeThickness: 4,
        },
      )
      .setOrigin(0.5)
      .setDepth(7);
  }

  drawDropZone(active) {
    const zone = LAYOUT.dropZone;
    this.dropZoneGraphics.clear();
    this.dropZoneGraphics.fillStyle(active ? 0x66ff88 : 0xffffff, active ? 0.28 : 0.18);
    this.dropZoneGraphics.fillRoundedRect(
      px(zone.x),
      px(zone.y),
      px(zone.width),
      px(zone.height),
      px(2),
    );
    this.dropZoneGraphics.lineStyle(px(0.6), active ? 0x88ffaa : 0xffffff, active ? 0.85 : 0.55);
    this.dropZoneGraphics.strokeRoundedRect(
      px(zone.x),
      px(zone.y),
      px(zone.width),
      px(zone.height),
      px(2),
    );
  }

  createPrizes() {
    this.prizes = this.add.group();
    this.grid = [];

    const types = Phaser.Utils.Array.Shuffle([
      ...PRIZE_TYPES,
      ...PRIZE_TYPES,
      ...PRIZE_TYPES,
    ]);
    const drop = LAYOUT.dropZoneCell;
    let typeIdx = 0;

    for (let r = 0; r < LAYOUT.grid.rows.length; r += 1) {
      const rowArr = [];
      for (let c = 0; c < LAYOUT.grid.columns.length; c += 1) {
        if (r === drop.row && c === drop.col) {
          rowArr.push(null);
          continue;
        }

        const type = types[typeIdx++ % types.length];
        const cellX = LAYOUT.grid.columns[c];
        const cellY = LAYOUT.grid.rows[r];

        const sprite = this.placeDesignSprite(type.key, cellX, cellY, {
          originX: 0.5,
          originY: 1,
          depth: 5,
        }).setData('type', type).setData('cell', { row: r, col: c });

        const targetH = px(LAYOUT.grid.prizeHeight);
        sprite.setScale(targetH / sprite.height);

        rowArr.push(sprite);
        this.prizes.add(sprite);
      }
      this.grid.push(rowArr);
    }
  }

  setClawTexture(key) {
    this.claw.setTexture(key);
  }

  createClaw() {
    this.clawX = px((LAYOUT.claw.minX + LAYOUT.claw.maxX) / 2);
    this.clawY = px(LAYOUT.claw.railY);

    this.claw = this.add
      .image(this.clawX, this.clawY, 'claw_open')
      .setOrigin(0.5, 0)
      .setScale(spriteScale('claw_open'))
      .setDepth(10);

    const clip = LAYOUT.glassClip;
    const maskShape = this.make.graphics();
    maskShape.fillStyle(0xffffff);
    maskShape.fillRect(px(clip.x), px(clip.y), px(clip.width), px(clip.height));
    this.claw.setMask(maskShape.createGeometryMask());
  }

  createButtonSprite(key, designPos) {
    return this.add
      .image(px(designPos.x), px(designPos.y), key)
      .setOrigin(0.5)
      .setScale(spriteScale(key))
      .setDepth(24);
  }

  createControlHitArea(designPos, designSize, onPress, onRelease) {
    const zone = this.add
      .zone(px(designPos.x), px(designPos.y), px(designSize.w), px(designSize.h))
      .setInteractive({ useHandCursor: true })
      .setDepth(25);

    zone.on('pointerdown', onPress);
    zone.on('pointerup', onRelease);
    zone.on('pointerout', onRelease);

    return zone;
  }

  createControls() {
    this.btnLeftNormal = this.createButtonSprite('btn_left_normal', LAYOUT.buttons.left);
    this.btnRightNormal = this.createButtonSprite('btn_right_normal', LAYOUT.buttons.right);
    this.btnGrabNormal = this.createButtonSprite('btn_grab_normal', LAYOUT.buttons.grab);

    this.btnLeftPressed = this.createButtonSprite('btn_left_pressed', LAYOUT.buttons.left)
      .setDepth(25)
      .setVisible(false);
    this.btnRightPressed = this.createButtonSprite('btn_right_pressed', LAYOUT.buttons.right)
      .setDepth(25)
      .setVisible(false);
    this.btnGrabPressed = this.createButtonSprite('btn_grab_pressed', LAYOUT.buttons.grab)
      .setDepth(25)
      .setVisible(false);

    this.btnLeft = this.createControlHitArea(
      LAYOUT.buttons.left,
      LAYOUT.buttonHit.left,
      () => {
        this.moveDirection = -1;
        this.btnLeftNormal.setVisible(false);
        this.btnLeftPressed.setVisible(true);
      },
      () => this.stopMoveLeft(),
    );

    this.btnRight = this.createControlHitArea(
      LAYOUT.buttons.right,
      LAYOUT.buttonHit.right,
      () => {
        this.moveDirection = 1;
        this.btnRightNormal.setVisible(false);
        this.btnRightPressed.setVisible(true);
      },
      () => this.stopMoveRight(),
    );

    this.btnGrab = this.createControlHitArea(
      LAYOUT.buttons.grab,
      LAYOUT.buttonHit.grab,
      () => {
        this.btnGrabNormal.setVisible(false);
        this.btnGrabPressed.setVisible(true);
        this.startDrop();
      },
      () => {
        // Release ends the drop and triggers the grip attempt
        if (this.state === STATE.DROPPING) {
          this.endDrop();
        }
        if (this.state === STATE.IDLE) {
          this.btnGrabNormal.setVisible(true);
          this.btnGrabPressed.setVisible(false);
        }
      },
    );
  }

  createHud() {
    this.statusText = this.add
      .text(px(LAYOUT.hud.status.x), px(LAYOUT.hud.status.y), 'Geser claw, lalu tekan GRAB', {
        fontFamily: 'Arial, sans-serif',
        fontSize: `${Math.round(px(3.5))}px`,
        color: '#fff8dc',
        stroke: '#000000',
        strokeThickness: 2,
      })
      .setOrigin(0.5, 1)
      .setDepth(30);
  }

  stopMoveLeft() {
    if (this.moveDirection === -1) {
      this.moveDirection = 0;
      this.btnLeftNormal.setVisible(true);
      this.btnLeftPressed.setVisible(false);
    }
  }

  stopMoveRight() {
    if (this.moveDirection === 1) {
      this.moveDirection = 0;
      this.btnRightNormal.setVisible(true);
      this.btnRightPressed.setVisible(false);
    }
  }

  setStatus(message) {
    this.statusText.setText(message);
  }

  setControlsEnabled(enabled) {
    [this.btnLeft, this.btnRight, this.btnGrab].forEach((zone) => {
      if (enabled) {
        zone.setInteractive({ useHandCursor: true });
      } else {
        zone.disableInteractive();
      }
    });

    if (!enabled) {
      this.btnLeftNormal.setVisible(true);
      this.btnRightNormal.setVisible(true);
      this.btnGrabNormal.setVisible(true);
      this.btnLeftPressed.setVisible(false);
      this.btnRightPressed.setVisible(false);
      this.btnGrabPressed.setVisible(false);
    }

    [this.btnLeftNormal, this.btnRightNormal, this.btnGrabNormal].forEach((btn) => {
      btn.setAlpha(enabled ? 1 : 0.55);
    });
  }

  /** Any remaining prize anywhere */
  hasAnyPrize() {
    for (let r = 0; r < this.grid.length; r += 1) {
      for (let c = 0; c < this.grid[r].length; c += 1) {
        if (this.grid[r][c]) return true;
      }
    }
    return false;
  }

  /** Press GRAB → start dropping the claw. Player holds to descend deeper. */
  startDrop() {
    if (this.state !== STATE.IDLE) {
      return;
    }
    if (!this.hasAnyPrize()) {
      this.setStatus('Hadiah habis!');
      this.btnGrabNormal.setVisible(true);
      this.btnGrabPressed.setVisible(false);
      return;
    }

    this.moveDirection = 0;
    this.btnLeftNormal.setVisible(true);
    this.btnLeftPressed.setVisible(false);
    this.btnRightNormal.setVisible(true);
    this.btnRightPressed.setVisible(false);

    // Lock L/R buttons during drop, but keep GRAB hit area active to detect release
    this.btnLeft.disableInteractive();
    this.btnRight.disableInteractive();

    this.slipChecked = false;
    this.state = STATE.DROPPING;
    this.setStatus('Tahan untuk turun, lepas untuk grab');
  }

  /** Release GRAB → close fingers and attempt to grip whatever is at the tip. */
  endDrop() {
    if (this.state !== STATE.DROPPING) {
      return;
    }
    this.state = STATE.GRABBING;
    this.setClawTexture('claw_closed');
    this.setStatus('Menggenggam...');

    this.time.delayedCall(450, () => {
      const target = this.findPrizeAtClaw();
      if (target && Math.random() < CLAW.baseGrabChance) {
        this.targetPrize = target;
        this.consumeTargetPrize();
        this.setStatus('Berhasil! Claw naik...');
      } else {
        this.targetPrize = null;
        this.setStatus('Gagal! Claw naik...');
        this.time.delayedCall(250, () => this.setClawTexture('claw_open'));
      }
      this.state = STATE.RETRACTING;
    });
  }

  getClawTipPosition() {
    const tipDesignY = this.claw.y / SCALE + LAYOUT.claw.tipOffset;
    return { x: this.claw.x, y: px(tipDesignY) };
  }

  /**
   * Find the prize whose horizontal bounds contain the claw center AND whose
   * vertical bounds overlap the claw's "grab zone" (head + fingers region).
   * Using a vertical range — instead of a single tip point — lets the player
   * snag a deeper-row prize even when the claw can't physically descend past
   * the cable mask.
   */
  findPrizeAtClaw() {
    const grabTop = this.claw.y + px(LAYOUT.claw.grabTopOffset);
    const grabBottom = this.claw.y + px(LAYOUT.claw.grabBottomOffset);
    const grabX = this.claw.x;
    // Forgiveness margin on the horizontal axis so the player doesn't need
    // pixel-perfect alignment to catch a prize.
    const xTolerance = px(6);

    let best = null;
    let bestRowIdx = -1;
    for (let r = 0; r < this.grid.length; r += 1) {
      for (let c = 0; c < this.grid[r].length; c += 1) {
        const sprite = this.grid[r][c];
        if (!sprite || !sprite.active) continue;
        const bounds = sprite.getBounds();
        if (grabX < bounds.x - xTolerance || grabX > bounds.right + xTolerance) continue;
        if (grabBottom < bounds.y || grabTop > bounds.bottom) continue;
        // Prefer the deepest matching row so a long-press picks the lower item
        if (r > bestRowIdx) {
          bestRowIdx = r;
          best = { sprite, row: r, col: c };
        }
      }
    }
    return best;
  }

  consumeTargetPrize() {
    if (!this.targetPrize) return;
    const { row, col } = this.targetPrize;
    this.grid[row][col] = null;
    this.grabbedPrize = this.targetPrize.sprite;
    this.grabbedPrize.setData('cell', { row, col });
    // Re-center the sprite so it sits "inside" the claw fingers while held
    this.grabbedPrize.setOrigin(0.5, 0.5);
    this.grabbedPrize.y -= this.grabbedPrize.displayHeight / 2;
    this.grabbedPrize.setDepth(11);
    this.targetPrize = null;
  }

  /** Drop the held prize back onto its original shelf cell */
  dropPrizeBackToShelf() {
    if (!this.grabbedPrize) return;
    const cell = this.grabbedPrize.getData('cell');
    if (!cell) return;

    const targetX = px(LAYOUT.grid.columns[cell.col]);
    const targetY = px(LAYOUT.grid.rows[cell.row]);

    this.grabbedPrize.setOrigin(0.5, 1);
    this.tweens.add({
      targets: this.grabbedPrize,
      x: targetX,
      y: targetY,
      angle: { from: -8, to: 0 },
      duration: 380,
      ease: 'Quad.easeIn',
    });

    this.grid[cell.row][cell.col] = this.grabbedPrize;
    this.grabbedPrize.setDepth(5);
    this.grabbedPrize = null;
  }

  /**
   * Animate the released prize falling from the claw down into the DROP HERE
   * zone. Once it lands, finalise the win (hide prize, score, celebration).
   */
  dropPrizeIntoChute() {
    if (!this.grabbedPrize) return;

    const prize = this.grabbedPrize;
    const dropZone = LAYOUT.dropZone;
    const targetX = px(dropZone.x + dropZone.width / 2);
    // Aim for the lower portion of the chute so the prize visibly "drops in".
    const targetY = px(dropZone.y + dropZone.height * 0.85);

    // Render the falling prize ABOVE the chute graphics so it stays visible.
    prize.setDepth(11);
    this.setStatus('Mengambil hadiah...');

    this.tweens.add({
      targets: prize,
      x: targetX,
      y: targetY,
      angle: { from: 0, to: Phaser.Math.Between(-25, 25) },
      scale: prize.scale * 0.85,
      duration: 480,
      ease: 'Quad.easeIn',
      onComplete: () => {
        // Tiny squash on landing
        this.tweens.add({
          targets: prize,
          scaleY: prize.scaleY * 0.7,
          scaleX: prize.scaleX * 1.1,
          duration: 90,
          yoyo: true,
          onComplete: () => this.finalizePrizeDelivery(),
        });
      },
    });
  }

  finalizePrizeDelivery() {
    if (!this.grabbedPrize) return;

    const prizeType = this.grabbedPrize.getData('type');
    this.score += prizeType.points;
    this.scoreText.setText(`Score: ${this.score}`);

    this.grabbedPrize.setVisible(false);
    this.grabbedPrize.setActive(false);
    this.prizes.remove(this.grabbedPrize);
    this.grabbedPrize = null;

    this.state = STATE.IDLE;
    this.setClawTexture('claw_open');
    this.drawDropZone(false);
    this.btnGrabNormal.setVisible(true);
    this.btnGrabPressed.setVisible(false);
    this.setStatus('Geser claw, lalu tekan GRAB');
    this.setControlsEnabled(false);

    showCelebration(prizeType.key, () => {
      this.setControlsEnabled(true);
    });
  }

  updateGrabbedPrizePosition() {
    if (!this.grabbedPrize) return;
    const tip = this.getClawTipPosition();
    this.grabbedPrize.setPosition(tip.x, tip.y - px(2));
  }

  update(_time, delta) {
    const dt = delta / 1000;
    const clawMinX = px(LAYOUT.claw.minX);
    const clawMaxX = px(LAYOUT.claw.maxX);
    const clawRailY = px(LAYOUT.claw.railY);

    if (this.state === STATE.IDLE && this.moveDirection !== 0) {
      this.clawX += this.moveDirection * CLAW.moveSpeed * dt;
      this.clawX = Phaser.Math.Clamp(this.clawX, clawMinX, clawMaxX);
      this.claw.setX(this.clawX);
    }

    if (this.state === STATE.DROPPING) {
      this.clawY += CLAW.dropSpeed * dt;
      const clawMaxY = px(LAYOUT.claw.maxY);
      if (this.clawY >= clawMaxY) {
        // Hit the floor — auto-release and grip
        this.clawY = clawMaxY;
        this.claw.setY(this.clawY);
        this.endDrop();
      } else {
        this.claw.setY(this.clawY);
      }
    }

    if (this.state === STATE.RETRACTING) {
      this.clawY -= CLAW.retractSpeed * dt;
      this.claw.setY(this.clawY);
      this.updateGrabbedPrizePosition();

      // Random slip about a third of the way up — prize falls back onto its shelf
      const slipTriggerY = clawRailY + (px(LAYOUT.claw.maxY) - clawRailY) * 0.5;
      if (
        this.grabbedPrize &&
        !this.slipChecked &&
        this.clawY < slipTriggerY &&
        Math.random() < CLAW.slipChance
      ) {
        this.slipChecked = true;
        this.setClawTexture('claw_open');
        this.setStatus('Yah, lepas!');
        this.dropPrizeBackToShelf();
      }

      if (this.clawY <= clawRailY) {
        this.clawY = clawRailY;
        this.claw.setY(this.clawY);
        this.slipChecked = false;

        if (this.grabbedPrize) {
          this.state = STATE.DELIVERING;
          this.setStatus('Antar ke DROP HERE...');
          this.drawDropZone(true);
        } else {
          this.state = STATE.IDLE;
          this.setClawTexture('claw_open');
          this.setControlsEnabled(true);
          this.btnGrabNormal.setVisible(true);
          this.btnGrabPressed.setVisible(false);
          this.setStatus('Geser claw, lalu tekan GRAB');
        }
      }
    }

    if (this.state === STATE.DELIVERING) {
      const dropCenterX = px(LAYOUT.dropZone.x + LAYOUT.dropZone.width / 2);
      const dx = dropCenterX - this.clawX;

      if (Math.abs(dx) > 2) {
        this.clawX += Math.sign(dx) * CLAW.moveSpeed * dt;
        this.claw.setX(this.clawX);
        this.updateGrabbedPrizePosition();
      } else {
        this.clawX = dropCenterX;
        this.claw.setX(this.clawX);
        this.setClawTexture('claw_open');
        this.updateGrabbedPrizePosition();
        this.state = STATE.DELIVERING_WAIT;

        // Tiny pause so the player sees the claw open, then the prize falls.
        this.time.delayedCall(220, () => this.dropPrizeIntoChute());
      }
    }
  }
}
