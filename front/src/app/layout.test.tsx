import { isValidElement, type ReactNode } from "react";
import { ConsentBanner } from "@/components/ConsentBanner";
import RootLayout from "./layout";

/** True when `type` appears anywhere in the element tree of `node`. */
function mounts(node: ReactNode, type: unknown): boolean {
  if (Array.isArray(node)) return node.some((child) => mounts(child, type));
  if (!isValidElement<{ children?: ReactNode }>(node)) return false;
  return node.type === type || mounts(node.props.children, type);
}

describe("RootLayout", () => {
  it("leaves the cookie banner to the player routes", () => {
    // The root layout wraps /institution, /login, /register and every other
    // route, so the banner must not be mounted here.
    const tree = RootLayout({ children: <p>Página</p> });

    expect(mounts(tree, ConsentBanner)).toBe(false);
  });
});
