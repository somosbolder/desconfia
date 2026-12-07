import { act, renderHook, waitFor } from "@testing-library/react";
import { useAsyncData } from "./useAsyncData";

describe("useAsyncData", () => {
  it("loads the data", async () => {
    const { result } = renderHook(() => useAsyncData(async () => "pronto", []));

    expect(result.current.loading).toBe(true);
    await waitFor(() => expect(result.current.data).toBe("pronto"));
    expect(result.current.loading).toBe(false);
  });

  it("keeps the error and retries on demand", async () => {
    const fetcher = jest
      .fn()
      .mockRejectedValueOnce(new Error("falhou"))
      .mockResolvedValueOnce("pronto");
    const { result } = renderHook(() => useAsyncData(fetcher, []));

    await waitFor(() => expect(result.current.error?.message).toBe("falhou"));
    act(() => result.current.retry());
    await waitFor(() => expect(result.current.data).toBe("pronto"));
    expect(result.current.error).toBeNull();
  });

  it("drops an answer that arrives after a newer request", async () => {
    let resolveFirst: (value: string) => void = () => {};
    const fetcher = jest
      .fn()
      .mockReturnValueOnce(
        new Promise<string>((resolve) => {
          resolveFirst = resolve;
        }),
      )
      .mockResolvedValueOnce("novo");
    const { result, rerender } = renderHook(
      ({ key }) => useAsyncData(fetcher, [key]),
      { initialProps: { key: "a" } },
    );

    rerender({ key: "b" });
    await waitFor(() => expect(result.current.data).toBe("novo"));
    await act(async () => resolveFirst("velho"));
    expect(result.current.data).toBe("novo");
  });

  it("does not fetch while disabled", () => {
    const fetcher = jest.fn();
    const { result } = renderHook(() => useAsyncData(fetcher, [], false));
    expect(fetcher).not.toHaveBeenCalled();
    expect(result.current.loading).toBe(false);
  });
});
