import mapJson from "assets/map/christmas2026.json";
import tilesetconfig from "assets/map/tileset_christmas26.json";
import type { SceneId } from "features/world/mmoMachine";
import { BaseScene } from "./Core/BaseScene";
import type { MachineInterpreter } from "./lib/Machine";
import { isTouchDevice } from "features/world/lib/device";
import {
  getPuzzleDifficulty,
  PORTAL_NAME,
  PUZZLE_POINTS_CONFIG,
  PUZZLE_TYPES,
  WALKING_SPEED,
} from "./constants";
import type { PuzzleName } from "./Types";
import { EventBus } from "./lib/EventBus";
import type { NPCBumpkin } from "features/world/scenes/BaseScene";
import { PuzzlePoint } from "./containers/PuzzlePoint";
import { interactableModalManager } from "./components/interactables/InteractableModals";
import { SQUARE_WIDTH } from "features/game/lib/constants";
import { SantaSleigh } from "./containers/SantaSleigh";
import { Present } from "./containers/Presents";
import type { Sound } from "features/world/lib/AudioController";
import { getMusicMuted, subscribeMusicMuted } from "./lib/MusicSettings";

export const NPCS: NPCBumpkin[] = [
  {
    x: 280,
    y: 180,
    // View NPCModals.tsx for implementation of pop up modal
    npc: "portaller",
  },
];

export class Scene extends BaseScene {
  private backgroundMusic!: Sound;
  private santaSleighs: SantaSleigh[] = [];
  private presents: Present[] = [];
  private catchEnabled = false;
  private puzzleOpen = false;
  private puzzleCount = 0;
  private readonly PUZZLE_DELAY_MS = 1500;
  private static readonly PRESENTS_PER_PASS = 2;
  private puzzlePending = false;
  private puzzleDelayTimer?: Phaser.Time.TimerEvent;

  puzzleTypes!: PuzzleName[];
  sceneId: SceneId = PORTAL_NAME;

  constructor() {
    super({
      name: PORTAL_NAME,
      map: {
        json: mapJson,
        imageKey: "christmas-tileset",
        defaultTilesetConfig: tilesetconfig,
      },
      audio: { fx: { walk_key: "dirt_footstep" } },
    });
  }

  private get isGameReady() {
    return this.portalService?.getSnapshot().matches("ready") === true;
  }

  private get isRevivePending() {
    return this.portalService?.getSnapshot().context.pendingRevive === true;
  }

  private get isGamePlaying() {
    return this.portalService?.getSnapshot().matches("playing") === true;
  }

  public get portalService() {
    return this.registry.get("portalService") as MachineInterpreter | undefined;
  }

  preload() {
    super.preload();

    // Minigame assets
    this.load.image("cloud_1", "/world/portal/images/cloud_2.webp");
    this.load.image("cloud_2", "/world/portal/images/cloud_3.webp");
    this.load.image("santa", "/world/portal/images/Xmas_Boat_21.webp");
    this.load.image("present", "/world/portal/images/SudokuPresent.webp");
    this.load.image(
      "falling_gift1",
      "/world/portal/images/falling_gifts_blue.webp",
    );
    this.load.image(
      "falling_gift2",
      "/world/portal/images/falling_gifts_red.webp",
    );
    this.load.image(
      "falling_gift3",
      "/world/portal/images/falling_gifts_green.webp",
    );
    this.load.image(
      "falling_gift4",
      "/world/portal/images/falling_gifts_yellow.webp",
    );
    this.load.spritesheet(
      "santa_sleigh",
      "/world/portal/images/sleigh_spritesheet.webp",
      {
        frameWidth: 55,
        frameHeight: 29,
      },
    );
    // Music
    this.load.audio("giftCatch", "/world/portal/music/giftCollect.mp3");
    // Background
    this.load.audio(
      "backgroundMusic",
      "/world/portal/music/SunflowerChristmas.mp3",
    );

    // Points
    this.load.image("point", "/world/portal/images/point.png");
    this.load.image("checkpoint", "/world/portal/images/checkpoint.png");

    // Heart
    this.load.image("heart", "/world/portal/images/heart.png");

    // Map art: the floor drawing over an ocean tile (see createMapArt)
    this.load.image(
      "christmas26_floor",
      "/world/portal/images/christmas26_floor.png",
    );
    this.load.image(
      "christmas26_ocean",
      "/world/portal/images/christmas26_ocean.png",
    );
  }

