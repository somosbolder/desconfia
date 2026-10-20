import { fireEvent, render, screen } from "@testing-library/react";

import { useRepairKeys } from "./RepairKeys";
import { RepairModal } from "./RepairModal";

function Child({ consume }: { consume: (e: KeyboardEvent) => boolean }) {
  useRepairKeys(consume);
  return <p>conteúdo</p>;
}

function renderModal(consume: (e: KeyboardEvent) => boolean = () => false) {
  const onClose = jest.fn();
  render(
    <RepairModal label="Terminal" closeLabel="Fechar" onClose={onClose}>
      <Child consume={consume} />
    </RepairModal>,
  );
  return onClose;
}

describe("RepairModal", () => {
  it("renders a labelled modal dialog with its content", () => {
    renderModal();
    const dialog = screen.getByRole("dialog", { name: "Terminal" });
    expect(dialog).toHaveAttribute("aria-modal", "true");
    expect(screen.getByText("conteúdo")).toBeInTheDocument();
  });

  it("closes on ESC and on the close button", () => {
    const onClose = renderModal();
    fireEvent.keyDown(window, { key: "Escape" });
    fireEvent.click(screen.getByRole("button", { name: "Fechar" }));
    expect(onClose).toHaveBeenCalledTimes(2);
  });

  it("has no way to close without onClose, and still keeps keys from the game", () => {
    render(
      <RepairModal label="Resultado">
        <p>conteúdo</p>
      </RepairModal>,
    );
    const behind = jest.fn();
    window.addEventListener("keydown", behind);
    fireEvent.keyDown(window, { key: "Escape" });
    window.removeEventListener("keydown", behind);

    expect(screen.queryByRole("button")).not.toBeInTheDocument();
    expect(
      screen.getByRole("dialog", { name: "Resultado" }),
    ).toBeInTheDocument();
    expect(behind).not.toHaveBeenCalled();
  });

  it("lets the minigame consume ESC before the modal closes", () => {
    const onClose = renderModal((e) => e.key === "Escape");
    fireEvent.keyDown(window, { key: "Escape" });
    expect(onClose).not.toHaveBeenCalled();
  });

  it("keeps game keys away from listeners behind it", () => {
    renderModal();
    const behind = jest.fn();
    window.addEventListener("keydown", behind);
    for (const key of ["w", "a", "s", "d", "e", "b", " ", "Tab", "ArrowUp"]) {
      fireEvent.keyDown(window, { key });
    }
    window.removeEventListener("keydown", behind);
    expect(behind).not.toHaveBeenCalled();
  });
});
