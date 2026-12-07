import type { Metadata } from "next";
import type { CSSProperties, ReactNode } from "react";
import { ConsentBanner } from "@/components/ConsentBanner";
import { ConsentPreferencesButton } from "@/components/ConsentPreferencesButton";

export const metadata: Metadata = {
  title: "Aviso de privacidade · DesconfIA",
};

const cellStyle: CSSProperties = {
  border: "1px solid #ccc",
  padding: "6px 8px",
  textAlign: "left",
  verticalAlign: "top",
};

function Table({ head, rows }: { head: string[]; rows: ReactNode[][] }) {
  return (
    <div style={{ overflowX: "auto" }}>
      <table style={{ borderCollapse: "collapse", width: "100%" }}>
        <thead>
          <tr>
            {head.map((cell) => (
              <th key={cell} style={cellStyle}>
                {cell}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.map((row) => (
            <tr key={String(row[0])}>
              {row.map((cell, index) => (
                // biome-ignore lint/suspicious/noArrayIndexKey: static table
                <td key={index} style={cellStyle}>
                  {cell}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

/**
 * Privacy notice and cookie policy, linked from the cookie banner and from
 * the Terms of Use. It keeps what LGPD art. 9 and art. 41 ask for and the
 * cookie inventory, and nothing else. The facts come from the code and from
 * `docs/tecnico/dicionario-de-dados.md`. Fields in brackets are facts only
 * the Bolder or the client know, and stay visible until legal review fills
 * them in. Change the text together with the behavior it describes. It
 * mounts the banner, which the "Mudar minhas escolhas" button reopens.
 */
export default function PrivacyPage() {
  return (
    <main
      style={{
        maxWidth: 760,
        margin: "0 auto",
        padding: "32px 16px",
        fontFamily: "Inter, system-ui, sans-serif",
        lineHeight: 1.6,
        height: "100vh",
        overflowY: "auto",
        boxSizing: "border-box",
      }}
    >
      <ConsentBanner />
      <h1>Aviso de privacidade e cookies</h1>
      <p>
        <strong>
          Minuta em revisão jurídica. Os campos entre colchetes ainda serão
          preenchidos.
        </strong>
      </p>
      <p>
        Quem joga o DesconfIA não cria conta e não informa nome nem e-mail. Este
        aviso explica que dados tratamos, para quê e por quanto tempo, no jogo e
        no painel da instituição.
      </p>

      <h2>1. Quem é o responsável</h2>
      <Table
        head={["Campo", "Informação"]}
        rows={[
          ["Responsável pelo tratamento", "Instituto 42 Rio"],
          ["CNPJ", "36.233.390/0001-97"],
          ["Canal de privacidade", "producao@somosbolder.com.br"],
          [
            "Encarregado de dados",
            "[NOME E CONTATO DO ENCARREGADO, SE APLICÁVEL]",
          ],
        ]}
      />

      <h2>2. Que dados tratamos e para quê</h2>
      <Table
        head={["Dados", "Para quê", "Base legal"]}
        rows={[
          [
            "Medição: identificador anônimo, resultados dos desafios e, se você veio por um link de convite, a instituição e o grupo",
            "Mostrar números agregados no painel da instituição",
            "Consentimento, no aviso de cookies",
          ],
          [
            "Diagnóstico: cliques, erros e gravação da sessão, com os campos de texto mascarados",
            "Encontrar erros e melhorar o jogo",
            "Consentimento, no aviso de cookies",
          ],
          [
            "Conta da instituição: e-mail, nome da instituição, senha guardada só como hash e o aceite dos Termos",
            "Manter a conta e o acesso ao painel",
            "[BASE LEGAL. A CONFIRMAR NO PARECER JURÍDICO]",
          ],
        ]}
      />
      <p>
        Sem o consentimento, o jogo funciona do mesmo jeito e nada da medição
        nem do diagnóstico é enviado. A instituição nunca vê o resultado de uma
        pessoa, só números agregados.
      </p>

      <h2>3. Com quem compartilhamos</h2>
      <p>
        Usamos fornecedores de hospedagem, de envio de e-mail, de login com
        Google e de análise de uso. Eles tratam os dados só para o DesconfIA
        funcionar. A análise de uso, pelo PostHog, fica nos Estados Unidos.
        [MECANISMO JURÍDICO DA TRANSFERÊNCIA INTERNACIONAL]
      </p>

      <h2>4. Por quanto tempo guardamos</h2>
      <Table
        head={["Dado", "Prazo"]}
        rows={[
          [
            "Conta da instituição",
            "Enquanto a conta existir. A exclusão apaga também os resultados ligados a ela",
          ],
          [
            "Resultados do jogo",
            "Até 24 meses depois da última partida. Depois disso, são apagados",
          ],
          [
            "Diagnóstico no PostHog",
            "Gravações de sessão: 30 dias. Demais eventos: até 12 meses",
          ],
        ]}
      />

      <h2>5. Seus direitos</h2>
      <p>
        Você pode pedir a confirmação do tratamento, o acesso, a correção, a
        eliminação, a portabilidade e a revogação do consentimento, entre os
        demais direitos do art. 18 da LGPD. Os pedidos vão para
        producao@somosbolder.com.br.
      </p>
      <p>
        Quem joga pode retirar o consentimento a qualquer momento, no botão no
        fim desta página. Como o identificador não tem nome nem e-mail, não
        conseguimos achar os resultados de uma pessoa a partir de um pedido.
      </p>

      <h2>6. Crianças e adolescentes</h2>
      <p>
        O DesconfIA é um treinamento para profissionais e não pede idade. [FAIXA
        ETÁRIA DO PÚBLICO E REGRA PARA MENORES DE 18 ANOS]
      </p>

      <h2>7. Cookies</h2>
      <Table
        head={["Nome", "Para quê", "Quando", "Duração"]}
        rows={[
          [
            "cc_cookie",
            "Guarda a sua escolha sobre cookies",
            "Sempre",
            "182 dias",
          ],
          [
            "gp_distinct_id",
            "Identificador anônimo ligado aos resultados",
            "Só com a medição",
            "400 dias",
          ],
          [
            "gp_invite",
            "Instituição e grupo do link de convite",
            "Só com a medição",
            "400 dias",
          ],
          [
            "ph_*_posthog",
            "Sessão do PostHog",
            "Só com o diagnóstico",
            "365 dias",
          ],
          [
            "authjs.*",
            "Login no painel da instituição",
            "Só no login da instituição",
            "Até 8 horas",
          ],
        ]}
      />
      <p>
        O jogo também guarda no navegador o progresso, as medalhas e as
        preferências de áudio. A medição e o diagnóstico começam desligados e só
        ligam se você aceitar.
      </p>
      <ConsentPreferencesButton />

      <p style={{ marginTop: 32 }}>
        Vigência: [DATA EM QUE O TEXTO FOR PUBLICADO EM PRODUÇÃO]. Uma mudança
        relevante traz uma nova vigência e, quando necessário, pede uma nova
        escolha.
      </p>
    </main>
  );
}
