import { fireEvent, render, screen } from "@testing-library/react";

import type { RepairSources } from "@/shared/repairs/content";

import { RepairControls, RichText, SourcesPanel } from "./primitives";

const SOURCES: RepairSources = [
  { id: "f1", code: "FONTE 1", title: "Status", items: ["Item do status."] },
  { id: "f2", code: "FONTE 2", title: "Cronograma", items: ["Item do prazo."] },
];

function openTab() {
  return screen.getByRole("tab", { selected: true });
}

describe("RichText", () => {
  it("highlights the action word and draws keys", () => {
    const { container } = render(
      <RichText text="*Escolha* a fonte com [A/D] ou [←/→]." />,
    );
    expect(container.querySelector("strong")).toHaveTextContent("Escolha");
    const keys = [...container.querySelectorAll("kbd")].map(
      (k) => k.textContent,
    );
    expect(keys).toEqual(["A/D", "←/→"]);
    expect(container).toHaveTextContent("Escolha a fonte com A/D ou ←/→.");
  });

  it("keeps a text without marks as it is", () => {
    const { container } = render(<RichText text="Texto [VAZIO" />);
    expect(container.innerHTML).toBe("Texto [VAZIO");
  });
});

describe("RepairControls", () => {
  it("keeps each group of the controls line together", () => {
    const { container } = render(
      <RepairControls controls="[W/S] escolher · [ENTER] conferir" />,
    );
    const groups = container.querySelectorAll("p > span");
    expect(groups).toHaveLength(2);
    expect(groups[1]).toHaveTextContent("ENTER conferir");
  });
});

describe("SourcesPanel", () => {
  it("opens the first source, and another one on click", () => {
    render(<SourcesPanel sources={SOURCES} />);
    expect(openTab()).toHaveTextContent("FONTE 1");

    fireEvent.click(screen.getByRole("tab", { name: /FONTE 2/ }));
    expect(openTab()).toHaveTextContent("FONTE 2");
  });

  it("opens the followed source, and keeps the open one without a match", () => {
    const { rerender } = render(<SourcesPanel sources={SOURCES} follow="f2" />);
    expect(openTab()).toHaveTextContent("FONTE 2");

    rerender(<SourcesPanel sources={SOURCES} follow="nenhuma" />);
    expect(openTab()).toHaveTextContent("FONTE 2");

    rerender(<SourcesPanel sources={SOURCES} follow="f1" />);
    expect(openTab()).toHaveTextContent("FONTE 1");
  });
});
