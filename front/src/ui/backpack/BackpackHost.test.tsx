import { act, fireEvent, render, screen, within } from "@testing-library/react";

import { EventBus } from "@/shared/events/event-bus";
import type { BackpackState } from "@/shared/events/game-events";
import { useGameUIStore } from "@/ui/state/game-ui-store";
import { BackpackHost } from "./BackpackHost";
import { SLOT_CENTERS, STAGE, TRASH } from "./backpackSlots";

// jsdom has no PointerEvent, and without one the drag events lose their
// coordinates.
if (!window.PointerEvent) {
  class PointerEventStub extends MouseEvent {
    readonly pointerId: number;
    constructor(type: string, init: PointerEventInit = {}) {
      super(type, init);
      this.pointerId = init.pointerId ?? 1;
    }
  }
  window.PointerEvent = PointerEventStub as unknown as typeof PointerEvent;
}

const recent = {
  id: "andar1_a",
  title: "Prioridades de religamento",
  date: "17/11, 21h40",
  theme: "Serviços essenciais",
  weight: 1,
  snippets: [
    { id: "andar1_a.hospital", label: "LISTA.txt", text: "Hospital Central" },
    { id: "andar1_a.shopping", text: "Shopping Norte" },
  ],
};
const old = {
  id: "andar1_b",
  title: "Prioridades de religamento",
  date: "03/2019",
  theme: "Serviços essenciais",
  weight: 1,
  snippets: [{ id: "andar1_b.centro", text: "1º Centro comercial Norte" }],
  source: "Plano de religamento, edição de 2019",
};
const campaign = {
  id: "andar1_c",
  title: "Campanha de clientes",
  date: "17/11, 22h05",
  theme: "Marketing",
  weight: 1,
  snippets: [],
};

function openWith(blocks: BackpackState["blocks"]) {
  const weight = blocks.reduce((sum, b) => sum + b.weight, 0);
  useGameUIStore.getState().setBackpack({ blocks, weight, capacity: 1 });
  useGameUIStore.getState().openBackpack();
}

function backpackEvents(emit: jest.SpyInstance) {
  return emit.mock.calls.filter(([event]) =>
    String(event).startsWith("backpack:"),
  );
}

function slot(index: number) {
  return within(screen.getByTestId(`backpack-slot-${index}`));
}

/** The stage drawn at its full size, from the page's top left corner. */
function placeStage() {
  jest
    .spyOn(screen.getByTestId("backpack-stage"), "getBoundingClientRect")
    .mockReturnValue({
      left: 0,
      top: 0,
      right: STAGE.width,
      bottom: STAGE.height,
      width: STAGE.width,
      height: STAGE.height,
      x: 0,
      y: 0,
      toJSON: () => ({}),
    });
}

/** Presses the block in `slotIndex`, moves the pointer and lets go. */
function dragFrom(slotIndex: number, to: { x: number; y: number }) {
  const from = SLOT_CENTERS[slotIndex];
  fireEvent.pointerDown(slot(slotIndex).getByRole("button"), {
    button: 0,
    clientX: from.x,
    clientY: from.y,
  });
  fireEvent.pointerMove(window, { clientX: to.x, clientY: to.y });
  fireEvent.pointerUp(window, { clientX: to.x, clientY: to.y });
}

