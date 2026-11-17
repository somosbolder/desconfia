import { fireEvent, render, screen } from "@testing-library/react";
import { getProviders, signIn } from "next-auth/react";
import { GoogleSignInButton } from "./GoogleSignInButton";

jest.mock("next-auth/react", () => ({
  getProviders: jest.fn(),
  signIn: jest.fn(),
}));

const getProvidersMock = getProviders as jest.Mock;
const signInMock = signIn as jest.Mock;

beforeEach(() => {
  getProvidersMock.mockReset();
  signInMock.mockReset();
});

describe("GoogleSignInButton", () => {
  it("renders nothing when the server has no Google provider", async () => {
    getProvidersMock.mockResolvedValue({ credentials: {} });
    render(<GoogleSignInButton />);

    await Promise.resolve();
    expect(screen.queryByRole("button")).toBeNull();
  });

  it("starts the Google sign-in, back to the dashboard", async () => {
    getProvidersMock.mockResolvedValue({ credentials: {}, google: {} });
    render(<GoogleSignInButton label="Cadastrar com Google" />);

    fireEvent.click(
      await screen.findByRole("button", { name: "Cadastrar com Google" }),
    );

    expect(signInMock).toHaveBeenCalledWith("google", {
      redirectTo: "/institution",
    });
  });
});
