"use client";

import * as CookieConsent from "vanilla-cookieconsent";

/**
 * Reopens the consent preferences. It calls the library on click instead of
 * using `data-cc`, because `CookieConsent.run()` binds `data-cc` only once
 * and a remounted button would lose the listener. Needs a mounted
 * `ConsentBanner`.
 */
export function ConsentPreferencesButton() {
  return (
    <button
      type="button"
      aria-haspopup="dialog"
      onClick={() => CookieConsent.showPreferences()}
    >
      Mudar minhas escolhas
    </button>
  );
}
