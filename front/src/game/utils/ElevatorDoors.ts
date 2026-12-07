/**
 * Pixel work behind the elevator's doors layer. Each frame of the elevator
 * sheet draws the casing, the doors and the cabin behind them. The game draws
 * the open cabin behind Marli and the doors in front of her, so a copy of the
 * sheet needs each frame's open gap cleared.
 */

/** A horizontal strip of equally wide RGBA frames. */
export interface StripLayout {
  width: number;
  height: number;
  frameWidth: number;
  /** Frame with the doors shut. */
  closedFrame: number;
  /** Frame with the doors fully open. */
  openFrame: number;
}

/** Inclusive box in frame pixels. */
export interface PixelBox {
  left: number;
  right: number;
  top: number;
  bottom: number;
}

function offset(
  layout: StripLayout,
  frame: number,
  x: number,
  y: number,
): number {
  return (y * layout.width + frame * layout.frameWidth + x) * 4;
}

function samePixel(data: Uint8ClampedArray, a: number, b: number): boolean {
  return (
    data[a] === data[b] &&
    data[a + 1] === data[b + 1] &&
    data[a + 2] === data[b + 2] &&
    data[a + 3] === data[b + 3]
  );
}

/** Whether the frame shows the open cabin at this pixel. */
function showsCabin(
  data: Uint8ClampedArray,
  layout: StripLayout,
  frame: number,
  x: number,
  y: number,
): boolean {
  return samePixel(
    data,
    offset(layout, frame, x, y),
    offset(layout, layout.openFrame, x, y),
  );
}

/**
 * The doorway: the box around every pixel that differs between the shut and
 * the open frame. Null when the two frames match.
 */
export function doorwayBox(
  data: Uint8ClampedArray,
  layout: StripLayout,
): PixelBox | null {
  let box: PixelBox | null = null;
  for (let y = 0; y < layout.height; y++) {
    for (let x = 0; x < layout.frameWidth; x++) {
      if (showsCabin(data, layout, layout.closedFrame, x, y)) continue;
      if (!box) {
        box = { left: x, right: x, top: y, bottom: y };
        continue;
      }
      box.left = Math.min(box.left, x);
      box.right = Math.max(box.right, x);
      box.bottom = y;
    }
  }
  return box;
}

/**
 * Makes the open gap of every frame transparent. On each doorway row, the gap
 * is the run of pixels that already show the open cabin and hold the
 * doorway's middle. A door pixel away from that run stays opaque, even when
 * it matches the cabin. The open frame keeps only its casing.
 */
export function clearOpenDoorway(
  data: Uint8ClampedArray,
  layout: StripLayout,
): void {
  const box = doorwayBox(data, layout);
  if (!box) return;

  // Read from an untouched copy: clearing the open frame changes the pixels
  // every other frame is compared with.
  const source = data.slice();
  const middleLeft = Math.floor((box.left + box.right) / 2);
  const middleRight = Math.ceil((box.left + box.right) / 2);
  const frames = Math.floor(layout.width / layout.frameWidth);

  for (let frame = 0; frame < frames; frame++) {
    for (let y = box.top; y <= box.bottom; y++) {
      if (
        !showsCabin(source, layout, frame, middleLeft, y) ||
        !showsCabin(source, layout, frame, middleRight, y)
      ) {
        continue;
      }
      let left = middleLeft;
      let right = middleRight;
      while (
        left > box.left &&
        showsCabin(source, layout, frame, left - 1, y)
      ) {
        left -= 1;
      }
      while (
        right < box.right &&
        showsCabin(source, layout, frame, right + 1, y)
      ) {
        right += 1;
      }
      for (let x = left; x <= right; x++) {
        data[offset(layout, frame, x, y) + 3] = 0;
      }
    }
  }
}
