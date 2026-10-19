import { type HintTarget, nearestHintTarget } from "./HintKeySystem";

function target(overrides: Partial<HintTarget>): HintTarget {
  return {
    x: 0,
    y: 0,
    interactionY: 0,
    displayHeight: 10,
    active: true,
    interactionDistance: 100,
    ...overrides,
  };
}

describe("nearestHintTarget", () => {
  it("picks the closest active target within its reach", () => {
    const near = target({ x: 50 });
    const far = target({ x: 90 });
    expect(nearestHintTarget([far, near], 0, 0)).toBe(near);
  });

  it("skips inactive targets and targets out of their own reach", () => {
    const off = target({ x: 10, active: false });
    const short = target({ x: 60, interactionDistance: 50 });
    expect(nearestHintTarget([off, short], 0, 0)).toBeNull();
  });

  it("measures from the feet to the interaction point", () => {
    const high = target({ x: 0, y: -500, interactionY: 0 });
    expect(nearestHintTarget([high], 0, 0)).toBe(high);
  });

  it("lets only the targets made for carrying answer while carrying", () => {
    const plain = target({ x: 10 });
    const socket = target({ x: 80, whileCarrying: true });
    expect(nearestHintTarget([plain, socket], 0, 0, true)).toBe(socket);
    expect(nearestHintTarget([plain, socket], 0, 0, false)).toBe(plain);
  });

  it("shows nothing while carrying when no socket is in reach", () => {
    expect(nearestHintTarget([target({ x: 10 })], 0, 0, true)).toBeNull();
  });
});