describe("BackpackHost", () => {
  beforeEach(() => {
    // A drag swallows the click that follows it until a zero timeout runs,
    // which must not reach the next test.
    jest.useFakeTimers();
    act(() => {
      useGameUIStore.getState().closeBackpack();
      useGameUIStore.getState().setBackpack(null);
    });
  });

  afterEach(() => {
    jest.runOnlyPendingTimers();
    jest.useRealTimers();
    jest.restoreAllMocks();
  });

  it("renders nothing while the backpack is closed", () => {
    useGameUIStore.getState().setBackpack({
      blocks: [recent],
      weight: 1,
      capacity: 1,
    });
    const { container } = render(<BackpackHost />);
    expect(container).toBeEmptyDOMElement();
  });

  it("puts the blocks in the three spots, in the order collected", () => {
    openWith([old, campaign]);
    render(<BackpackHost />);

    expect(
      slot(0).getByRole("button", {
        name: "Prioridades de religamento, 03/2019, Serviços essenciais, peso 1",
      }),
    ).toBeInTheDocument();
    expect(
      slot(1).getByRole("button", {
        name: "Campanha de clientes, 17/11, 22h05, Marketing, peso 1",
      }),
    ).toBeInTheDocument();
    expect(
      slot(2).getByRole("button", { name: "Espaço vazio" }),
    ).toHaveTextContent("+");
  });

  it("shows three free spots when the backpack is empty", () => {
    openWith([]);
    render(<BackpackHost />);
    expect(
      screen.getAllByRole("button", { name: "Espaço vazio" }),
    ).toHaveLength(3);
    expect(screen.getByText(/A mochila está vazia/)).toBeInTheDocument();
  });

  it("shows the name and snippets of the chosen block, not its source", () => {
    openWith([old]);
    render(<BackpackHost />);

    const info = within(
      screen.getByRole("region", {
        name: "Trechos de Prioridades de religamento",
      }),
    );
    expect(info.getByRole("heading")).toHaveTextContent(
      "Prioridades de religamento",
    );
    expect(info.getByText("1º Centro comercial Norte")).toBeInTheDocument();
    expect(screen.queryByText(/Plano de religamento/)).not.toBeInTheDocument();
  });

  it("moves across the triangle with W, A, D and the arrows", () => {
    openWith([recent, old, campaign]);
    render(<BackpackHost />);
    expect(screen.getByText("Hospital Central")).toBeInTheDocument();
    expect(screen.getByText("LISTA.txt")).toBeInTheDocument();

    fireEvent.keyDown(window, { key: "a" });
    expect(screen.getByText("1º Centro comercial Norte")).toBeInTheDocument();

    fireEvent.keyDown(window, { key: "ArrowRight" });
    expect(
      screen.getByText("Este bloco não tem trechos para ler."),
    ).toBeInTheDocument();

    fireEvent.keyDown(window, { key: "w" });
    expect(screen.getByText("Hospital Central")).toBeInTheDocument();
  });

  it("shows the block under the mouse", () => {
    openWith([recent, old]);
    render(<BackpackHost />);

    fireEvent.pointerEnter(screen.getByTestId("backpack-slot-1"));
    expect(screen.getByText("1º Centro comercial Norte")).toBeInTheDocument();
  });

  it("tells how to collect on a free spot, where ENTER does nothing", () => {
    openWith([recent]);
    render(<BackpackHost />);
    const emit = jest.spyOn(EventBus, "emit");

    fireEvent.keyDown(window, { key: "d" });
    expect(screen.getByText(/Espaço livre/)).toBeInTheDocument();
    fireEvent.keyDown(window, { key: "Enter" });
    expect(backpackEvents(emit)).toEqual([]);
  });

  it("drops the chosen block on ENTER, once per press", () => {
    openWith([recent, old]);
    render(<BackpackHost />);
    const emit = jest.spyOn(EventBus, "emit");

    fireEvent.keyDown(window, { key: "a" });
    fireEvent.keyDown(window, { key: "Enter" });
    fireEvent.keyDown(window, { key: "Enter", repeat: true });

    expect(backpackEvents(emit)).toEqual([
      ["backpack:drop", { blockId: "andar1_b" }],
    ]);
  });

  it("leaves the spot of a dropped block free and keeps the others", () => {
    openWith([recent, old]);
    render(<BackpackHost />);

    act(() => openWith([old]));
    expect(
      slot(0).getByRole("button", { name: "Espaço vazio" }),
    ).toBeInTheDocument();
    expect(
      slot(1).getByRole("button", {
        name: /^Prioridades de religamento, 03\/2019/,
      }),
    ).toBeInTheDocument();
  });

  it("keeps every block in its spot when the backpack opens again", () => {
    openWith([recent, old, campaign]);
    render(<BackpackHost />);

    act(() => openWith([old, campaign]));
    fireEvent.keyDown(window, { key: "Tab" });
    act(() => useGameUIStore.getState().openBackpack());

    expect(
      slot(0).getByRole("button", { name: "Espaço vazio" }),
    ).toBeInTheDocument();
    expect(
      slot(1).getByRole("button", { name: /^Prioridades de religamento/ }),
    ).toBeInTheDocument();
    expect(
      slot(2).getByRole("button", { name: /^Campanha de clientes/ }),
    ).toBeInTheDocument();
  });

  it("drops a block dragged off the triangle", () => {
    openWith([recent, old]);
    render(<BackpackHost />);
    placeStage();
    const emit = jest.spyOn(EventBus, "emit");

    dragFrom(1, { x: 30, y: 30 });
    // The click the browser sends after a drag lands on the backdrop.
    fireEvent.click(screen.getByRole("dialog", { name: "Mochila" }));

    expect(backpackEvents(emit)).toEqual([
      ["backpack:drop", { blockId: "andar1_b" }],
    ]);
    expect(useGameUIStore.getState().backpackOpen).toBe(true);
  });

  it("keeps a block let go on the triangle", () => {
    openWith([recent]);
    render(<BackpackHost />);
    placeStage();
    const emit = jest.spyOn(EventBus, "emit");

    dragFrom(0, { x: STAGE.width / 2, y: 200 });

    expect(backpackEvents(emit)).toEqual([]);
  });

  it("drops a block let go on the bin", () => {
    openWith([recent, old]);
    render(<BackpackHost />);
    placeStage();
    const emit = jest.spyOn(EventBus, "emit");

    dragFrom(0, TRASH);

    expect(backpackEvents(emit)).toEqual([
      ["backpack:drop", { blockId: "andar1_a" }],
    ]);
  });

  it("draws the held block outside the blurred backdrop", () => {
    openWith([recent]);
    render(<BackpackHost />);
    placeStage();

    const from = SLOT_CENTERS[0];
    fireEvent.pointerDown(slot(0).getByRole("button"), {
      button: 0,
      clientX: from.x,
      clientY: from.y,
    });
    fireEvent.pointerMove(window, { clientX: 30, clientY: 30 });

    // A blur makes its element the box a fixed one is placed in, which
    // moved the block away from the pointer outside full screen.
    expect(
      screen.getByRole("dialog", { name: "Mochila" }),
    ).not.toContainElement(screen.getByTestId("backpack-held"));
    fireEvent.pointerUp(window, { clientX: 30, clientY: 30 });
  });

  it("only chooses a block pressed without moving", () => {
    openWith([recent, old]);
    render(<BackpackHost />);
    placeStage();
    const emit = jest.spyOn(EventBus, "emit");

    dragFrom(1, SLOT_CENTERS[1]);

    expect(backpackEvents(emit)).toEqual([]);
    expect(screen.getByText("1º Centro comercial Norte")).toBeInTheDocument();
  });

  it("closes on TAB, ESC, the close button and a click around it", () => {
    openWith([recent]);
    render(<BackpackHost />);
    const emit = jest.spyOn(EventBus, "emit");

    fireEvent.keyDown(window, { key: "Tab" });
    expect(useGameUIStore.getState().backpackOpen).toBe(false);
    expect(backpackEvents(emit)).toEqual([["backpack:close", undefined]]);

    act(() => useGameUIStore.getState().openBackpack());
    fireEvent.keyDown(window, { key: "Escape" });
    expect(useGameUIStore.getState().backpackOpen).toBe(false);

    act(() => useGameUIStore.getState().openBackpack());
    fireEvent.click(screen.getByRole("button", { name: "Fechar mochila" }));
    expect(useGameUIStore.getState().backpackOpen).toBe(false);

    act(() => useGameUIStore.getState().openBackpack());
    fireEvent.click(screen.getByRole("dialog", { name: "Mochila" }));
    expect(useGameUIStore.getState().backpackOpen).toBe(false);
  });
});