  /**
   * Draws the map: an ocean tile fills the whole map and the floor drawing sits at the bottom.
   * The floor's two candy-cane pillars are centred on the map's two Collision walls
   * (x 423-601, centre 512), and its stone floor starts at y 450, where the old floor began.
   * The tile layers of the Tiled map are hidden; its Collision layer still blocks the player.
   */
  private createMapArt() {
    Object.values(this.layers).forEach((layer) => layer.setVisible(false));
    // The Collision objects have no texture: the tile layers used to cover them
    this.colliders
      ?.getChildren()
      .forEach((c) => (c as Phaser.GameObjects.Sprite).setVisible(false));

    this.add
      .tileSprite(
        0,
        0,
        this.map.widthInPixels,
        this.map.heightInPixels,
        "christmas26_ocean",
      )
      .setOrigin(0, 0)
      .setDepth(-2);

    const floor = this.add
      .image(0, 0, "christmas26_floor")
      .setOrigin(0, 0)
      .setDepth(-1);
    // 236 = middle of the two pillars in the floor drawing
    floor.setPosition(512 - 236, this.map.heightInPixels - floor.height);
  }

  async create() {
    this.map = this.make.tilemap({
      key: PORTAL_NAME,
    });
    super.create();
    this.createMapArt();

    // Stop BaseScene from following the player
    const cam = this.cameras.main;
    cam.stopFollow();

    // Reset listeners
    EventBus.removeAllListeners();

    // Initialise
    this.initialiseProperties();
    this.initializeControls();
    this.initialiseTouchCamera();
    this.initialiseEvents();
    this.initialiseFontFamily();

    this.createSantaSleigh();
    this.createPresent();

    // Config
    this.input.addPointer(3);

    // Background music
    if (this.backgroundMusic) {
      this.backgroundMusic.stop();
    }

    this.add
      .image(18 * SQUARE_WIDTH, 11 * SQUARE_WIDTH, "cloud_2")
      .setOrigin(0, 0)
      .setDepth(1000000)
      .setScale(2);
    this.add
      .image(38 * SQUARE_WIDTH, 11 * SQUARE_WIDTH, "cloud_2")
      .setOrigin(0, 0)
      .setDepth(1000000)
      .setScale(2);

    this.backgroundMusic = this.sound.add("backgroundMusic", {
      loop: true,
      volume: 0.1,
      mute: getMusicMuted(),
    });
    this.backgroundMusic.play();
    const unsubscribeMusic = subscribeMusicMuted(() =>
      this.backgroundMusic.setMute(getMusicMuted()),
    );

    this.events.once("destroy", unsubscribeMusic);
    this.events.once("shutdown", () => {
      unsubscribeMusic();
      this.backgroundMusic?.stop();
    });

    if (!this.physics.world.debugGraphic) {
      this.physics.world.createDebugGraphic();
    }
    this.physics.world.drawDebug = false;
    if (this.physics.world.drawDebug) {
      const GRID_SIZE = 16;
      // Draw coordinates at each grid position
      for (let x = 0; x < this.map.widthInPixels; x += GRID_SIZE) {
        for (let y = 0; y < this.map.heightInPixels; y += GRID_SIZE) {
          const name = this.add.bitmapText(
            x,
            y,
            "Teeny Tiny Pixls",
            `${x / GRID_SIZE},${y / GRID_SIZE}`,
            7,
          );
          name.setScale(0.4);
          name.setDepth(10000000000000);
        }
      }
    }

    // Create minigame
    // this.createPuzzlePoints();
  }

  update() {
    if (this.isGamePlaying) {
      // The game has started
      this.loadBumpkinAnimations();
      // stand still while reviving or while a puzzle is open (its keys must not walk)
      this.velocity =
        this.isRevivePending || this.puzzleOpen ? 0 : WALKING_SPEED;
      this.santaSleighs.forEach((sleigh) => sleigh.start());
      this.presents.forEach((present) => present.start());
    } else if (this.isGameReady) {
      this.resetRun();
      this.portalService?.send({ type: "START" });
      this.syncDifficulty();
      this.velocity = WALKING_SPEED;
    }

    super.update();
  }

  private initialiseProperties() {
    this.velocity = this.isGamePlaying ? WALKING_SPEED : 0;
    this.puzzleTypes = [...PUZZLE_TYPES];
  }

  private initializeControls() {
    if (isTouchDevice()) {
      this.portalService?.send({
        type: "SET_JOYSTICK_ACTIVE",
        isJoystickActive: true,
      });
    }
  }

  private initialiseTouchCamera() {
    if (isTouchDevice()) {
      this.cameras.main.setZoom(2);
      const cam = this.cameras.main;
      cam.centerOn(this.map.widthInPixels / 1.875, this.map.heightInPixels / 1);
    }
  }

  // private getScore(): number {
  //   return this.portalService?.state.context.score ?? 0;
  // }

