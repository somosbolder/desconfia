import {
  CONSENT_COOKIE,
  consentedCategories,
  hasBrowserConsent,
  MEASUREMENT,
} from "./categories";

function cookieValue(categories: string[]): string {
  return encodeURIComponent(JSON.stringify({ categories, revision: 0 }));
}

describe("consentedCategories", () => {
  it("reads the categories of a cc_cookie value", () => {
    expect(
      consentedCategories(cookieValue(["necessary", "measurement"])),
    ).toEqual(["necessary", "measurement"]);
  });

  it("returns nothing for a missing or broken cookie", () => {
    expect(consentedCategories(undefined)).toEqual([]);
    expect(consentedCategories("%7Bbroken")).toEqual([]);
    expect(
      consentedCategories(encodeURIComponent('{"categories":"x"}')),
    ).toEqual([]);
  });
});

describe("hasBrowserConsent", () => {
  afterEach(() => {
    // biome-ignore lint/suspicious/noDocumentCookie: test setup
    document.cookie = `${CONSENT_COOKIE}=; max-age=0; path=/`;
  });

  it("is false before any choice", () => {
    expect(hasBrowserConsent(MEASUREMENT)).toBe(false);
  });

  it("is true for an accepted category", () => {
    // biome-ignore lint/suspicious/noDocumentCookie: test setup
    document.cookie = `${CONSENT_COOKIE}=${cookieValue(["necessary", "measurement"])}; path=/`;
    expect(hasBrowserConsent(MEASUREMENT)).toBe(true);
    expect(hasBrowserConsent("analytics")).toBe(false);
  });
});
