import { act, fireEvent, render, screen, within } from "@testing-library/react";

import type { AiChatBundle } from "@/shared/aiChat/content";
import { EventBus } from "@/shared/events/event-bus";
import { TYPE_MS } from "@/ui/hooks/useTypewriter";
import { useGameUIStore } from "@/ui/state/game-ui-store";
import { LevelTransitionHost } from "./LevelTransitionHost";

const chat: AiChatBundle = {
  frame: {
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
        empty: "Nenhuma conversa ainda.",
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
  },
  chat: {
    briefing: [
      {
        speaker: "rodrigo",
        mood: "curious_inquisitive",
        text: "Preciso de uma avaliação.",
      },
      {
        speaker: "marli",
        mood: "neutral_calm",
        text: "Vou conferir os registros.",
      },
    ],
    terminal: { label: "Terminal Sof-IA", subtitle: "Terminal de IA" },
    help: {
      description: "Quem decide é você.",
      items: ["ESC fecha o terminal."],
    },
    news: {
      label: "Plantão de notícias",
      title: "ALERTA: ataques digitais.",
      text: "Sem confirmação em Luminora.",
    },
    mission: {
      label: "Missão 1",
      title: "Elaborar relatório",
      detail: "O que observamos.",
      start: "Abrir terminal Sof-IA",
      started: "Terminal aberto",
    },
    request: {
      speaker: "marli",
      mood: "neutral_calm",
      text: "Sof-IA, prepare um relatório.",
    },
    answerIntro: {
      speaker: "sofia",
      mood: "neutral_calm",
      text: "Recebi os arquivos.",
    },
    draftTitle: "Relatório de risco",
    draft: {
      speaker: "sofia",
      mood: "neutral_calm",
      paragraphs: ["Primeira frase.", "Segunda frase."],
    },
    doubt: {
      speaker: "marli",
      mood: "skeptical_suspicious",
      text: "Espera, isso não confere.",
    },
    admission: [
      {
        speaker: "sofia",
        mood: "sad_worried",
        text: "Minha resposta pode conter erros.",
      },
    ],
    analysis: {
      label: "Análise",
      title: "Revisar a resposta",
      enter: "Entrar no Arquivo Interno",
    },
    labels: { send: "Enviar pedido", doubt: "Algo parece estranho" },
    hints: {
      mission: "Abra o terminal.",
      answer: "Leia com calma.",
      analysis: "Entre no Arquivo Interno.",
    },
  },
  sources: [
    { id: "e01", code: "E01", title: "Registro", items: ["Item da fonte"] },
  ],
};

function transitionEvents(emit: jest.SpyInstance) {
  return emit.mock.calls.filter(([event]) =>
    String(event).startsWith("level-transition:"),
  );
}

function openTerminal() {
  useGameUIStore
    .getState()
    .openLevelTransition({ targetLevelId: "level_01", chat });
  render(<LevelTransitionHost />);
  return screen.getByRole("dialog", { name: "Terminal Sof-IA" });
}

function clickButton(name: string) {
  fireEvent.click(screen.getByRole("button", { name }));
}

/** Five presses walk the conversation: a typed line takes one to complete. */
function pressEnter(times: number) {
  for (let i = 0; i < times; i++) fireEvent.keyDown(window, { key: "Enter" });
}

/** Sends the request, which starts Sof-IA's answer. */
function sendRequest() {
  clickButton("Abrir terminal Sof-IA");
  clickButton("Enviar pedido");
}

