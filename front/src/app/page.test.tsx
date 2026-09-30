import HomePage from "./page";

const redirect = jest.fn();

jest.mock("next/navigation", () => ({
  redirect: (url: string) => redirect(url),
}));

describe("HomePage", () => {
  beforeEach(() => redirect.mockClear());

  it("redirects to the game", async () => {
    await HomePage({ searchParams: Promise.resolve({}) });
    expect(redirect).toHaveBeenCalledWith("/game");
  });

  it("keeps the query string", async () => {
    await HomePage({
      searchParams: Promise.resolve({ level: "level_01", tag: ["a", "b"] }),
    });
    expect(redirect).toHaveBeenCalledWith("/game?level=level_01&tag=a&tag=b");
  });
});
