import * as Phaser from "phaser";
import { LayoutConfig } from "../constants/LayoutConfig";
import { moveChoice } from "../systems/levelTransition";

/** A row of the level choice: the level it opens and the text it shows. */
export interface LevelChoiceOption {
  levelId: string;
  label: string;
}

/** The level choice as the browser tests read it. */
export interface LevelChoiceSnapshot {
  open: boolean;
  levelIds: string[];
  cursor: number;
}

const PANEL_WIDTH = 760;
const PANEL_PADDING = 48;
const TITLE_HEIGHT = 80;
const ROW_HEIGHT = 110;
const HINT_HEIGHT = 48;
const ROW_FONT_SIZE = 40;
const DIM_ALPHA = 0.65;
const PANEL_ALPHA = 0.95;
const HIGHLIGHT_ALPHA = 0.6;

const TITLE = "Escolha a fase";
const HINT =
  "W/S ou setas: escolher     Enter ou Espaço: confirmar     Esc: fechar";

/**
 * The office computer's level choice, drawn as a Phaser layer on the UI
 * scene. It draws the rows and moves the cursor. The UI scene reads the keys
 * and reports a pick or a cancel to the Game scene.
 */
export class LevelChoiceMenu extends Phaser.GameObjects.Container {
  private options: LevelChoiceOption[] = [];
  private cursor = 0;
  private open = false;
  private rowTop = 0;
  private rows: Phaser.GameObjects.Text[] = [];
  private highlight: Phaser.GameObjects.Rectangle | null = null;

  constructor(scene: Phaser.Scene) {
    super(scene, 0, 0);
    this.setDepth(LayoutConfig.UI.DEPTHS.LEVEL_CHOICE);
    this.setVisible(false);
    scene.add.existing(this);
  }

  /** Whether the choice is up. An open choice takes the keys. */
  get isOpen(): boolean {
    return this.open;
  }

  show(options: LevelChoiceOption[], index: number): void {
    this.options = [...options];
    this.cursor = moveChoice(index, 0, this.options.length);
    this.open = true;
    this.build();
    this.setVisible(true);
    this.paint();
  }

  move(delta: number): void {
    if (!this.open) return;
    this.cursor = moveChoice(this.cursor, delta, this.options.length);
    this.paint();
  }

  /** Closes the choice and returns the level under the cursor. */
  pick(): string | null {
    if (!this.open) return null;
    const levelId = this.options[this.cursor]?.levelId ?? null;
    this.hide();
    return levelId;
  }

  /** Closes the choice without a pick. */
  hide(): void {
    this.open = false;
    this.options = [];
    this.setVisible(false);
  }

  snapshot(): LevelChoiceSnapshot {
    return {
      open: this.open,
      levelIds: this.options.map((option) => option.levelId),
      cursor: this.cursor,
    };
  }

  /** Builds the dim, the panel and one row per option, in draw order. */
  private build(): void {
    this.removeAll(true);
    this.rows = [];

    const { width, height } = this.scene.scale;
    const centerX = width / 2;
    const panelHeight =
      PANEL_PADDING * 2 +
      TITLE_HEIGHT +
      this.options.length * ROW_HEIGHT +
      HINT_HEIGHT;
    const panelTop = (height - panelHeight) / 2;
    this.rowTop = panelTop + PANEL_PADDING + TITLE_HEIGHT;

    this.add(
      new Phaser.GameObjects.Rectangle(
        this.scene,
        0,
        0,
        width,
        height,
        LayoutConfig.COLORS.BLACK_HEX,
        DIM_ALPHA,
      ).setOrigin(0, 0),
    );
    this.add(
      new Phaser.GameObjects.Rectangle(
        this.scene,
        centerX,
        panelTop + panelHeight / 2,
        PANEL_WIDTH,
        panelHeight,
        LayoutConfig.COLORS.STANDARD_BG,
        PANEL_ALPHA,
      ).setStrokeStyle(4, LayoutConfig.COLORS.BORDER_BROWN),
    );
    this.add(
      new Phaser.GameObjects.Text(
        this.scene,
        centerX,
        panelTop + PANEL_PADDING,
        TITLE,
        {
          fontFamily: LayoutConfig.FONTS.TITLE,
          fontSize: `${LayoutConfig.FONTS.SIZES.TITLE_LARGE}px`,
          color: LayoutConfig.COLORS.GOLD,
        },
      ).setOrigin(0.5, 0),
    );

    this.highlight = new Phaser.GameObjects.Rectangle(
      this.scene,
      centerX,
      this.rowTop,
      PANEL_WIDTH - PANEL_PADDING * 2,
      ROW_HEIGHT - 16,
      LayoutConfig.COLORS.GOLD_DARK_HEX,
      HIGHLIGHT_ALPHA,
    );
    this.add(this.highlight);

    this.options.forEach((option, row) => {
      const text = new Phaser.GameObjects.Text(
        this.scene,
        centerX,
        this.rowCenter(row),
        option.label,
        {
          fontFamily: LayoutConfig.FONTS.BODY,
          fontSize: `${ROW_FONT_SIZE}px`,
          color: LayoutConfig.COLORS.WHITE,
        },
      ).setOrigin(0.5);
      this.rows.push(text);
      this.add(text);
    });

    this.add(
      new Phaser.GameObjects.Text(
        this.scene,
        centerX,
        panelTop + panelHeight - PANEL_PADDING,
        HINT,
        {
          fontFamily: LayoutConfig.FONTS.BODY,
          fontSize: `${LayoutConfig.FONTS.SIZES.METADATA}px`,
          color: LayoutConfig.COLORS.DISABLED_GREY,
        },
      ).setOrigin(0.5, 1),
    );
  }

  /** Moves the highlight to the cursor row and colors the rows. */
  private paint(): void {
    this.rows.forEach((text, row) => {
      text.setColor(
        row === this.cursor
          ? LayoutConfig.COLORS.GOLD
          : LayoutConfig.COLORS.WHITE,
      );
    });
    if (this.highlight) this.highlight.setY(this.rowCenter(this.cursor));
  }

  private rowCenter(row: number): number {
    return this.rowTop + row * ROW_HEIGHT + ROW_HEIGHT / 2;
  }
}
