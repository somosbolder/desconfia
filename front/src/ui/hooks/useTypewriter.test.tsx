import { act, renderHook } from "@testing-library/react";

import { TYPE_MS, useTypewriter } from "./useTypewriter";

describe("useTypewriter", () => {
  beforeEach(() => {
    jest.useFakeTimers();
  });

  afterEach(() => {
    jest.useRealTimers();
  });

  const wait = (letters: number) =>
    act(() => {
      jest.advanceTimersByTime(letters * TYPE_MS);
    });

  it("types one letter at a time until the end", () => {
    const { result } = renderHook(() => useTypewriter("Sof-IA"));
    expect(result.current).toMatchObject({ shown: "", done: false });

    wait(3);
    expect(result.current).toMatchObject({ shown: "Sof", done: false });

    wait(3);
    expect(result.current).toMatchObject({ shown: "Sof-IA", done: true });
  });

  it("completes the text on skip", () => {
    const { result } = renderHook(() => useTypewriter("Sof-IA"));
    act(() => result.current.skip());
    expect(result.current).toMatchObject({ shown: "Sof-IA", done: true });
  });

  it("starts over on a new text", () => {
    const { result, rerender } = renderHook(({ text }) => useTypewriter(text), {
      initialProps: { text: "Marli" },
    });
    wait(5);
    rerender({ text: "Rodrigo" });
    expect(result.current).toMatchObject({ shown: "", done: false });

    wait(2);
    expect(result.current.shown).toBe("Ro");
  });

  it("has nothing to type in an empty text", () => {
    const { result } = renderHook(() => useTypewriter(""));
    expect(result.current.done).toBe(true);
  });
});
