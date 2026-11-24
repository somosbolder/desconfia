import type * as Phaser from "phaser";

import {
  AI_TOKEN_SHEET,
  AI_TOKEN_GATE_LABEL as LABEL,
} from "../constants/AiTokenConfig";
import { gateLabelText } from "../systems/aiTokens";
import { afterFontLoads } from "../utils/webFont";

/**
 * The sign over an elevator that asks for AI tokens: the coin, then
 * `x c/r`, with `c` the tokens collected and `r` the ones the elevator asks.
 * Amber while tokens are missing. With enough of them it turns green and a
 * check shows, so the shape changes too, not only the color. It is a
 * container, which the scene's lights never dim.
 */
export class TokenGateLabel {
  private readonly container: Phaser.GameObjects.Container;
  private readonly bg: Phaser.GameObjects.Rectangle;
  private readonly icon: Phaser.GameObjects.Image;
  private readonly text: Phaser.GameObjects.Text;
  private readonly check: Phaser.GameObjects.Graphics;
  private readonly required: number;
  private collected = 0;
  private destroyed = false;

  /** `bottomY` is the elevator's top: the sign stands a gap above it. */
  constructor(
    scene: Phaser.Scene,
    x: number,
    bottomY: number,
    required: number,
  ) {
    this.required = required;
    this.bg = scene.add
      .rectangle(0, 0, 1, 1, LABEL.BG_COLOR, LABEL.BG_ALPHA)
      .setOrigin(0.5, 1);
    this.icon = scene.add
      .image(0, 0, AI_TOKEN_SHEET.key, 0)
      .setScale(LABEL.ICON_SCALE)
      .setOrigin(0, 0.5);
    this.text = scene.add
      .text(0, 0, "", {
        fontFamily: LABEL.FONT_FAMILY,
        fontSize: `${LABEL.FONT_SIZE}px`,
        fontStyle: LABEL.FONT_WEIGHT,
      })
      .setOrigin(0, 0.5);
    this.check = scene.add.graphics();
    this.container = scene.add
      .container(x, bottomY - LABEL.GAP, [
        this.bg,
        this.icon,
        this.text,
        this.check,
      ])
      .setDepth(LABEL.DEPTH);

    this.render();
    afterFontLoads(
      `${LABEL.FONT_WEIGHT} ${LABEL.FONT_SIZE}px ${LABEL.FONT_FAMILY}`,
      () => {
        if (this.destroyed) return;
        // The string did not change, so only a redraw picks the font up.
        this.text.updateText();
        this.layout();
      },
    );
  }

  /** Shows how many tokens the player collected so far. */
  setCollected(collected: number) {
    if (collected === this.collected) return;
    this.collected = collected;
    this.render();
  }

  destroy() {
    this.destroyed = true;
    this.container.destroy();
  }

  private get met(): boolean {
    return this.collected >= this.required;
  }

  private render() {
    const color = this.met ? LABEL.MET_COLOR : LABEL.SHORT_COLOR;
    const colorHex = this.met ? LABEL.MET_COLOR_HEX : LABEL.SHORT_COLOR_HEX;
    this.text.setText(gateLabelText(this.collected, this.required));
    this.text.setColor(color);
    this.bg.setStrokeStyle(LABEL.BORDER, colorHex, 1);
    this.drawCheck(colorHex);
    this.check.setVisible(this.met);
    this.layout();
  }

  /** A check mark, since the pixel font may lack the glyph. */
  private drawCheck(colorHex: number) {
    const size = LABEL.CHECK_SIZE;
    this.check.clear();
    this.check.lineStyle(LABEL.CHECK_THICKNESS, colorHex, 1);
    this.check.beginPath();
    this.check.moveTo(0, size * 0.55);
    this.check.lineTo(size * 0.38, size * 0.9);
    this.check.lineTo(size, size * 0.1);
    this.check.strokePath();
  }

  /**
   * Lays the coin, the text and the check side by side, centered over the
   * container's origin, which is the sign's bottom center.
   */
  private layout() {
    const iconWidth = this.icon.displayWidth;
    const checkWidth = this.met ? LABEL.SPACING + LABEL.CHECK_SIZE : 0;
    const width =
      LABEL.PADDING_X * 2 +
      iconWidth +
      LABEL.SPACING +
      this.text.width +
      checkWidth;
    const height =
      LABEL.PADDING_Y * 2 + Math.max(this.icon.displayHeight, this.text.height);
    const middle = -height / 2;
    const left = -width / 2 + LABEL.PADDING_X;

    this.bg.setSize(width, height);
    this.icon.setPosition(left, middle);
    this.text.setPosition(left + iconWidth + LABEL.SPACING, middle);
    this.check.setPosition(
      this.text.x + this.text.width + LABEL.SPACING,
      middle - LABEL.CHECK_SIZE / 2,
    );
  }
}
