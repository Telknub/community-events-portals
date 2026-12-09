import { SQUARE_WIDTH } from "features/game/lib/constants";
import type { Scene } from "../Scene";

interface Props {
  x: number;
  y: number;
  scene: Scene;
  endX?: number;
  duration?: number;
  delay?: number;
  repeatDelay?: number;
  passesPerRound?: number;
  onRoundComplete?: () => void;
}

export class SantaSleigh extends Phaser.GameObjects.Sprite {
  declare scene: Scene;

  private endX: number;
  private duration: number;
  private tween?: Phaser.Tweens.Tween;
  private delay: number;
  private repeatDelay: number;
  private passesPerRound: number;
  private onRoundComplete?: () => void;
  private startX: number;
  private passes = 0;
  private finished = false;
  private moving = false;

  constructor({
    x,
    y,
    scene,
    endX = 32 * SQUARE_WIDTH,
    duration = 3000,
    delay = 0,
    repeatDelay = 0,
    passesPerRound = 3,
    onRoundComplete,
  }: Props) {
    super(scene, x, y, "santa_sleigh");
    this.endX = endX;
    this.duration = duration;
    this.delay = delay;
    this.repeatDelay = repeatDelay;
    this.passesPerRound = passesPerRound;
    this.onRoundComplete = onRoundComplete;
    this.startX = x;

    this.setOrigin(0, 0).setDepth(100);
    this.setVisible(false);
    scene.add.existing(this);
  }

  public get isMoving() {
    return this.moving;
  }

  /** True once this sleigh has done all its passes for the current round */
  public get isFinished() {
    return this.finished;
  }

  public start() {
    if (this.tween || this.finished) return;
    this.passes = 0;
    this.run(this.delay);
    this.spriteAnim();
  }

  /** Begin a new round (after a puzzle is solved) */
  public resume() {
    this.reset();
    this.start();
  }

  /** Stop everything and go back to the start position */
  public reset() {
    this.tween?.stop();
    this.tween = undefined;
    this.passes = 0;
    this.finished = false;
    this.moving = false;
    this.setVisible(false);
    this.x = this.startX;
  }

  private spriteAnim() {
    if (!this.scene.anims.exists("sleigh_fly")) {
      this.scene.anims.create({
        key: "sleigh_fly",
        frames: this.scene.anims.generateFrameNumbers("santa_sleigh", {
          start: 0,
          end: 4,
        }),
        frameRate: 10,
        repeat: -1,
      });
    }
    this.play("sleigh_fly");
  }

  private run(delay: number) {
    this.setVisible(false);
    this.x = this.startX;

    this.tween = this.scene.tweens.add({
      targets: this,
      x: this.endX,
      duration: this.duration,
      ease: "Linear",
      delay,
      onStart: () => {
        this.setVisible(true);
        this.moving = true;
      },
      onComplete: () => {
        this.setVisible(false);
        this.moving = false;
        this.passes++;

        if (this.passes < this.passesPerRound) {
          this.run(this.repeatDelay);
          return;
        }

        this.tween = undefined;
        this.finished = true;
        this.onRoundComplete?.();
      },
    });
  }

  destroy(fromScene?: boolean) {
    this.tween?.stop();
    super.destroy(fromScene);
  }
}