  private setCatchEnabled(enabled: boolean) {
    this.catchEnabled = enabled;
    this.presents = this.presents.filter((p) => p.active);
    this.presents.forEach((p) => {
      p.canCatch = enabled;
    });
  }

  /**
   * Ranked difficulty follows DIFFICULTY_CURVE: it depends only on how many puzzles
   * were already played in this run (solved or failed). The HUD shows the difficulty
   * of the next puzzle.
   */
  private syncDifficulty() {
    this.portalService?.send({
      type: "SET_DIFFICULTY",
      difficulty: getPuzzleDifficulty(this.puzzleCount),
    });
  }

  /** A new run starts (START): puzzle counters go back to the first puzzle. */
  private resetRun() {
    this.cancelPuzzleDelay();
    this.puzzleOpen = false;
    this.puzzleCount = 0;
    this.santaSleighs.forEach((s) => s.reset());
    this.setCatchEnabled(true);
  }

  private checkPuzzleTrigger() {
    // Only the ranked run opens puzzles: free play also gains score (GAIN_POINTS)
    if (!this.isGamePlaying) return;
    if (this.puzzleOpen || this.puzzlePending) return;
    if (!this.santaSleighs.length) return;
    if (!this.santaSleighs.every((s) => s.isFinished)) return;

    // All sleighs are done: wait 3s, then open the puzzle
    this.puzzlePending = true;
    this.puzzleDelayTimer = this.time.delayedCall(this.PUZZLE_DELAY_MS, () => {
      this.puzzlePending = false;
      this.puzzleDelayTimer = undefined;
      this.openPuzzle();
    });
  }

  private openPuzzle() {
    if (!this.isGamePlaying || this.puzzleOpen) return;

    this.puzzleOpen = true;
    this.setCatchEnabled(false); // puzzle opened: scoring stops
    this.presents.forEach((p) => p.clear());

    const puzzleType =
      PUZZLE_TYPES[Math.floor(Math.random() * PUZZLE_TYPES.length)];

    interactableModalManager.open("puzzle", {
      id: this.puzzleCount + 1,
      puzzleType,
      difficulty: getPuzzleDifficulty(this.puzzleCount),
    });
  }

  private cancelPuzzleDelay() {
    this.puzzleDelayTimer?.remove(false);
    this.puzzleDelayTimer = undefined;
    this.puzzlePending = false;
  }

  // --- events ---
  private initialiseEvents() {
    this.cancelPuzzleDelay();
    this.puzzleOpen = false;
    this.puzzleCount = 0;
    this.setCatchEnabled(true);

    // Open a puzzle each time the score reaches the target
    // const scoreSub = this.portalService?.subscribe(() => {
    //   this.checkPuzzleTrigger();
    // });

    // Puzzle closed solved scoring resumes
    const onPuzzleDone = () => {
      if (!this.puzzleOpen) return;
      this.puzzleOpen = false;
      this.puzzleCount++;
      this.santaSleighs.forEach((s) => s.resume());
      this.setCatchEnabled(true);
      this.syncDifficulty();
    };
    if (this.isGamePlaying) {
      this.santaSleighs.forEach((s) => s.resume());
    }
    EventBus.on("close-puzzle", onPuzzleDone);
    EventBus.on("hurt-player", onPuzzleDone);
    EventBus.on("puzzle-closed", onPuzzleDone);

    this.events.once(Phaser.Scenes.Events.SHUTDOWN, () => {
      this.cancelPuzzleDelay();
      // scoreSub?.unsubscribe();
      EventBus.off("close-puzzle", onPuzzleDone);
      EventBus.off("hurt-player", onPuzzleDone);
      EventBus.off("puzzle-closed", onPuzzleDone);
    });
  }

  // private initialiseEvents() {
  //   EventBus.on("close-puzzle", (id: number) => {
  //     this.moveToNextPuzzlePoint(PATH_PUZZLE_POINTS[id]);
  //   });
  //   EventBus.on("hurt-player", (id: number) => {
  //     this.moveToNextPuzzlePoint(PATH_PUZZLE_POINTS[id]);
  //   });
  //   EventBus.on("next-level", () => {
  //     const lives = this.portalService?.state.context.lives || 0;
  //     if (lives <= 0) return;
  //     this.cameras.main.fadeOut(500);
  //     const currentDifficulty = this.portalService?.state.context
  //       .difficulty as PuzzleDifficulty;
  //     this.portalService?.send({ type: "SET_DIFFICULTY",
  //       difficulty: NEXT_DIFFICULTY_PUZZLE[currentDifficulty],
  //     });
  //     this.cameras.main.on(
  //       "camerafadeoutcomplete",
  //       () => {
  //         interactableModalManager.open("difficulty-message", {
  //           difficulty: NEXT_DIFFICULTY_PUZZLE[currentDifficulty],
  //         });
  //         setTimeout(() => {
  //           interactableModalManager.open(undefined);
  //           this.cameras.main.fadeIn(500);
  //           this.scene.restart();
  //         }, 2000);
  //       },
  //       this,
  //     );
  //   });