describe("LevelTransitionHost", () => {
  let emit: jest.SpyInstance;

  beforeEach(() => {
    useGameUIStore.getState().closeLevelTransition();
    emit = jest.spyOn(EventBus, "emit");
  });

  afterEach(() => {
    emit.mockRestore();
  });

  it("renders nothing while the terminal is closed", () => {
    const { container } = render(<LevelTransitionHost />);
    expect(container).toBeEmptyDOMElement();
  });

  it("opens on the mission card, then walks the conversation and confirms", () => {
    openTerminal();

    expect(screen.getByText("Elaborar relatório")).toBeVisible();
    expect(screen.getByText("Abra o terminal.")).toBeVisible();
    expect(screen.queryByText(chat.chat.request.text)).not.toBeInTheDocument();

    clickButton("Abrir terminal Sof-IA");
    expect(
      screen.getByRole("button", { name: "Terminal aberto" }),
    ).toBeDisabled();
    // The request waits in the input until the player sends it.
    expect(screen.getByText(chat.chat.request.text)).toBeVisible();
    expect(screen.queryByText("Primeira frase.")).not.toBeInTheDocument();

    clickButton("Enviar pedido");
    pressEnter(1);
    expect(screen.getByText("Recebi os arquivos.")).toBeVisible();
    expect(screen.getByText("Primeira frase.")).toBeVisible();
    expect(screen.getByText("Segunda frase.")).toBeVisible();
    expect(screen.getByText("Leia com calma.")).toBeVisible();

    clickButton("Algo parece estranho");
    pressEnter(1);
    expect(screen.getByText("Espera, isso não confere.")).toBeVisible();
    expect(screen.getByText("Minha resposta pode conter erros.")).toBeVisible();
    expect(transitionEvents(emit)).toEqual([]);

    clickButton("Entrar no Arquivo Interno");

    expect(transitionEvents(emit)).toEqual([
      ["level-transition:confirm", { targetLevelId: "level_01" }],
    ]);
    expect(useGameUIStore.getState().levelTransition).toBeNull();
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
  });

  it("opens with the news alert above the mission card, and keeps it", () => {
    openTerminal();

    const news = screen.getByRole("region", { name: "Plantão de notícias" });
    const mission = screen.getByRole("region", { name: "Missão 1" });
    expect(within(news).getByText("ALERTA: ataques digitais.")).toBeVisible();
    expect(
      within(news).getByText("Sem confirmação em Luminora."),
    ).toBeVisible();
    expect(
      news.compareDocumentPosition(mission) & Node.DOCUMENT_POSITION_FOLLOWING,
    ).toBeTruthy();

    pressEnter(5);
    expect(screen.getByText("ALERTA: ataques digitais.")).toBeVisible();
  });

  it("advances each step on ENTER", () => {
    openTerminal();

    fireEvent.keyDown(window, { key: "Enter" });
    expect(screen.getByText(chat.chat.request.text)).toBeVisible();

    // Sends the request, completes the answer, doubts it and completes the
    // admission.
    pressEnter(4);
    expect(screen.getByText("Minha resposta pode conter erros.")).toBeVisible();
    expect(transitionEvents(emit)).toEqual([]);

    fireEvent.keyDown(window, { key: "Enter" });

    expect(transitionEvents(emit)).toEqual([
      ["level-transition:confirm", { targetLevelId: "level_01" }],
    ]);
  });

  describe("while Sof-IA types", () => {
    beforeEach(() => {
      jest.useFakeTimers();
    });

    afterEach(() => {
      jest.useRealTimers();
    });

    function typeLetters(count: number) {
      act(() => {
        jest.advanceTimersByTime(count * TYPE_MS);
      });
    }

    it("types the answer and then the draft, letter by letter", () => {
      openTerminal();
      sendRequest();

      typeLetters(6);
      expect(screen.getByText("Recebi")).toBeVisible();
      expect(screen.queryByText("Relatório de risco")).toBeNull();

      typeLetters("Recebi os arquivos.".length - 6 + 1 + "Primeira".length);
      expect(screen.getByText("Recebi os arquivos.")).toBeVisible();
      expect(screen.getByText("Relatório de risco")).toBeVisible();
      expect(screen.getByText("Primeira")).toBeVisible();
    });

    it("holds the doubt until the answer ends", () => {
      openTerminal();
      sendRequest();
      const doubt = screen.getByRole("button", {
        name: "Algo parece estranho",
      });
      expect(doubt).toBeDisabled();

      typeLetters(100);

      expect(screen.getByText("Segunda frase.")).toBeVisible();
      expect(doubt).toBeEnabled();
    });

    it("completes the answer on a click on the conversation", () => {
      openTerminal();
      sendRequest();

      fireEvent.click(screen.getByText(chat.chat.request.text));

      expect(screen.getByText("Segunda frase.")).toBeVisible();
      expect(screen.queryByText("Espera, isso não confere.")).toBeNull();
    });

    it("shows the way to the archive once the admission ends", () => {
      openTerminal();
      pressEnter(4);
      expect(screen.getByText("Espera, isso não confere.")).toBeVisible();
      expect(
        screen.queryByRole("button", { name: "Entrar no Arquivo Interno" }),
      ).toBeNull();

      pressEnter(1);

      expect(
        screen.getByRole("button", { name: "Entrar no Arquivo Interno" }),
      ).toBeVisible();
      expect(transitionEvents(emit)).toEqual([]);
    });

    it("ignores a held ENTER", () => {
      openTerminal();
      sendRequest();

      fireEvent.keyDown(window, { key: "Enter", repeat: true });

      expect(screen.queryByText("Segunda frase.")).toBeNull();
    });
  });

  it("keeps the sources out of the conversation, in their panel", () => {
    openTerminal();
    pressEnter(5);
    expect(screen.queryByText("Item da fonte")).not.toBeInTheDocument();

    clickButton("Fontes disponíveis");

    const panel = screen.getByRole("dialog", { name: "Fontes" });
    expect(within(panel).getByText("E01")).toBeVisible();
    expect(within(panel).getByText("Item da fonte")).toBeVisible();
    expect(within(panel).getByText("Documento fictício")).toBeVisible();
  });

  it("lists Rodrigo's briefing in the mission history", () => {
    openTerminal();

    clickButton("Histórico da missão");

    const panel = screen.getByRole("dialog", { name: "Histórico" });
    expect(within(panel).getByText("Rodrigo")).toBeVisible();
    expect(within(panel).getByText("Preciso de uma avaliação.")).toBeVisible();
    expect(within(panel).getByText("Marli · Analista")).toBeVisible();
    expect(within(panel).getByText("Vou conferir os registros.")).toBeVisible();
  });

  it("lists the call that sent Marli there when the level has no briefing", () => {
    const { briefing: _briefing, ...withoutBriefing } = chat.chat;
    useGameUIStore.getState().openLevelTransition({
      targetLevelId: "level_02",
      chat: {
        ...chat,
        chat: withoutBriefing,
        history: [
          {
            speaker: "rodrigo",
            mood: "curious_inquisitive",
            text: "Investigue com a Sof-IA.",
          },
        ],
      },
    });
    render(<LevelTransitionHost />);

    clickButton("Histórico da missão");

    const panel = screen.getByRole("dialog", { name: "Histórico" });
    expect(within(panel).getByText("Investigue com a Sof-IA.")).toBeVisible();
    expect(within(panel).queryByText("Preciso de uma avaliação.")).toBeNull();
  });

  it("shows the empty investigation progress and the help", () => {
    useGameUIStore.getState().setMissions([]);
    openTerminal();

    clickButton("Progresso da investigação");
    expect(
      within(screen.getByRole("dialog", { name: "Progresso" })).getByText(
        "Nenhum objetivo ainda.",
      ),
    ).toBeVisible();
    clickButton("Fechar");

    clickButton("Ajuda");
    expect(
      within(screen.getByRole("dialog", { name: "Como jogar" })).getByText(
        "ESC fecha o terminal.",
      ),
    ).toBeVisible();
  });

  it("ESC closes the open panel first and ENTER waits behind it", () => {
    openTerminal();
    clickButton("Ajuda");

    fireEvent.keyDown(window, { key: "Enter" });
    expect(screen.queryByText(chat.chat.request.text)).not.toBeInTheDocument();

    fireEvent.keyDown(window, { key: "Escape" });
    expect(
      screen.queryByRole("dialog", { name: "Como jogar" }),
    ).not.toBeInTheDocument();
    expect(
      screen.getByRole("dialog", { name: "Terminal Sof-IA" }),
    ).toBeVisible();
    expect(transitionEvents(emit)).toEqual([]);
  });

  it("starts the conversation over from the mission card", () => {
    openTerminal();
    pressEnter(5);
    expect(screen.getByText("Minha resposta pode conter erros.")).toBeVisible();

    clickButton("Nova conversa");

    expect(
      screen.queryByText("Minha resposta pode conter erros."),
    ).not.toBeInTheDocument();
    expect(
      screen.getByRole("button", { name: "Abrir terminal Sof-IA" }),
    ).toBeEnabled();
  });

  it("only offers the confirm button without a conversation", () => {
    useGameUIStore
      .getState()
      .openLevelTransition({ targetLevelId: "level_01", chat: null });
    render(<LevelTransitionHost />);

    clickButton("Entrar no Arquivo Interno");

    expect(transitionEvents(emit)).toEqual([
      ["level-transition:confirm", { targetLevelId: "level_01" }],
    ]);
  });

  it("reports a close on ESC, so the game resumes", () => {
    openTerminal();

    fireEvent.keyDown(window, { key: "Escape" });

    expect(transitionEvents(emit)).toEqual([
      ["level-transition:close", { targetLevelId: "level_01" }],
    ]);
    expect(useGameUIStore.getState().levelTransition).toBeNull();
  });

  it("closes on the header button", () => {
    openTerminal();

    clickButton("Fechar terminal");

    expect(transitionEvents(emit)).toEqual([
      ["level-transition:close", { targetLevelId: "level_01" }],
    ]);
  });
});
