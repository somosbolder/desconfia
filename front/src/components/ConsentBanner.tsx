"use client";

import "vanilla-cookieconsent/dist/cookieconsent.css";
import { useEffect } from "react";
import * as CookieConsent from "vanilla-cookieconsent";
import {
  CONSENT_CHANGED_EVENT,
  CONSENT_COOKIE,
  DIAGNOSTICS,
  MEASUREMENT,
  NECESSARY,
} from "@/lib/consent/categories";
import { clearGameEventQueue, flushGameEventQueue } from "@/lib/gameEventsApi";

/**
 * Asks for consent before the game stores or sends anything that is not
 * needed to play. Built on `vanilla-cookieconsent`. The choice blocks the
 * page once, so the events of the first challenge already follow it.
 * `data-cc="show-preferencesModal"` on any element reopens the choice.
 */
export function ConsentBanner() {
  useEffect(() => {
    void CookieConsent.run({
      cookie: { name: CONSENT_COOKIE, sameSite: "Lax", expiresAfterDays: 182 },
      disablePageInteraction: true,
      guiOptions: {
        consentModal: { layout: "box", position: "bottom right" },
        preferencesModal: { layout: "box" },
      },
      categories: {
        [NECESSARY]: { enabled: true, readOnly: true },
        [MEASUREMENT]: {},
        [DIAGNOSTICS]: {
          autoClear: { cookies: [{ name: /^ph_/ }] },
        },
      },
      // Runs on the first choice and on every load that already has one.
      onConsent: () => {
        applyMeasurementConsent();
        notify();
      },
      onChange: ({ changedCategories }) => {
        if (changedCategories.includes(MEASUREMENT)) applyMeasurementConsent();
        notify();
      },
      language: {
        default: "pt",
        translations: { pt: TEXTS },
      },
    });
  }, []);

  return null;
}

function notify() {
  window.dispatchEvent(new Event(CONSENT_CHANGED_EVENT));
}

/**
 * The anonymous player id is HttpOnly, so the server sets and clears it.
 * Accepting sends the events queued while the page was open. Withdrawing
 * drops them.
 */
function applyMeasurementConsent() {
  if (CookieConsent.acceptedCategory(MEASUREMENT)) {
    void fetch("/api/player", { method: "POST", credentials: "same-origin" })
      .then(() => flushGameEventQueue())
      .catch(() => undefined);
  } else {
    clearGameEventQueue();
    void fetch("/api/player", {
      method: "DELETE",
      credentials: "same-origin",
    }).catch(() => undefined);
  }
}

const TEXTS: CookieConsent.Translation = {
  consentModal: {
    title: "Antes de jogar",
    description:
      'O DesconfIA mede o seu jogo para a instituição que enviou o link, sempre de forma agregada e sem nome ou e-mail. Você escolhe o que aceita. <a href="/privacidade">Aviso de privacidade</a>',
    acceptAllBtn: "Aceitar tudo",
    acceptNecessaryBtn: "Só o necessário",
    showPreferencesBtn: "Escolher",
  },
  preferencesModal: {
    title: "Suas escolhas",
    acceptAllBtn: "Aceitar tudo",
    acceptNecessaryBtn: "Só o necessário",
    savePreferencesBtn: "Salvar",
    closeIconLabel: "Fechar",
    sections: [
      {
        title: "Necessários",
        description:
          "Guardam o seu progresso no jogo neste navegador e esta escolha. Sem eles o jogo não funciona.",
        linkedCategory: NECESSARY,
      },
      {
        title: "Medição do treinamento",
        description:
          "Um identificador anônimo e os seus resultados em cada desafio, como tentativas, acertos e tempo. A instituição vê só números agregados de grupos com 10 pessoas ou mais.",
        linkedCategory: MEASUREMENT,
      },
      {
        title: "Diagnóstico técnico",
        description:
          "Registros de uso e gravação da sessão no PostHog, para a equipe encontrar erros. Campos de texto ficam mascarados.",
        linkedCategory: DIAGNOSTICS,
      },
      {
        title: "Mais informações",
        description: 'Leia o <a href="/privacidade">aviso de privacidade</a>.',
      },
    ],
  },
};
