import { fireEvent, render, screen } from "@testing-library/react";

import { CreditsScreen } from "./CreditsScreen";
import {
  CREDITS_CLOSE_HINT,
  CREDITS_SECTIONS,
  CREDITS_TITLE,
} from "./creditsData";

describe("CreditsScreen", () => {
  it("shows the title, the section headings and the hint from the data", () => {
    render(<CreditsScreen onClose={jest.fn()} />);

    expect(
      screen.getByRole("heading", { level: 1, name: CREDITS_TITLE }),
    ).toBeTruthy();
    for (const section of CREDITS_SECTIONS) {
      expect(
        screen.getByRole("heading", { level: 2, name: section.heading }),
      ).toBeTruthy();
    }
    expect(screen.getByText(CREDITS_CLOSE_HINT)).toBeTruthy();
  });

  it("closes once when ESC is pressed", () => {
    const onClose = jest.fn();
    render(<CreditsScreen onClose={onClose} />);

    fireEvent.keyDown(window, { key: "Escape" });
    fireEvent.keyDown(window, { key: "Escape" });

    expect(onClose).toHaveBeenCalledTimes(1);
  });
});
