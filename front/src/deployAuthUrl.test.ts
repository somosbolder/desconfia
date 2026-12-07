/**
 * @jest-environment node
 */
import { readFileSync } from "node:fs";
import { join } from "node:path";

/**
 * The standalone server sees every request at its listen address,
 * http://0.0.0.0:3000. NextAuth builds the redirect_uri it sends to Google
 * from that URL unless AUTH_URL gives it the public origin, and Google
 * refuses http://0.0.0.0:3000 with "Error 400: invalid_request".
 */

const ROOT = join(__dirname, "..", "..");

const STACKS = [
  { file: "compose.staging.yaml", origin: "https://staging.desconf-ia.com" },
  { file: "compose.production.yaml", origin: "https://desconf-ia.com" },
];

/** Default value of `- NAME=${NAME:-default}` in the compose file. */
function envDefault(compose: string, name: string): string | undefined {
  const pattern = new RegExp(`- ${name}=\\$\\{${name}:-([^}]+)\\}`);
  return compose.match(pattern)?.[1];
}

describe.each(STACKS)("$file", ({ file, origin }) => {
  const compose = readFileSync(join(ROOT, file), "utf8");

  it("hands the front the public origin as AUTH_URL", () => {
    expect(envDefault(compose, "AUTH_URL")).toBe(origin);
  });

  it("keeps AUTH_URL on the same origin the back sends in its e-mails", () => {
    expect(envDefault(compose, "FRONTEND_URL")).toBe(
      envDefault(compose, "AUTH_URL"),
    );
  });
});
