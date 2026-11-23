import type { Metadata } from "next";

export const metadata: Metadata = { title: "Aviso de privacidade · DesconfIA" };

/**
 * Privacy notice linked from the cookie banner. The facts come from
 * `docs/tecnico/dicionario-de-dados.md`. The legal wording and the contact
 * still need the product owner's review.
 */
export default function PrivacyPage() {
  return (
    <main
      style={{
        maxWidth: 680,
        margin: "0 auto",
        padding: "32px 16px",
        fontFamily: "Inter, system-ui, sans-serif",
        lineHeight: 1.6,
        height: "100vh",
        overflowY: "auto",
        boxSizing: "border-box",
      }}
    >
      <h1>Aviso de privacidade</h1>
      <p>
        O DesconfIA é um jogo de treinamento. Quem joga não cria conta e não
        informa nome nem e-mail.
      </p>
      <h2>O que guardamos</h2>
      <ul>
        <li>
          Sempre: o seu progresso no jogo, neste navegador, e a sua escolha
          sobre cookies.
        </li>
        <li>
          Com a medição do treinamento: um identificador anônimo e os resultados
          de cada desafio, como tentativas, acertos e tempo. Esses registros
          nunca levam texto digitado.
        </li>
        <li>
          Com o diagnóstico técnico: registros de uso e a gravação da sessão no
          PostHog, com os campos de texto mascarados.
        </li>
      </ul>
      <h2>Quem vê</h2>
      <p>
        A instituição que enviou o link vê só números agregados por grupo, e só
        de grupos com 10 pessoas ou mais. Ela nunca vê o resultado de uma
        pessoa.
      </p>
      <h2>Por quanto tempo</h2>
      <p>
        Os resultados ficam guardados por até 24 meses. Se a instituição excluir
        a conta, os resultados ligados a ela são apagados na hora.
      </p>
      <h2>Sua escolha</h2>
      <p>
        Você pode mudar o que aceitou a qualquer momento. Ao retirar a medição,
        o identificador anônimo é apagado deste navegador.
      </p>
      <button type="button" data-cc="show-preferencesModal">
        Mudar minhas escolhas
      </button>
    </main>
  );
}
