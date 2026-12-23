import * as Phaser from "phaser";
import { LayoutConfig } from "../constants/LayoutConfig";
import { moveChoice } from "../systems/levelTransition";
import { afterFontLoads } from "../utils/webFont";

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

/** A box in game pixels. */
export interface LevelChoiceRect {
  x: number;
  y: number;
  width: number;
  height: number;
}

/** The game size and the boxes of the rows, for the browser tests. */
export interface LevelChoiceLayout {
  width: number;
  height: number;
  rows: LevelChoiceRect[];
}

/** What a pick or a cancel does, whether it came from the mouse or the keys. */
export interface LevelChoiceHandlers {
  onPick(levelId: string): void;
  onCancel(): void;
}

// The Sof-IA terminal's palette (ui/terminal/terminalTokens.ts), as hex.
const PALETTE = {
  dim: 0x030713,
  panel: 0x060d1c,
  card: 0x101a2f,
  primary: 0x2663eb,
  accent: 0x32d3ee,
  electric: 0x32bcf7,
  foreground: 0xf8fafc,
  muted: 0x94a3b8,
} as const;

// The React layer's fonts: the terminal's pixel, sans and mono stacks.
const FONT = {
  title: { family: '"Press Start 2P", monospace', size: 16 },
  row: { family: '"Pixelify Sans", monospace', size: 30 },
  hint: { family: '"Sora", sans-serif', size: 16 },
} as const;

const PANEL_WIDTH = 760;
const PANEL_PADDING = 40;
const TITLE_HEIGHT = 40;
const ROW_HEIGHT = 96;
const ROW_GAP = 12;
const ROW_INSET = 32;
const LABEL_INSET = 36;
const MARKER_WIDTH = 6;
const HINT_HEIGHT = 32;
const SHADOW_OFFSET = 6;
const DIM_ALPHA = 0.7;
const PANEL_ALPHA = 0.96;
const BORDER_ALPHA = 0.35;
const DIVIDER_ALPHA = 0.2;
const SHADOW_ALPHA = 0.55;
const ROW_ALPHA = 0.85;
const ROW_ACTIVE_ALPHA = 0.3;

const TITLE = "ESCOLHA A FASE";
const HINT =
  "Clique ou W/S e setas: escolher     Enter ou Espaço: confirmar     Esc: fechar";

function css(color: number): string {
  return `#${color.toString(16).padStart(6, "0")}`;
}

function fontCss(font: { family: string; size: number }): string {
  return `${font.size}px ${font.family}`;
}

/**
 * Makes a box take presses. A press runs `handler`, and it stops at this box,
 * so the boxes under it, the dim and the world, do not get it.
 */
function onPress(
  box: Phaser.GameObjects.Rectangle,
  handler?: () => void,
): void {
  box.on(
    "pointerdown",
    (
      _pointer: Phaser.Input.Pointer,
      _x: number,
      _y: number,
      event: Phaser.Types.Input.EventData,
    ) => {
      event.stopPropagation();
      handler?.();
    },
  );
}

/**
 * The office computer's level choice, drawn as a Phaser layer on the UI
 * scene. It draws the rows, moves the cursor with the keys or the mouse, and
 * reports a pick or a cancel through its handlers. A click on a row picks it,
 * a click outside the panel cancels.
 */
export class LevelChoiceMenu extends Phaser.GameObjects.Container {
  private options: LevelChoiceOption[] = [];
  private cursor = 0;
  private open = false;
  private rowTop = 0;
  private texts: Phaser.GameObjects.Text[] = [];
  private rowBoxes: Phaser.GameObjects.Rectangle[] = [];
  private rowLabels: Phaser.GameObjects.Text[] = [];
  private rowRects: LevelChoiceRect[] = [];
  private marker: Phaser.GameObjects.Rectangle | null = null;
  private size = { width: 0, height: 0 };
  private readonly handlers: LevelChoiceHandlers;

  constructor(scene: Phaser.Scene, handlers: LevelChoiceHandlers) {
    super(scene, 0, 0);
    this.handlers = handlers;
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
    for (const font of Object.values(FONT)) {
      afterFontLoads(fontCss(font), () => this.refreshText());
    }
  }

  move(delta: number): void {
    if (!this.open) return;
    this.cursor = moveChoice(this.cursor, delta, this.options.length);
    this.paint();
  }

  /** Picks the row under the cursor, from the keys. */
  confirm(): void {
    if (!this.open) return;
    const levelId = this.options[this.cursor]?.levelId ?? null;
    this.hide();
    if (levelId) this.handlers.onPick(levelId);
  }

  /** Closes the choice without a pick, from the keys or a click outside. */
  cancel(): void {
    if (!this.open) return;
    this.hide();
    this.handlers.onCancel();
  }

  /** Closes the choice without a pick and without telling the handlers. */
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

  layout(): LevelChoiceLayout {
    return {
      width: this.size.width,
      height: this.size.height,
      rows: this.rowRects.map((rect) => ({ ...rect })),
    };
  }

