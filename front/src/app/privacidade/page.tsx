import type { Metadata } from "next";
import type { CSSProperties, ReactNode } from "react";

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
 * the Terms of Use. Structured after the legal draft of the Guardião da
 * Cultura. The facts come from the code and from
 * `docs/tecnico/dicionario-de-dados.md`. Fields in brackets are facts only
 * the Bolder or the client know, and stay visible until legal review fills
 * them in. Change the text together with the behavior it describes.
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
      <h1>Aviso de privacidade e cookies</h1>
      <p>
        <strong>
          Minuta em revisão jurídica. Os campos entre colchetes ainda serão
          preenchidos.
        </strong>
      </p>
      <p>
        O DesconfIA é um jogo de treinamento. Quem joga não cria conta e não
        informa nome nem e-mail. Este aviso explica que dados o DesconfIA trata,
        para quê e por quanto tempo. Ele vale para o jogo em desconf-ia.com e
        para o painel da instituição.
      </p>

      <h2>1. Quem é o responsável</h2>
      <Table
        head={["Campo", "Informação"]}
        rows={[
          [
            "Responsável pelo tratamento",
            "[RAZÃO SOCIAL DO RESPONSÁVEL PELA PLATAFORMA]",
          ],
          ["CNPJ", "[CNPJ DO RESPONSÁVEL]"],
          ["Endereço", "[ENDEREÇO DO RESPONSÁVEL]"],
          ["Canal de privacidade", "[E-MAIL OU CANAL DE PRIVACIDADE]"],
          [
            "Encarregado de dados",
            "[NOME E CONTATO DO ENCARREGADO, SE APLICÁVEL]",
          ],
          ["Vigência", "[DATA DE INÍCIO DE VIGÊNCIA]"],
        ]}
      />

      <h2>2. Que dados tratamos</h2>
      <h3>De quem joga</h3>
      <ul>
        <li>
          Sempre, neste navegador: o progresso no jogo, as medalhas, as
          preferências de áudio e a sua escolha sobre cookies. Esses dados ficam
          no navegador.
        </li>
        <li>
          Com a medição do treinamento: um identificador anônimo, a sessão de
          jogo e os resultados de cada desafio, como tentativas, acertos e
          tempo. Se você abriu o jogo por um link de convite, também a
          instituição e o grupo desse link. Esses registros nunca levam texto
          digitado.
        </li>
        <li>
          Com o diagnóstico técnico: registros de uso no PostHog, como cliques,
          erros e medidas de desempenho da página, e a gravação da sessão,
          incluindo a tela do jogo. Os campos de texto ficam mascarados. Os
          códigos de uso único que aparecem nos links de e-mail são retirados
          antes do envio.
        </li>
        <li>
          Em sessões de pesquisa com a equipe, um código de participante, como
          P03, que a pessoa recebe da equipe. O código não leva nome nem e-mail.
        </li>
      </ul>
      <h3>Da instituição</h3>
      <ul>
        <li>
          O e-mail de login, o nome da instituição e o endereço dela no painel.
          Com e-mail e senha, a senha, guardada só como hash. Com a conta
          Google, o e-mail da conta Google.
        </li>
        <li>
          A versão dos Termos de Uso aceita e a data do aceite, a data do último
          login e o nome de cada grupo dos links de convite.
        </li>
        <li>
          Códigos de confirmação de e-mail, de redefinição de senha e de sessão,
          guardados só como hash.
        </li>
      </ul>

      <h2>3. Para que usamos e com que base legal</h2>
      <Table
        head={["Finalidade", "Base legal"]}
        rows={[
          [
            "Criar e manter a conta da instituição, liberar o acesso ao painel e enviar os e-mails de confirmação e de senha",
            "[BASE LEGAL. A CONFIRMAR NO PARECER JURÍDICO]",
          ],
          [
            "Medir o treinamento e mostrar os indicadores agregados no painel da instituição",
            "Consentimento, dado no aviso de cookies e revogável a qualquer momento. [CONFIRMAR NO PARECER JURÍDICO]",
          ],
          [
            "Encontrar erros e entender o uso do jogo pelo PostHog",
            "Consentimento, dado no aviso de cookies e revogável a qualquer momento. [CONFIRMAR NO PARECER JURÍDICO]",
          ],
          [
            "Manter o jogo funcionando, proteger o serviço contra abuso e guardar a escolha sobre cookies",
            "[BASE LEGAL. A CONFIRMAR NO PARECER JURÍDICO]",
          ],
          [
            "Atender pedidos de titulares e cumprir obrigações legais",
            "[BASE LEGAL. A CONFIRMAR NO PARECER JURÍDICO]",
          ],
        ]}
      />
      <p>
        Sem o consentimento, o jogo funciona do mesmo jeito. Nada da medição nem
        do diagnóstico é guardado ou enviado.
      </p>

      <h2>4. Quem vê e com quem compartilhamos</h2>
      <p>
        A instituição que enviou o link vê só números agregados por grupo. Um
        recorte com menos de 10 pessoas mostra só quantas pessoas jogaram, e os
        demais números ficam ocultos. A instituição nunca vê o resultado de uma
        pessoa nem acessa o banco de dados ou o PostHog.
      </p>
      <p>Os fornecedores abaixo tratam dados para o DesconfIA funcionar.</p>
      <Table
        head={["Fornecedor", "Para quê", "Onde"]}
        rows={[
          [
            "PostHog",
            "Diagnóstico técnico, só com o seu consentimento",
            "Estados Unidos",
          ],
          [
            "Google",
            "Login com Google, envio dos e-mails a partir de no-reply@somosbolder.com e entrega das fontes do site",
            "[REGIÃO A CONFIRMAR]",
          ],
          [
            "Cloudflare",
            "Entrada do tráfego do site, com HTTPS",
            "[REGIÃO A CONFIRMAR]",
          ],
          [
            "Contabo",
            "Servidor onde ficam o site, o back e o banco de dados",
            "[PAÍS DO SERVIDOR A CONFIRMAR]",
          ],
          [
            "ResponsiveVoice",
            "Leitura em voz dos textos do jogo. Recebe só o texto do jogo, pelo servidor",
            "[REGIÃO A CONFIRMAR]",
          ],
        ]}
      />
      <p>
        Transferência internacional: sim, para o PostHog, nos Estados Unidos.
        [MECANISMO JURÍDICO DA TRANSFERÊNCIA E REGIÕES DOS DEMAIS FORNECEDORES]
      </p>

      <h2>5. Por quanto tempo guardamos</h2>
      <p>
        Um cookie que vence não apaga, sozinho, os dados que já chegaram ao
        servidor ou ao PostHog.
      </p>
      <Table
        head={["Dado", "Prazo"]}
        rows={[
          [
            "Conta da instituição",
            "Enquanto a conta existir. Uma conta que não confirma o e-mail em 24 horas é apagada",
          ],
          [
            "Aceites dos Termos de Uso e links de convite",
            "Enquanto a conta existir. A exclusão da conta apaga os dois",
          ],
          [
            "Resultados do jogo ligados a uma instituição",
            "[PRAZO DE RETENÇÃO DOS RESULTADOS]. A exclusão da conta apaga na hora os resultados ligados a ela",
          ],
          [
            "Resultados do jogo sem link de convite",
            "[PRAZO DE RETENÇÃO DOS RESULTADOS]",
          ],
          [
            "Códigos de e-mail e de sessão",
            "O link de confirmação de e-mail vale 24 horas, o de redefinição de senha vale 30 minutos e a sessão no painel dura até 8 horas. [PRAZO PARA APAGAR OS CÓDIGOS VENCIDOS]",
          ],
          ["Dados no PostHog", "[PRAZO CONFIGURADO NO POSTHOG]"],
          ["Registros técnicos do servidor", "[PRAZO DOS REGISTROS]"],
          ["Cópias de segurança do banco", "[PRAZO DAS CÓPIAS DE SEGURANÇA]"],
        ]}
      />

      <h2>6. Seus direitos</h2>
      <p>
        Você pode pedir a confirmação do tratamento, o acesso, a correção e,
        quando couber, a eliminação, a anonimização, o bloqueio, a
        portabilidade, a oposição e a revogação do consentimento. Os pedidos vão
        para [E-MAIL OU CANAL DE PRIVACIDADE].
      </p>
      <p>
        Quem joga pode retirar a medição e o diagnóstico a qualquer momento, no
        botão abaixo. Ao retirar a medição, o identificador anônimo é apagado
        deste navegador. Como esse identificador não é ligado a nome nem a
        e-mail, o DesconfIA não consegue achar os resultados de uma pessoa a
        partir de um pedido. [PROCEDIMENTO PARA PEDIDOS DE QUEM JOGA]
      </p>
      <p>
        A instituição pode excluir a própria conta no painel, na página Conta. A
        exclusão é imediata. [PRAZO PARA PEDIDOS RECEBIDOS PELO CANAL DE
        PRIVACIDADE]
      </p>

      <h2>7. Crianças e adolescentes</h2>
      <p>
        O DesconfIA é um treinamento para profissionais, oferecido por
        instituições a quem trabalha com elas. O jogo não pede nome, idade nem
        data de nascimento. [FAIXA ETÁRIA DO PÚBLICO E REGRA PARA MENORES DE 18
        ANOS]
      </p>

      <h2>8. Segurança</h2>
      <ul>
        <li>Senhas guardadas com hash Argon2id.</li>
        <li>
          Confirmação obrigatória do e-mail no cadastro com senha, por link de
          uso único.
        </li>
        <li>
          Limite de tentativas no cadastro, no login, na redefinição de senha e
          na exclusão da conta.
        </li>
        <li>Conta nova só entra no painel depois da liberação da Bolder.</li>
        <li>
          Cada instituição consulta só os próprios dados. O cookie do convite é
          assinado, para ninguém atribuir resultados a outra instituição.
        </li>
        <li>O banco de dados não fica exposto à internet.</li>
        <li>Tráfego com HTTPS pela Cloudflare.</li>
        <li>
          Os registros técnicos do servidor escondem o IP de quem joga, os
          cookies e os tokens.
        </li>
      </ul>
      <p>[PROCEDIMENTO DE RESPOSTA A INCIDENTES]</p>

      <h2>9. Cookies e armazenamento no navegador</h2>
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
            "Identificador anônimo de quem joga, ligado aos resultados",
            "Só com a medição",
            "400 dias",
          ],
          [
            "gp_invite",
            "Instituição e grupo do primeiro link de convite aberto, com assinatura",
            "Só com a medição",
            "400 dias",
          ],
          [
            "ph_*_posthog",
            "Identidade e sessão do PostHog",
            "Só com o diagnóstico",
            "Padrão do PostHog. [DURAÇÃO A CONFIRMAR]",
          ],
          [
            "authjs.session-token",
            "Sessão no painel da instituição",
            "Só no login da instituição",
            "Até 8 horas",
          ],
          [
            "authjs.csrf-token e authjs.callback-url",
            "Proteção do login da instituição e página de retorno depois dele",
            "Só no login da instituição",
            "Sessão do navegador",
          ],
        ]}
      />
      <p>
        O jogo também usa o armazenamento local do navegador para o progresso,
        as medalhas, as preferências de áudio, os tutoriais vistos e o convite
        que espera a sua escolha sobre cookies. Com a medição, guarda ali a fila
        de resultados ainda não enviados. Com o diagnóstico, o PostHog também
        usa esse armazenamento. A sessão de jogo fica no armazenamento da aba.
      </p>
      <p>
        Os cookies necessários ficam sempre ativos. A medição e o diagnóstico
        começam desligados e só ligam se você aceitar. Ao retirar o diagnóstico,
        os cookies do PostHog são apagados. Você também pode apagar cookies pelo
        navegador. Bloquear os cookies do login impede o acesso ao painel.
      </p>
      <button type="button" data-cc="show-preferencesModal">
        Mudar minhas escolhas
      </button>

      <h2>10. Mudanças neste aviso</h2>
      <p>
        Uma mudança relevante indica a nova vigência e, quando necessário, pede
        uma nova escolha. Continuar usando o jogo não autoriza finalidades
        novas.
      </p>
    </main>
  );
}
