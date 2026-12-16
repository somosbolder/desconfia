import { fireEvent, render, screen, within } from "@testing-library/react";

import type { DialogueLine } from "@/shared/dialogue/speakerLine";
import { EventBus } from "@/shared/events/event-bus";
import type { RepairContentBundle } from "@/shared/repairs/content";
import type { TerminalFrame } from "@/shared/terminal/content";
import { useGameUIStore } from "@/ui/state/game-ui-store";

import { RepairHost } from "./RepairHost";
import type { RepairPanelProps } from "./types";
import { useRepairProgress } from "./useRepairProgress";

jest.mock("./PromptRepair", () => ({
  // Counts its rounds in the repair progress, so a restart shows.
  PromptRepair: ({ instanceId, onSolved }: RepairPanelProps) => {
    const [rounds, setRounds] = useRepairProgress(instanceId, () => 0);
    return (
      <>
        <button type="button" onClick={onSolved}>
          resolver
        </button>
        <button type="button" onClick={() => setRounds((n) => n + 1)}>
          avançar
        </button>
        <span data-testid="rounds">{rounds}</span>
      </>
    );
  },
}));

jest.mock("./GroundingRepair", () => ({
  GroundingRepair: () => {
    throw new Error("panel crashed");
  },
}));

jest.mock("./ContextRepair", () => ({
  // Lists the blocks it got, so the test sees what the host forwards.
  ContextRepair: ({ blocks = [] }: RepairPanelProps) => (
    <ul data-testid="inserted">
      {blocks.map((b) => (
        <li key={b.id}>{b.title}</li>
      ))}
    </ul>
  ),
}));

const frame: TerminalFrame = {
  speakers: {
    player: "Marli",
    playerLabel: "Marli · Analista",
    ai: "Sof-IA",
    aiLabel: "Sof-IA · Assistente",
  },
  brand: "DesconfIA",
  title: "SOF-IA",
  status: "Risco em análise",
  missionPrefix: "Missão 1:",
  missionName: "Relatório",
  company: "Vértice",
  disclaimer: "Verificar é humano.",
  footer: "Simulação educacional",
  close: "Fechar terminal",
  modules: ["Instrução", "Evidências", "Verificação", "Supervisão"],
  nav: {
    restart: "Nova conversa",
    history: "Histórico da missão",
    sources: "Fontes disponíveis",
    progress: "Progresso da investigação",
    help: "Ajuda",
  },
  panels: {
    close: "Fechar",
    history: {
      title: "Histórico",
      description: "As conversas mais recentes.",
      empty: "Nenhuma conversa neste andar.",
    },
    sources: {
      title: "Fontes",
      description: "Registros internos.",
      note: "Documento fictício",
    },
    progress: {
      title: "Progresso",
      description: "Objetivos da fase.",
      empty: "Nenhum objetivo ainda.",
    },
    help: { title: "Como jogar" },
  },
};

const content = {
  frame,
  sources: [
    {
      id: "e01",
      code: "E01",
      title: "Registro de Acessos",
      items: ["17 tentativas rejeitadas."],
    },
  ],
  prompt: {
    terminal: "Terminal de Instrução",
    title: "Organizar o pedido",
    hint: "Arraste os blocos certos.",
    help: {
      description: "Monte o pedido.",
      items: ["Um bloco por campo."],
    },
  },
  grounding: {
    terminal: "Terminal de Evidência",
    title: "Conectar afirmações",
    hint: "Associe cada afirmação.",
    help: { description: "Confira.", items: ["Gire a fileira."] },
  },
} as unknown as RepairContentBundle;

function openPrompt(history: DialogueLine[] = []) {
  useGameUIStore
    .getState()
    .openRepair({ instanceId: "PH_1", kind: "prompt", content, history });
  render(<RepairHost />);
}

/** Opens a sidebar panel and returns it, found by its title. */
function openPanel(nav: string, title: string) {
  fireEvent.click(screen.getByRole("button", { name: nav }));
  return screen.getByRole("dialog", { name: title });
}

