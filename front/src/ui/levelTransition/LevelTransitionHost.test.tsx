import { fireEvent, render, screen } from "@testing-library/react";

import type { AiChatBundle } from "@/shared/aiChat/content";
import { EventBus } from "@/shared/events/event-bus";
import { useGameUIStore } from "@/ui/state/game-ui-store";

import { LevelTransitionHost } from "./LevelTransitionHost";

const chat: AiChatBundle = {
  chat: {
    speakers: { player: "Marli", ai: "Maria" },
    intro: {
      label: "Fase 1",
      title: "Usar IA não é supervisionar IA.",
      playerBio: "Profissional de TI.",
      missionLabel: "Missão",
      mission: "Preparar uma comunicação.",
      missionDetail: "Maria ajuda, mas erra.",
      note: "Sem cronômetro.",
      start: "Começar",
    },
    modules: {
      prompt: "Instrução",
      grounding: "Evidências",
      verification: "Verificação",
    },
    sourcesTitle: "Fontes fornecidas por Marli",
    chatTitle: "Conversa",
    chatSubtitle: "Assistente Maria",
    request: "Maria, preciso de um resumo.",
    answerIntro: "Claro.",
    doubt: "Tem algo estranho.",
    admission: ["Você tem razão."],
    labels: {
      send: "Enviar pedido",
      doubt: "Algo parece estranho",
      readHint: "Leia com calma.",
      enter: "Entrar no Arquivo Interno",
    },
  },
  sources: [{ id: "f1", code: "FONTE 1", title: "Status", items: ["Item"] }],
  answer: ["Primeira frase.", "Segunda frase."],
};

function transitionEvents(emit: jest.SpyInstance) {
  return emit.mock.calls.filter(([event]) =>
    String(event).startsWith("level-transition:"),
  );
}

describe("LevelTransitionHost", () => {
  beforeEach(() => {
    useGameUIStore.getState().closeLevelTransition();
  });

  it("renders nothing while the terminal is closed", () => {
    const { container } = render(<LevelTransitionHost />);
    expect(container).toBeEmptyDOMElement();
  });

  it("opens on the intro, then walks the conversation and confirms", () => {
    const emit = jest.spyOn(EventBus, "emit");
    useGameUIStore
      .getState()
      .openLevelTransition({ targetLevelId: "level_01", chat });
    render(<LevelTransitionHost />);

    expect(screen.getByText("Preparar uma comunicação.")).toBeVisible();
    expect(
      screen.queryByText("Maria, preciso de um resumo."),
    ).not.toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: "Começar" }));
    expect(screen.getByText("Maria, preciso de um resumo.")).toBeVisible();
    expect(screen.queryByText(/Primeira frase\./)).not.toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: "Enviar pedido" }));
    expect(
      screen.getByText("Primeira frase. Segunda frase."),
    ).toBeInTheDocument();

    fireEvent.click(
      screen.getByRole("button", { name: "Algo parece estranho" }),
    );
    expect(screen.getByText("Você tem razão.")).toBeInTheDocument();
    expect(transitionEvents(emit)).toEqual([]);

    fireEvent.click(
      screen.getByRole("button", { name: "Entrar no Arquivo Interno" }),
    );

    expect(transitionEvents(emit)).toEqual([
      ["level-transition:confirm", { targetLevelId: "level_01" }],
    ]);
    expect(useGameUIStore.getState().levelTransition).toBeNull();
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
    emit.mockRestore();
  });

  it("advances each step on ENTER", () => {
    const emit = jest.spyOn(EventBus, "emit");
    useGameUIStore
      .getState()
      .openLevelTransition({ targetLevelId: "level_01", chat });
    render(<LevelTransitionHost />);

    fireEvent.keyDown(window, { key: "Enter" });
    expect(screen.getByText("Maria, preciso de um resumo.")).toBeVisible();

    fireEvent.keyDown(window, { key: "Enter" });
    fireEvent.keyDown(window, { key: "Enter" });
    expect(screen.getByText("Você tem razão.")).toBeInTheDocument();
    expect(transitionEvents(emit)).toEqual([]);

    fireEvent.keyDown(window, { key: "Enter" });

    expect(transitionEvents(emit)).toEqual([
      ["level-transition:confirm", { targetLevelId: "level_01" }],
    ]);
    emit.mockRestore();
  });

  it("only offers the confirm button without a conversation", () => {
    const emit = jest.spyOn(EventBus, "emit");
    useGameUIStore
      .getState()
      .openLevelTransition({ targetLevelId: "level_01", chat: null });
    render(<LevelTransitionHost />);

    fireEvent.click(
      screen.getByRole("button", { name: "Entrar no Arquivo Interno" }),
    );

    expect(transitionEvents(emit)).toEqual([
      ["level-transition:confirm", { targetLevelId: "level_01" }],
    ]);
    emit.mockRestore();
  });

  it("reports a close on ESC, so the game resumes", () => {
    const emit = jest.spyOn(EventBus, "emit");
    useGameUIStore
      .getState()
      .openLevelTransition({ targetLevelId: "level_01", chat });
    render(<LevelTransitionHost />);

    fireEvent.keyDown(window, { key: "Escape" });

    expect(transitionEvents(emit)).toEqual([
      ["level-transition:close", { targetLevelId: "level_01" }],
    ]);
    expect(useGameUIStore.getState().levelTransition).toBeNull();
    emit.mockRestore();
  });
});
