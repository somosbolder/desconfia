import { act, fireEvent, render, screen } from "@testing-library/react";

import { EventBus } from "@/shared/events/event-bus";
import type { BackpackState } from "@/shared/events/game-events";
import { useGameUIStore } from "@/ui/state/game-ui-store";

import { BackpackHost } from "./BackpackHost";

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

describe("BackpackHost", () => {
  beforeEach(() => {
    act(() => {
      useGameUIStore.getState().closeBackpack();
      useGameUIStore.getState().setBackpack(null);
    });
  });

  afterEach(() => jest.restoreAllMocks());

  it("renders nothing while the backpack is closed", () => {
    useGameUIStore.getState().setBackpack({
      blocks: [recent],
      weight: 1,
      capacity: 1,
    });
    const { container } = render(<BackpackHost />);
    expect(container).toBeEmptyDOMElement();
  });

  it("shows every block as a square with its label and weight", () => {
    openWith([old, campaign]);
    render(<BackpackHost />);

    expect(
      screen.getByRole("button", {
        name: "Prioridades de religamento, 03/2019, Serviços essenciais, peso 1",
      }),
    ).toBeInTheDocument();
    expect(
      screen.getByRole("button", {
        name: "Campanha de clientes, 17/11, 22h05, Marketing, peso 1",
      }),
    ).toBeInTheDocument();
  });

  it("shows the free room of the backpack as empty squares", () => {
    openWith([]);
    render(<BackpackHost />);
    expect(screen.getAllByLabelText("Espaço vazio")).toHaveLength(1);

    act(() => openWith([recent]));
    expect(screen.queryByLabelText("Espaço vazio")).not.toBeInTheDocument();
  });

  it("says in words when the load is over the capacity", () => {
    openWith([old, campaign]);
    render(<BackpackHost />);
    expect(screen.getByTestId("backpack-load")).toHaveTextContent(
      "CARGA 2/1 · SALTO REDUZIDO",
    );

    act(() => openWith([recent]));
    expect(screen.getByTestId("backpack-load")).toHaveTextContent(
      /^CARGA 1\/1$/,
    );
  });

  it("shows the snippets and source of the chosen block, moved with A and D", () => {
    openWith([recent, old]);
    render(<BackpackHost />);
    expect(screen.getByText("Hospital Central")).toBeInTheDocument();
    expect(screen.getByText("LISTA.txt")).toBeInTheDocument();

    fireEvent.keyDown(window, { key: "d" });
    expect(screen.getByText("1º Centro comercial Norte")).toBeInTheDocument();
    expect(
      screen.getByText("Fonte: Plano de religamento, edição de 2019"),
    ).toBeInTheDocument();

    fireEvent.keyDown(window, { key: "ArrowLeft" });
    expect(screen.getByText("Hospital Central")).toBeInTheDocument();
  });

  it("moves a whole row with W and S", () => {
    openWith([
      recent,
      old,
      campaign,
      {
        ...campaign,
        id: "x",
        title: "Quarto bloco",
        snippets: [{ id: "x.linha", text: "Linha X" }],
      },
    ]);
    render(<BackpackHost />);

    fireEvent.keyDown(window, { key: "s" });
    expect(screen.getByText("Linha X")).toBeInTheDocument();
    fireEvent.keyDown(window, { key: "ArrowUp" });
    expect(screen.getByText("Hospital Central")).toBeInTheDocument();
  });

  it("says when a block has no snippets", () => {
    openWith([campaign]);
    render(<BackpackHost />);
    expect(
      screen.getByText("Este bloco não tem trechos para ler."),
    ).toBeInTheDocument();
  });

  it("drops the chosen block on ENTER, once per press", () => {
    openWith([recent, old]);
    render(<BackpackHost />);
    const emit = jest.spyOn(EventBus, "emit");

    fireEvent.keyDown(window, { key: "d" });
    fireEvent.keyDown(window, { key: "Enter" });
    fireEvent.keyDown(window, { key: "Enter", repeat: true });

    expect(backpackEvents(emit)).toEqual([
      ["backpack:drop", { blockId: "andar1_b" }],
    ]);
  });

  it("keeps the choice on a block that is left after a drop", () => {
    openWith([recent, old]);
    render(<BackpackHost />);
    fireEvent.keyDown(window, { key: "d" });

    act(() => openWith([recent]));
    const emit = jest.spyOn(EventBus, "emit");
    fireEvent.keyDown(window, { key: " " });
    expect(backpackEvents(emit)).toEqual([
      ["backpack:drop", { blockId: "andar1_a" }],
    ]);
  });

  it("closes on TAB and on ESC, and tells the game", () => {
    openWith([recent]);
    render(<BackpackHost />);
    const emit = jest.spyOn(EventBus, "emit");

    fireEvent.keyDown(window, { key: "Tab" });
    expect(useGameUIStore.getState().backpackOpen).toBe(false);
    expect(backpackEvents(emit)).toEqual([["backpack:close", undefined]]);

    act(() => useGameUIStore.getState().openBackpack());
    fireEvent.keyDown(window, { key: "Escape" });
    expect(useGameUIStore.getState().backpackOpen).toBe(false);
  });

  it("tells how to collect when the backpack is empty", () => {
    openWith([]);
    render(<BackpackHost />);
    expect(screen.getByText(/A mochila está vazia/)).toBeInTheDocument();

    const emit = jest.spyOn(EventBus, "emit");
    fireEvent.keyDown(window, { key: "Enter" });
    expect(backpackEvents(emit)).toEqual([]);
  });
});
