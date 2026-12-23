import { act, fireEvent, render, screen } from "@testing-library/react";

import type { BackpackBlock } from "@/shared/events/game-events";
import type { BlockPuzzleBase } from "@/shared/repairs/blockPuzzle";
import { useGameUIStore } from "@/ui/state/game-ui-store";

import { RepairModal } from "../RepairModal";
import { BlockPuzzlePanel } from "./BlockPuzzlePanel";
import { piecesIn } from "./board";
import { hasPiece } from "./content";
import { type Board, useBlockBoard } from "./useBlockBoard";

const INSTANCE = "PH_1";
const RUN_MS = 500;

const content: BlockPuzzleBase & {
  pieces: Record<string, { feedback?: string }>;
} = {
  terminal: "Terminal de Teste",
  title: "Testar o painel",
  instructions: "Coloque os trechos certos.",
  hint: "Dica do teste.",
  help: { description: "Ajuda do teste.", items: ["Um item."] },
  controls: "[ENTER] colocar",
  blocks: ["A", "B", "C"],
  answer: "A",
  labels: {
    blocks: "Blocos inseridos",
    emptySlot: "Espaço vazio do terminal",
    noBlocks: "Sem contexto, eu só adivinho.",
    foreignBlock: "Bloco de outro andar.",
    confirm: "CONFIRMA",
    confirmDisabledHint: "Coloque um trecho.",
    conclude: "CONCLUIR",
  },
  success: { title: "Tudo certo", body: "Os trechos encaixaram." },
  pieces: {
    "A.1": {},
    "A.2": {},
    "B.1": { feedback: "B.1 não responde ao pedido." },
    "B.2": { feedback: "B.2 não responde ao pedido." },
  },
};

function block(id: string, texts: string[]): BackpackBlock {
  return {
    id,
    title: `Bloco ${id}`,
    date: "17/11, 12h00",
    theme: "Teste",
    weight: 1,
    snippets: texts.map((text, i) => ({ id: `${id}.${i + 1}`, text })),
  };
}

const A = block("A", ["Primeiro trecho de A", "Segundo trecho de A"]);
const B = block("B", ["Primeiro trecho de B", "Segundo trecho de B"]);
const Z = block("Z", ["Trecho de outro andar"]);

function FakeArea({ board, tray }: { board: Board; tray: boolean }) {
  if (tray) {
    return (
      <ul data-testid="tray">
        {piecesIn(board.placement, "tray").map((id) => (
          <li key={id}>{id}</li>
        ))}
      </ul>
    );
  }
  return (
    <>
      {["s1", "s2"].map((t) => (
        <button
          key={t}
          type="button"
          data-testid={`target-${t}`}
          data-cursor={board.cursor === `target:${t}` ? "yes" : "no"}
          onClick={() => board.click(`target:${t}`)}
        >
          {t}: {piecesIn(board.placement, t).join(",")}
        </button>
      ))}
    </>
  );
}

function FakeRepair({
  blocks,
  tray = true,
  authorize = false,
  onAttempt,
  onFail,
  onSolved,
}: {
  blocks: BackpackBlock[];
  tray?: boolean;
  authorize?: boolean;
  onAttempt: jest.Mock;
  onFail: jest.Mock;
  onSolved: jest.Mock;
}) {
  const board = useBlockBoard({
    instanceId: INSTANCE,
    blocks,
    knows: (id) => hasPiece(content.pieces, id),
    targets: tray
      ? {
          ids: ["tray"],
          capacity: Number.POSITIVE_INFINITY,
          route: () => "tray",
        }
      : { ids: ["s1", "s2"], capacity: 1 },
    areaCells: (placement) =>
      tray
        ? piecesIn(placement, "tray").map((id) => `placed:${id}` as const)
        : ["target:s1", "target:s2"],
    canConfirm: (placement) => placement.length > 0,
    check: (placement) => {
      const placed = placement.map((p) => p.piece);
      const wrong = placed.filter((id) => !id.startsWith("A."));
      return {
        correct: wrong.length === 0 && placed.length === 2,
        wrongCount: wrong.length,
        wrong,
      };
    },
    runMs: () => RUN_MS,
    onAttempt,
    authorize,
    onFail,
    onSolved,
  });
  return (
    <BlockPuzzlePanel
      content={content}
      board={board}
      aiLabel="Sof-IA · Assistente"
      renderAid={() => null}
      aidPlacement="start"
      areaLabel="Área do teste"
      area={<FakeArea board={board} tray={tray} />}
      failure={{ title: "Ainda não", body: "Algo sobrou." }}
      feedbackOf={(id) => content.pieces[id]?.feedback}
    />
  );
}