  /** Builds the dim, the panel and one row per option, in draw order. */
  private build(): void {
    this.removeAll(true);
    this.texts = [];
    this.rowBoxes = [];
    this.rowLabels = [];
    this.rowRects = [];
    this.marker = null;

    const { width, height } = this.scene.scale;
    this.size = { width, height };
    const centerX = width / 2;
    const panelHeight =
      PANEL_PADDING * 2 +
      TITLE_HEIGHT +
      this.options.length * ROW_HEIGHT +
      HINT_HEIGHT;
    const panelTop = (height - panelHeight) / 2;
    const panelCenterY = panelTop + panelHeight / 2;
    const rowWidth = PANEL_WIDTH - ROW_INSET * 2;
    const rowBoxHeight = ROW_HEIGHT - ROW_GAP;
    this.rowTop = panelTop + PANEL_PADDING + TITLE_HEIGHT;

    // A click on the dim, outside the panel, cancels the choice.
    const dim = this.box(
      centerX,
      height / 2,
      width,
      height,
      PALETTE.dim,
      DIM_ALPHA,
    );
    dim.setInteractive();
    onPress(dim, () => this.cancel());
    this.box(
      centerX + SHADOW_OFFSET,
      panelCenterY + SHADOW_OFFSET,
      PANEL_WIDTH,
      panelHeight,
      PALETTE.primary,
      SHADOW_ALPHA,
    );
    // The panel takes the presses inside it, so the dim does not get them.
    const panel = this.box(
      centerX,
      panelCenterY,
      PANEL_WIDTH,
      panelHeight,
      PALETTE.panel,
      PANEL_ALPHA,
    );
    panel.setStrokeStyle(2, PALETTE.electric, BORDER_ALPHA);
    panel.setInteractive();
    onPress(panel);

    this.text(
      TITLE,
      centerX,
      panelTop + PANEL_PADDING,
      FONT.title,
      PALETTE.accent,
      0.5,
      0,
    );
    this.box(
      centerX,
      this.rowTop - 6,
      rowWidth,
      2,
      PALETTE.electric,
      DIVIDER_ALPHA,
    );

    this.options.forEach((option, row) => {
      const y = this.rowCenter(row);
      const box = this.box(
        centerX,
        y,
        rowWidth,
        rowBoxHeight,
        PALETTE.card,
        ROW_ALPHA,
      );
      box.setInteractive({ useHandCursor: true });
      box.on("pointerover", () => this.focusRow(row));
      onPress(box, () => this.pickRow(row));
      this.rowBoxes.push(box);
      this.rowRects.push({
        x: centerX - rowWidth / 2,
        y: y - rowBoxHeight / 2,
        width: rowWidth,
        height: rowBoxHeight,
      });
      this.rowLabels.push(
        this.text(
          option.label,
          centerX - rowWidth / 2 + LABEL_INSET,
          y,
          FONT.row,
          PALETTE.muted,
          0,
          0.5,
        ),
      );
    });

    this.marker = this.box(
      centerX - rowWidth / 2 + MARKER_WIDTH / 2,
      this.rowCenter(0),
      MARKER_WIDTH,
      rowBoxHeight,
      PALETTE.accent,
      1,
    );

    this.text(
      HINT,
      centerX,
      panelTop + panelHeight - PANEL_PADDING,
      FONT.hint,
      PALETTE.muted,
      0.5,
      1,
    );
  }

  /** Puts the cursor on the row and picks it, from a click. */
  private pickRow(row: number): void {
    this.cursor = row;
    this.confirm();
  }

  /** Puts the cursor on the row the mouse is over. */
  private focusRow(row: number): void {
    if (!this.open || this.cursor === row) return;
    this.cursor = row;
    this.paint();
  }

  /** Moves the marker to the cursor row and colors the rows. */
  private paint(): void {
    this.rowBoxes.forEach((box, row) => {
      const active = row === this.cursor;
      box.setFillStyle(
        active ? PALETTE.primary : PALETTE.card,
        active ? ROW_ACTIVE_ALPHA : ROW_ALPHA,
      );
    });
    this.rowLabels.forEach((text, row) => {
      text.setColor(
        css(row === this.cursor ? PALETTE.foreground : PALETTE.muted),
      );
    });
    if (this.marker) this.marker.setY(this.rowCenter(this.cursor));
  }

  /** Measures the text again once its web font is in the browser. */
  private refreshText(): void {
    if (!this.open) return;
    for (const text of this.texts) text.updateText();
  }

  private box(
    x: number,
    y: number,
    width: number,
    height: number,
    color: number,
    alpha: number,
  ): Phaser.GameObjects.Rectangle {
    const box = new Phaser.GameObjects.Rectangle(
      this.scene,
      x,
      y,
      width,
      height,
      color,
      alpha,
    );
    this.add(box);
    return box;
  }

  private text(
    content: string,
    x: number,
    y: number,
    font: { family: string; size: number },
    color: number,
    originX: number,
    originY: number,
  ): Phaser.GameObjects.Text {
    const text = new Phaser.GameObjects.Text(this.scene, x, y, content, {
      fontFamily: font.family,
      fontSize: `${font.size}px`,
      color: css(color),
    }).setOrigin(originX, originY);
    this.add(text);
    this.texts.push(text);
    return text;
  }

  private rowCenter(row: number): number {
    return this.rowTop + row * ROW_HEIGHT + ROW_HEIGHT / 2;
  }
}
