import { SQUARE_WIDTH } from "features/game/lib/constants";
import { getAudioMutedSetting } from "lib/utils/hooks/useIsAudioMuted";
import type { Scene } from "../Scene";
import { SLEIGH_PASS_START, type SantaSleigh } from "./SantaSleigh";
import type { BumpkinContainer } from "../Core/BumpkinContainer";

const DEFAULT_DROP_PATTERN = [0.5, 0.15, 0.85, 0.35, 0.65, 0, 1, 0.25, 0.75];
const GIFT_VARIANTS = 4;

interface Props {
  scene: Scene;
  sleigh: SantaSleigh;
  player?: BumpkinContainer;
  minX?: number;
  maxX?: number;
  endY?: number;
  minDuration?: number;
  maxDuration?: number;
  durationStep?: number;
  loop?: boolean;
  dropPattern?: number[];
  slot?: number;
  presentsPerPass?: number;
  minPairGap?: number;
  maxPairGap?: number;
  pairGapStep?: number;
}

export class Present extends Phaser.GameObjects.Sprite {
  declare scene: Scene;

  private sleigh: SantaSleigh;
  private player?: BumpkinContainer;
  private minX: number;
  private maxX: number;
  private endY: number;
  private minDuration: number;
  private maxDuration: number;
  private durationStep: number;
  private loop: boolean;
  private dropPattern: number[];
  private slot: number;
  private presentsPerPass: number;
  private minPairGap: number;
  private maxPairGap: number;
  private pairGapStep: number;

  private started = false;
  private falling = false;
  private dropped = true; // nothing to drop until the first pass starts
  private dropIndex = 0;
  private dropX: number;
  private lastCenterX?: number;
  private fallTween?: Phaser.Tweens.Tween;
  public canCatch = true;

  constructor({
    scene,
    sleigh,
    player,
    minX = 28 * SQUARE_WIDTH,
    maxX = 35 * SQUARE_WIDTH,
    endY = 31 * SQUARE_WIDTH,
    minDuration = 1500,
    maxDuration = 2000,
    durationStep = 100,
    loop = true,
    dropPattern = DEFAULT_DROP_PATTERN,
    slot = 0,
    presentsPerPass = 2,
    minPairGap = 1 * SQUARE_WIDTH,
    maxPairGap = 3 * SQUARE_WIDTH,
    pairGapStep = SQUARE_WIDTH,
  }: Props) {
    super(scene, minX, sleigh.y, "falling_gift1");
    this.sleigh = sleigh;
    this.player = player;
    this.minX = minX;
    this.maxX = maxX;
    this.endY = endY;
    this.minDuration = minDuration;
    this.maxDuration = maxDuration;
    this.durationStep = Math.max(1, durationStep);
    this.loop = loop;
    this.dropPattern = dropPattern.length > 0 ? dropPattern : [0.5];
    this.slot = slot;
    this.presentsPerPass = Math.max(1, presentsPerPass);
    this.dropX = minX;
    this.minPairGap = minPairGap;
    this.maxPairGap = maxPairGap;
    this.pairGapStep = pairGapStep;

    this.sleigh.on(SLEIGH_PASS_START, this.onPassStart, this);

    this.setOrigin(0, 0).setDepth(999).setVisible(false);
    scene.add.existing(this);
  }

  public start() {
    this.started = true;
  }

  public clear() {
    this.fallTween?.stop();
    this.finish();
  }

  private onPassStart(passNumber: number, roll: number) {
    this.dropIndex = passNumber * this.presentsPerPass + this.slot;

    const steps = Math.floor(
      (this.maxPairGap - this.minPairGap) / this.pairGapStep,
    );
    const gap =
      this.minPairGap +
      Math.min(steps, Math.floor(roll * (steps + 1))) * this.pairGapStep;

    const groupWidth = (this.presentsPerPass - 1) * gap;
    const half = groupWidth / 2;

    const lo = this.minX + half;
    const hi = Math.max(lo, this.maxX - half);

    const t = Phaser.Math.Clamp(
      this.dropPattern[passNumber % this.dropPattern.length],
      0,
      1,
    );
    const center = lo + (hi - lo) * t;

    this.dropX = Math.round(center - half + this.slot * gap);

    this.dropped = false;
    this.lastCenterX = undefined;
  }

  preUpdate(time: number, delta: number) {
    super.preUpdate(time, delta);

    if (this.falling) {
      this.checkCatch();
    }

    if (!this.started || !this.sleigh.isMoving) {
      this.lastCenterX = undefined;
      return;
    }

    const centerX = this.sleigh.x + this.sleigh.displayWidth / 2;
    const lastX = this.lastCenterX;
    this.lastCenterX = centerX;
    if (lastX === undefined) return;

    const crossed = (lastX - this.dropX) * (centerX - this.dropX) <= 0;

    if (crossed && !this.dropped && !this.falling) {
      this.dropped = true;
      this.drop();
    }
  }

  private randomDuration() {
    const steps = Math.floor(
      (this.maxDuration - this.minDuration) / this.durationStep,
    );
    return this.minDuration + Phaser.Math.Between(0, steps) * this.durationStep;
  }

  private drop() {
    this.falling = true;

    this.setTexture(`falling_gift${(this.dropIndex % GIFT_VARIANTS) + 1}`);
    this.setPosition(
      this.dropX - this.displayWidth / 2,
      this.sleigh.y - this.displayHeight + 15,
    ).setVisible(true);

    this.fallTween = this.scene.tweens.add({
      targets: this,
      y: this.endY,
      duration: this.randomDuration(),
      ease: "Linear",
      onComplete: () => this.finish(),
    });
  }

  private checkCatch() {
    if (!this.canCatch) return;
    const player = this.player;
    if (!player || !this.active) return;

    if (this.hitsPlayer(player)) {
      this.fallTween?.stop();
      if (!getAudioMutedSetting()) {
        this.scene.sound.play("giftCatch", { volume: 0.5 });
      }
      this.scene.portalService?.send({ type: "GAIN_POINTS" });
      this.finish();
    }
  }

  private hitsPlayer(player: BumpkinContainer) {
    const body = player.body as Phaser.Physics.Arcade.Body | null;
    if (!body) return false;

    const playerRect = new Phaser.Geom.Rectangle(
      body.x,
      body.y,
      body.width,
      body.height,
    );

    return Phaser.Geom.Intersects.RectangleToRectangle(
      this.getBounds(),
      playerRect,
    );
  }

  private finish() {
    this.falling = false;
    this.fallTween = undefined;

    if (!this.loop) {
      this.destroy();
      return;
    }
    this.setVisible(false);
  }

  destroy(fromScene?: boolean) {
    this.fallTween?.stop();
    this.sleigh?.off(SLEIGH_PASS_START, this.onPassStart, this);
    super.destroy(fromScene);
  }
}