function renderPanel(blocks: BackpackBlock[], tray = true, authorize = false) {
  const props = {
    onAttempt: jest.fn(),
    onFail: jest.fn(),
    onSolved: jest.fn(),
  };
  const view = render(
    <RepairModal label="Terminal" closeLabel="Fechar" onClose={jest.fn()}>
      <FakeRepair
        blocks={blocks}
        tray={tray}
        authorize={authorize}
        {...props}
      />
    </RepairModal>,
  );
  return { ...props, ...view };
}

const key = (k: string) => fireEvent.keyDown(window, { key: k });
const confirmButton = () =>
  screen.getByRole("button", { name: /CONFIRMA|CONCLUIR/ });
const tray = () => screen.getByTestId("tray");

describe("BlockPuzzlePanel", () => {
  beforeEach(() => {
    jest.useFakeTimers();
    useGameUIStore.getState().resetRepairs();
  });

  afterEach(() => {
    jest.useRealTimers();
  });

  it("asks for context when no block is inserted, with CONFIRMA off", () => {
    renderPanel([]);

    expect(
      screen.getByText("Sem contexto, eu só adivinho."),
    ).toBeInTheDocument();
    expect(screen.getAllByLabelText("Espaço vazio do terminal")).toHaveLength(
      2,
    );
    expect(confirmButton()).toBeDisabled();
  });

  it("shows one block and an empty slot for the second", () => {
    renderPanel([A]);

    expect(screen.getByRole("region", { name: "Bloco A" })).toBeInTheDocument();
    expect(screen.getAllByLabelText("Espaço vazio do terminal")).toHaveLength(
      1,
    );
  });

  it("keeps the pieces of a block from another floor out of play", () => {
    const { onAttempt } = renderPanel([Z]);

    expect(screen.getByText("Bloco de outro andar.")).toBeInTheDocument();
    fireEvent.click(screen.getByTestId("piece-Z.1"));
    key("Enter");

    expect(tray()).toBeEmptyDOMElement();
    expect(onAttempt).not.toHaveBeenCalled();
  });

  it("moves the piece under the cursor to the tray with ENTER, and takes it back from the area", () => {
    renderPanel([A, B]);

    key("Enter");
    expect(tray()).toHaveTextContent("A.1");
    expect(screen.queryByTestId("piece-A.1")).not.toBeInTheDocument();

    // The cursor stays in the slots, on B.1. S, S reach the tray's chip.
    key("s");
    key("s");
    key("Enter");
    expect(tray()).toBeEmptyDOMElement();
    expect(screen.getByTestId("piece-A.1")).toHaveAccessibleName(
      "Primeiro trecho de A",
    );
  });

  it("walks the slots with the keyboard: D to the other block, S to the next line", () => {
    renderPanel([A, B]);

    key("d");
    key("Enter");
    key("s");
    key("a");
    key("Enter");

    expect(tray()).toHaveTextContent("B.1A.2");
  });

  it("places a piece with a click", () => {
    renderPanel([A, B]);

    fireEvent.click(screen.getByTestId("piece-B.2"));

    expect(tray()).toHaveTextContent("B.2");
    expect(screen.queryByTestId("piece-B.2")).not.toBeInTheDocument();
  });

  it("keeps the title of a block whose pieces have all left it", () => {
    renderPanel([A]);

    fireEvent.click(screen.getByTestId("piece-A.1"));
    fireEvent.click(screen.getByTestId("piece-A.2"));

    expect(screen.getByRole("region", { name: "Bloco A" })).toBeInTheDocument();
    expect(screen.queryByTestId("piece-A.1")).not.toBeInTheDocument();
    expect(screen.queryByTestId("piece-A.2")).not.toBeInTheDocument();
  });

  it("leaves a hidden gap for each piece that left, so the block keeps its height", () => {
    renderPanel([A]);

    fireEvent.click(screen.getByTestId("piece-A.1"));

    const block = screen.getByRole("region", { name: "Bloco A" });
    const items = block.querySelectorAll("li");
    expect(items).toHaveLength(2);
    expect(items[0]?.firstElementChild).toHaveAttribute("aria-hidden", "true");
    expect(items[1]).toHaveTextContent("Segundo trecho de A");
  });

  it("calls onFail once a wrong check's animation ends, not at the press", () => {
    const { onFail } = renderPanel([A, B]);
    key("Enter");
    fireEvent.click(screen.getByTestId("piece-B.1"));

    fireEvent.click(confirmButton());
    expect(onFail).not.toHaveBeenCalled();

    act(() => jest.advanceTimersByTime(RUN_MS));
    expect(onFail).toHaveBeenCalledTimes(1);
  });

  it("reports a wrong check, then explains each wrong piece after the animation", () => {
    const { onAttempt } = renderPanel([A, B]);
    key("Enter");
    fireEvent.click(screen.getByTestId("piece-B.1"));

    fireEvent.click(confirmButton());

    expect(onAttempt).toHaveBeenCalledWith(
      expect.objectContaining({ correct: false, wrongCount: 1 }),
    );
    expect(screen.queryByTestId("verdict")).not.toBeInTheDocument();

    act(() => jest.advanceTimersByTime(RUN_MS));

    const verdict = screen.getByTestId("verdict");
    expect(verdict).toHaveTextContent("Ainda não. Algo sobrou.");
    expect(verdict).toHaveTextContent(
      "Primeiro trecho de B: B.1 não responde ao pedido.",
    );
    // The player changes something before trying again.
    expect(confirmButton()).toBeDisabled();

    fireEvent.click(screen.getByTestId("piece-A.2"));
    expect(screen.queryByTestId("verdict")).not.toBeInTheDocument();
    expect(confirmButton()).toBeEnabled();
  });

  it("ignores the keys while a check animates", () => {
    const { onSolved } = renderPanel([A]);
    // A.1 leaves the slot, so the cursor lands on A.2, the piece below it.
    key("Enter");
    key("Enter");
    fireEvent.click(confirmButton());

    key("Enter");
    key("s");

    expect(onSolved).not.toHaveBeenCalled();
    expect(tray()).toHaveTextContent("A.1A.2");
  });

  it("solves with the right check, and closes once the check ends", () => {
    const { onAttempt, onSolved } = renderPanel([A, B]);
    key("Enter");
    key("s");
    key("Enter");

    fireEvent.click(confirmButton());
    act(() => jest.advanceTimersByTime(RUN_MS));

    expect(onAttempt).toHaveBeenCalledWith(
      expect.objectContaining({ correct: true, wrongCount: 0 }),
    );
    expect(onSolved).toHaveBeenCalledTimes(1);
  });

  it("waits for CONCLUIR when the board asks for authorization", () => {
    const { onSolved } = renderPanel([A, B], true, true);
    key("Enter");
    key("s");
    key("Enter");

    fireEvent.click(confirmButton());
    act(() => jest.advanceTimersByTime(RUN_MS));

    expect(onSolved).not.toHaveBeenCalled();
    expect(confirmButton()).toHaveTextContent("CONCLUIR");
    key("Enter");
    expect(onSolved).toHaveBeenCalledTimes(1);
  });

  it("reopens a solved terminal at CONCLUIR, without a new attempt", () => {
    const first = renderPanel([A]);
    key("Enter");
    key("Enter");
    fireEvent.click(confirmButton());
    // Closed before the animation ends.
    first.unmount();

    const second = renderPanel([A]);

    expect(confirmButton()).toHaveTextContent("CONCLUIR");
    fireEvent.click(confirmButton());
    expect(second.onSolved).toHaveBeenCalledTimes(1);
    expect(first.onAttempt).toHaveBeenCalledTimes(1);
    expect(second.onAttempt).not.toHaveBeenCalled();
  });

  it("drops a saved piece whose block is no longer inserted", () => {
    useGameUIStore.getState().setRepairProgress(INSTANCE, {
      placement: [
        { piece: "B.1", target: "tray" },
        { piece: "A.1", target: "tray" },
      ],
      solved: false,
    });

    renderPanel([A]);

    expect(tray()).toHaveTextContent("A.1");
    expect(tray()).not.toHaveTextContent("B.1");
  });

  describe("with targets the player picks", () => {
    it("ENTER holds a piece, A and D pick the target, ENTER places it", () => {
      renderPanel([A, B], false);

      key("Enter");
      expect(screen.getByTestId("target-s1")).toHaveAttribute(
        "data-cursor",
        "yes",
      );
      key("d");
      key("Enter");

      expect(screen.getByTestId("target-s2")).toHaveTextContent("s2: A.1");
    });

    it("a taken target gives its piece back", () => {
      renderPanel([A, B], false);
      key("Enter");
      key("Enter");
      expect(screen.getByTestId("target-s1")).toHaveTextContent("s1: A.1");

      fireEvent.click(screen.getByTestId("piece-B.1"));
      fireEvent.click(screen.getByTestId("target-s1"));

      expect(screen.getByTestId("target-s1")).toHaveTextContent("s1: B.1");
      expect(screen.getByTestId("piece-A.1")).toHaveAccessibleName(
        "Primeiro trecho de A",
      );
    });

    it("ESC lets go of the held piece and keeps the terminal open", () => {
      renderPanel([A, B], false);
      key("Enter");

      key("Escape");
      key("Enter");

      // ENTER picked the piece again instead of placing it.
      expect(screen.getByTestId("target-s1")).toHaveTextContent("s1:");
      expect(screen.getByTestId("target-s1")).toHaveAttribute(
        "data-cursor",
        "yes",
      );
    });
  });
});