describe("RepairHost", () => {
  beforeEach(() => {
    useGameUIStore.getState().resetRepairs();
    useGameUIStore.getState().setMissions([]);
  });

  it("renders nothing while no repair is open", () => {
    const { container } = render(<RepairHost />);
    expect(container).toBeEmptyDOMElement();
  });

  it("opens the repair in the Sof-IA terminal, with its name and hint", () => {
    openPrompt();

    const terminal = screen.getByRole("dialog", {
      name: "Terminal de Instrução",
    });
    expect(
      within(terminal).getByRole("heading", { level: 1 }),
    ).toHaveTextContent("SOF-IA // Terminal de Instrução");
    expect(terminal).toHaveTextContent("Arraste os blocos certos.");
  });

  it("reports the solve, then closes the panel", () => {
    const emit = jest.spyOn(EventBus, "emit");
    openPrompt();

    fireEvent.click(screen.getByRole("button", { name: "resolver" }));

    const repairEvents = emit.mock.calls.filter(([event]) =>
      String(event).startsWith("repair:"),
    );
    expect(repairEvents).toEqual([
      ["repair:complete", { instanceId: "PH_1", kind: "prompt" }],
      ["repair:close", { instanceId: "PH_1", kind: "prompt" }],
    ]);
    expect(useGameUIStore.getState().activeRepair).toBeNull();
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
    emit.mockRestore();
  });

  it("starts the repair over on Nova conversa", () => {
    openPrompt();
    fireEvent.click(screen.getByRole("button", { name: "avançar" }));
    expect(screen.getByTestId("rounds")).toHaveTextContent("1");

    fireEvent.click(screen.getByRole("button", { name: "Nova conversa" }));

    expect(screen.getByTestId("rounds")).toHaveTextContent("0");
    expect(useGameUIStore.getState().repairProgress.PH_1).toBe(0);
  });

  it("lists the lines said on the floor in the history", () => {
    openPrompt([
      {
        speaker: "sofia",
        mood: "sad_worried",
        text: "Meu terminal de Instrução está sem energia.",
      },
      {
        speaker: "marli",
        mood: "neutral_calm",
        text: "Então resposta criativa pode ser inventada.",
      },
    ]);

    const panel = openPanel("Histórico da missão", "Histórico");

    expect(within(panel).getByText("Sof-IA · Assistente")).toBeInTheDocument();
    expect(panel).toHaveTextContent(
      "Meu terminal de Instrução está sem energia.",
    );
    expect(within(panel).getByText("Marli · Analista")).toBeInTheDocument();
  });

  it("says when nothing was said on the floor yet", () => {
    openPrompt();

    expect(openPanel("Histórico da missão", "Histórico")).toHaveTextContent(
      "Nenhuma conversa neste andar.",
    );
  });

  it("shows the sources, the level's missions and the repair's help", () => {
    useGameUIStore.getState().setMissions([
      {
        missionId: "andar_1",
        title: "Andar 1",
        steps: [
          { text: "Religar o terminal", infoKey: "ligado", done: true },
          { text: "Consertar o terminal", infoKey: "consertado", done: false },
        ],
      },
    ]);
    openPrompt();

    expect(openPanel("Fontes disponíveis", "Fontes")).toHaveTextContent(
      "17 tentativas rejeitadas.",
    );
    fireEvent.click(screen.getByRole("button", { name: "Fechar" }));

    const progress = openPanel("Progresso da investigação", "Progresso");
    expect(progress).toHaveTextContent("Andar 1");
    expect(within(progress).getByText("Religar o terminal")).toHaveAttribute(
      "data-done",
      "true",
    );
    fireEvent.click(screen.getByRole("button", { name: "Fechar" }));

    const help = openPanel("Ajuda", "Como jogar");
    expect(help).toHaveTextContent("Monte o pedido.");
    expect(help).toHaveTextContent("Um bloco por campo.");
  });

  it("lights one header module per completed mission", () => {
    useGameUIStore.getState().setMissions([
      {
        missionId: "andar_1",
        title: "Andar 1",
        steps: [{ text: "Consertar", infoKey: "consertado", done: true }],
      },
      {
        missionId: "andar_2",
        title: "Andar 2",
        steps: [{ text: "Consertar", infoKey: "consertado_2", done: false }],
      },
    ]);
    openPrompt();

    expect(screen.getByTestId("module-lights")).toHaveAttribute(
      "data-restored",
      "1",
    );
    expect(screen.getByText("1/4")).toBeInTheDocument();
  });

  it("ESC closes the open panel first, then the terminal", () => {
    const emit = jest.spyOn(EventBus, "emit");
    openPrompt();
    openPanel("Ajuda", "Como jogar");

    fireEvent.keyDown(window, { key: "Escape" });
    expect(screen.queryByRole("dialog", { name: "Como jogar" })).toBeNull();
    expect(useGameUIStore.getState().activeRepair).not.toBeNull();

    fireEvent.keyDown(window, { key: "Escape" });
    expect(emit).toHaveBeenCalledWith("repair:close", {
      instanceId: "PH_1",
      kind: "prompt",
    });
    expect(useGameUIStore.getState().activeRepair).toBeNull();
    emit.mockRestore();
  });

  it("hands the inserted blocks to a block terminal", () => {
    const withContext = {
      ...content,
      context: {
        terminal: "Terminal de Contexto",
        title: "Encher a janela",
        hint: "Encha a janela.",
        help: { description: "Ajuda.", items: ["Um item."] },
      },
    } as unknown as RepairContentBundle;
    useGameUIStore.getState().openRepair({
      instanceId: "PH_1",
      kind: "context",
      content: withContext,
      history: [],
      blocks: [
        {
          id: "andar1_a",
          title: "Registros do apagão",
          date: "17/11, 12h25",
          theme: "Operação da rede",
          weight: 1,
          snippets: [],
        },
      ],
    });
    render(<RepairHost />);

    expect(
      screen.getByRole("dialog", { name: "Terminal de Contexto" }),
    ).toBeInTheDocument();
    expect(screen.getByTestId("inserted")).toHaveTextContent(
      "Registros do apagão",
    );
  });

  it("closes a terminal whose text the level does not bring", () => {
    const emit = jest.spyOn(EventBus, "emit");
    const consoleError = jest
      .spyOn(console, "error")
      .mockImplementation(() => {});
    useGameUIStore.getState().openRepair({
      instanceId: "PH_2",
      kind: "ambiguity",
      content,
      history: [],
    });
    render(<RepairHost />);

    expect(emit).toHaveBeenCalledWith("repair:close", {
      instanceId: "PH_2",
      kind: "ambiguity",
    });
    expect(useGameUIStore.getState().activeRepair).toBeNull();
    consoleError.mockRestore();
    emit.mockRestore();
  });

  it("closes the repair when the panel crashes, so the game resumes", () => {
    const emit = jest.spyOn(EventBus, "emit");
    const consoleError = jest
      .spyOn(console, "error")
      .mockImplementation(() => {});
    useGameUIStore.getState().openRepair({
      instanceId: "PH_2",
      kind: "grounding",
      content,
      history: [],
    });
    render(<RepairHost />);

    expect(emit).toHaveBeenCalledWith("repair:close", {
      instanceId: "PH_2",
      kind: "grounding",
    });
    expect(useGameUIStore.getState().activeRepair).toBeNull();
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
    consoleError.mockRestore();
    emit.mockRestore();
  });
});