  //   // reload scene when player hit retry
  //   const onRetry = (event: EventObject) => {
  //     if (event.type === "RETRY") {
  //       this.scene.restart();
  //     }
  //   };
  //   this.portalService?.onEvent(onRetry);

  //   // Restart scene when player hit start
  //   const onContinue = (event: EventObject) => {
  //     if (event.type === "CONTINUE") {
  //       this.scene.restart();
  //     }
  //   };
  //   this.portalService?.onEvent(onContinue);

  //   // Restart scene when player hit start training
  //   const onContinueTraining = (event: EventObject) => {
  //     if (event.type === "CONTINUE_TRAINING") {
  //       this.scene.restart();
  //     }
  //   };
  //   this.portalService?.onEvent(onContinueTraining);
  // }

  private initialiseFontFamily() {
    this.add
      .text(0, 0, ".", {
        fontFamily: "Teeny",
        fontSize: "1px",
        color: "#000000",
      })
      .setAlpha(0);
  }

  private loadBumpkinAnimations() {
    if (!this.currentPlayer) return;
    if (!this.cursorKeys) return;

    const animation = this.isMoving ? "walk" : "idle";

    this.currentPlayer[animation]?.();
  }

  private createPuzzlePoints() {
    PUZZLE_POINTS_CONFIG.forEach((config, i) => {
      new PuzzlePoint({
        x: config.x,
        y: config.y,
        scene: this,
        id: i + 1,
        player: this.currentPlayer,
      });
    });
  }

  private moveToNextPuzzlePoint(path: { x: number; y: number }[]) {
    if (!this.currentPlayer || !path) return;

    const tweens: any[] = [];

    path.forEach((nextPoint, i) => {
      const currentPoint = path[i - 1] ?? this.currentPlayer;
      const distance = Phaser.Math.Distance.BetweenPoints(
        currentPoint,
        nextPoint,
      );

      const duration = (distance / WALKING_SPEED) * 1000;

      tweens.push({
        targets: this.currentPlayer,
        x: nextPoint.x,
        y: nextPoint.y,
        duration: duration,
        onStart: () => {
          if (!this.currentPlayer) return;
          if (nextPoint.x < currentPoint.x) {
            this.currentPlayer.faceLeft();
          } else {
            this.currentPlayer.faceRight();
          }
          this.currentPlayer.walk();
        },
        onUpdate: () => {
          this.currentPlayer?.walk();
        },
        onComplete: () => {
          this.currentPlayer?.idle();
        },
      });
    });

    this.tweens.chain({ targets: this.currentPlayer, tweens });
  }

  private createSantaSleigh() {
    const PASS_DURATION = 2000;
    const GAP = 100;

    const SLOT = PASS_DURATION + GAP;
    const REPEAT_DELAY = 2 * SLOT - PASS_DURATION;

    const config = [
      {
        x: 20 * SQUARE_WIDTH,
        y: 12 * SQUARE_WIDTH,
        endX: 40 * SQUARE_WIDTH,
        flip: false,
        delay: 0,
      },
      {
        x: 40 * SQUARE_WIDTH,
        y: 14 * SQUARE_WIDTH,
        endX: 20 * SQUARE_WIDTH,
        flip: true,
        delay: SLOT,
      },
    ];

    this.santaSleighs = config.map(({ x, y, endX, flip, delay }) => {
      const sleigh = new SantaSleigh({
        x,
        y,
        endX,
        scene: this,
        duration: PASS_DURATION,
        delay,
        repeatDelay: REPEAT_DELAY,
        passesPerRound: 3,
        onRoundComplete: () => this.checkPuzzleTrigger(),
      });
      sleigh.setFlipX(flip);
      return sleigh;
    });
  }

  private createPresent() {
    this.catchEnabled = true;

    this.presents = this.santaSleighs.flatMap((sleigh) =>
      Array.from({ length: Scene.PRESENTS_PER_PASS }, (_, slot) => {
        const present = new Present({
          scene: this,
          sleigh,
          player: this.currentPlayer,
          slot,
          presentsPerPass: Scene.PRESENTS_PER_PASS,
        });
        present.canCatch = this.catchEnabled;
        present.start();
        return present;
      }),
    );
  }
}
