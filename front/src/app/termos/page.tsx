import { Alert, Box, Link, Typography } from "@mui/material";
import type { Metadata } from "next";
import type { ReactNode } from "react";
import { INSTITUTION_TERMS_VERSION } from "@/lib/consent/institutionTerms";

export const metadata: Metadata = {
  title: "Termos de Uso · DesconfIA",
  description: "Termos de Uso do DesconfIA e do painel da instituição.",
};

function formatVersion(isoDate: string): string {
  const [year, month, day] = isoDate.split("-");
  return `${day}/${month}/${year}`;
}

function Section({ title, children }: { title: string; children: ReactNode }) {
  return (
    <Box component="section" sx={{ mt: 4 }}>
      <Typography variant="h6" component="h2" sx={{ mb: 1 }}>
        {title}
      </Typography>
      {children}
    </Box>
  );
}

function Subsection({
  title,
  children,
}: {
  title: string;
  children: ReactNode;
}) {
  return (
    <Box sx={{ mt: 2 }}>
      <Typography variant="subtitle1" component="h3" sx={{ fontWeight: 700 }}>
        {title}
      </Typography>
      {children}
    </Box>
  );
}

function P({ children }: { children: ReactNode }) {
  return <Typography sx={{ mb: 1.5 }}>{children}</Typography>;
}

/**
 * Fields marked with brackets are facts only the Bolder or the client know.
 * They stay visible on purpose until legal review fills them in.
 */
const IDENTIFICATION: Array<[string, string]> = [
  [
    "Responsável pela plataforma",
    "[RAZÃO SOCIAL DO RESPONSÁVEL PELA PLATAFORMA]",
  ],
  ["CNPJ", "[CNPJ DO RESPONSÁVEL]"],
  ["Natureza jurídica", "[NATUREZA JURÍDICA DO RESPONSÁVEL]"],
  ["Endereço", "[ENDEREÇO DO RESPONSÁVEL]"],
  ["Jogo", "https://desconf-ia.com"],
  ["Painel da instituição", "https://desconf-ia.com/institution"],
  ["Suporte", "[E-MAIL OU CANAL DE SUPORTE]"],
  ["Privacidade", "[E-MAIL OU CANAL DE PRIVACIDADE]"],
  ["Encarregado de dados", "[NOME E CONTATO DO ENCARREGADO, SE APLICÁVEL]"],
  ["Vigência", "[DATA DE INÍCIO DE VIGÊNCIA]"],
];

/**
 * Public Terms of Use of DesconfIA and of the institutional dashboard,
 * structured after the legal draft of the Guardião da Cultura. Every fact
 * here describes what the code does today. Change the text together with the
 * behavior it describes, and read the note on INSTITUTION_TERMS_VERSION in
 * `@/lib/consent/institutionTerms` before publishing a material change.
 * Outside the middleware matcher, so reading it needs no session.
 */
export default function TermsOfUsePage() {
  return (
    <Box
      component="main"
      sx={{
        position: "fixed",
        inset: 0,
        overflowY: "auto",
        bgcolor: "background.default",
        px: 3,
        py: 6,
      }}
    >
      <Box
        component="article"
        sx={{ maxWidth: 760, mx: "auto", lineHeight: 1.7 }}
      >
        <Typography variant="h4" component="h1">
          Termos de Uso
        </Typography>
        <Typography variant="body2" sx={{ color: "text.secondary" }}>
          DesconfIA e painel da instituição · Versão{" "}
          {formatVersion(INSTITUTION_TERMS_VERSION)}
        </Typography>

        <Alert severity="warning" sx={{ mt: 3 }}>
          Minuta em revisão jurídica. Os campos entre colchetes ainda serão
          preenchidos.
        </Alert>

        <Section title="1. Identificação">
          <Box component="dl" sx={{ m: 0 }}>
            {IDENTIFICATION.map(([label, value]) => (
              <Box key={label} sx={{ display: "flex", gap: 1, mb: 0.5 }}>
                <Typography component="dt" sx={{ fontWeight: 700 }}>
                  {label}:
                </Typography>
                <Typography component="dd" sx={{ m: 0 }}>
                  {value}
                </Typography>
              </Box>
            ))}
          </Box>
        </Section>

        <Section title="2. Objeto e gratuidade">
          <P>
            Estes Termos tratam do acesso e do uso do DesconfIA, um jogo de
            treinamento sobre o uso crítico de inteligência artificial no
            trabalho, e do painel em que a instituição acompanha o treinamento.
          </P>
          <P>
            Jogar é gratuito e não exige conta. Os custos de internet,
            equipamentos e serviços de terceiros usados para acessar o jogo
            ficam com quem acessa.
          </P>
          <P>
            O tratamento de dados pessoais está descrito no{" "}
            <Link href="/privacidade">
              Aviso de Privacidade e Política de Cookies
            </Link>
            , que faz parte destes Termos.
          </P>
        </Section>

        <Section title="3. Cadastro e acesso institucional">
          <P>
            A pessoa que cadastra a instituição declara que pode agir em nome
            dela e que as informações fornecidas são verdadeiras e atuais.
          </P>
          <Subsection title="3.1 Cadastro">
            <P>
              O cadastro pode ser feito com e-mail e senha ou com uma conta
              Google. Com e-mail e senha, o formulário pede o nome da
              instituição, o e-mail, a senha e a confirmação da senha. A senha é
              guardada só como hash. O primeiro login exige a confirmação do
              e-mail, por um link enviado de no-reply@somosbolder.com. O link
              vale por 24 horas. Uma conta que não confirma o e-mail em 24 horas
              é apagada.
            </P>
            <P>
              Com a conta Google, o DesconfIA guarda o e-mail da conta Google. O
              nome da instituição é pedido no primeiro acesso.
            </P>
            <P>
              O endereço da instituição no painel é derivado do nome dela. O
              cadastro exige o aceite destes Termos, e o DesconfIA registra a
              versão aceita e a data do aceite.
            </P>
          </Subsection>
          <Subsection title="3.2 Liberação da conta">
            <P>
              Uma conta nova só entra no painel depois que a Bolder libera a
              conta. Enquanto a conta não é liberada, o login é recusado. Quando
              a conta é liberada, a instituição recebe um e-mail com o link do
              login.
            </P>
          </Subsection>
          <Subsection title="3.3 Uma conta por instituição">
            <P>
              Cada instituição usa uma única conta. O DesconfIA não verifica de
              forma automática o CNPJ, o vínculo nem os poderes de quem faz o
              cadastro. Não há fluxo de troca da pessoa responsável pela conta.
            </P>
          </Subsection>
          <Subsection title="3.4 Senha e sessão">
            <P>
              A redefinição de senha usa um link enviado ao e-mail da conta, de
              no-reply@somosbolder.com. O link vale por 30 minutos e funciona
              uma vez. Só o link mais recente funciona. A sessão no painel dura
              até 8 horas.
            </P>
          </Subsection>
          <Subsection title="3.5 Exclusão da conta">
            <P>
              A instituição pode excluir a própria conta no painel, na página
              Conta, confirmando a senha. A exclusão é imediata e apaga, de uma
              vez, a conta, os links de convite, os registros de aceite destes
              Termos e os resultados de jogo ligados à instituição. A exclusão
              não pode ser desfeita.
            </P>
          </Subsection>
        </Section>

        <Section title="4. Links de convite">
          <P>
            A instituição cria um link de convite para cada grupo, como uma
            equipe ou um setor. O link leva ao jogo e identifica a instituição e
            o grupo. Quem abre o link joga sem conta e sem informar nome ou
            e-mail.
          </P>
          <P>
            O resultado de quem jogou só é ligado à instituição e ao grupo do
            link se a pessoa aceitar a medição do treinamento no aviso de
            cookies. Vale o primeiro link aberto naquele navegador. A
            instituição pode apagar um link. Os resultados já registrados
            continuam ligados ao grupo.
          </P>
          <P>
            A instituição se compromete a enviar os links a quem participa do
            treinamento e a informar que o jogo mede os resultados de forma
            agregada.
          </P>
        </Section>

        <Section title="5. Painel e relatórios institucionais">
          <P>
            O painel mostra indicadores agregados do jogo: pessoas que jogaram,
            sessões, conclusão das fases e dos desafios, tentativas, acerto na
            primeira tentativa, duração e o funil de progressão. Os filtros são
            período, grupo e fase.
          </P>
          <P>
            O painel nunca mostra o resultado de uma pessoa. Um recorte com
            menos de 10 pessoas mostra só a contagem de pessoas e sessões, e os
            demais números ficam ocultos. Um desafio ou uma fase com menos de 10
            pessoas que começaram mostra só quantas começaram. Cada instituição
            vê apenas os dados ligados aos próprios links.
          </P>
          <P>
            Os indicadores refletem as interações registradas pelo jogo. Eles
            não são, sozinhos, certificação de aprendizagem, avaliação de
            desempenho nem garantia de resultado. É proibido usar o painel para
            tentar identificar uma pessoa ou para decisões discriminatórias.
          </P>
        </Section>

        <Section title="6. Crianças e adolescentes">
          <P>
            O DesconfIA é um treinamento para profissionais, oferecido por
            instituições a quem trabalha com elas. O jogo não pede nome, idade
            nem data de nascimento.
          </P>
          <P>[FAIXA ETÁRIA DO PÚBLICO E REGRA PARA MENORES DE 18 ANOS]</P>
        </Section>

        <Section title="7. Uso permitido">
          <P>
            O DesconfIA pode ser usado para treinamento e educação. É proibido
            acessar contas ou dados sem autorização, explorar falhas para causar
            dano, inserir código malicioso, interferir no serviço, criar links
            ou eventos falsos para alterar os indicadores ou usar os relatórios
            para fins ilícitos ou discriminatórios.
          </P>
        </Section>

        <Section title="8. Conteúdo e propriedade intelectual">
          <P>
            O código do DesconfIA deriva do projeto Guardião da Cultura, sob a
            licença MIT. A licença do código não cobre marcas, artes, imagens,
            músicas, fontes, textos e outros materiais do jogo. Cada material
            segue a autorização ou a licença própria.
          </P>
        </Section>

        <Section title="9. Disponibilidade, suspensão e responsabilidade">
          <P>
            O serviço pode passar por manutenção, correções, indisponibilidades
            ou alterações. Não há garantia de disponibilidade ininterrupta nem
            de resultado de treinamento específico.
          </P>
          <P>
            Fraude, uso indevido, risco à segurança ou violação destes Termos
            pode levar à restrição ou à suspensão proporcional do acesso, sem
            prejuízo das medidas previstas em lei.
          </P>
          <P>
            As responsabilidades por falhas, incidentes e danos são apuradas
            conforme a legislação aplicável e a participação de cada parte.
          </P>
        </Section>

        <Section title="10. Alterações e legislação aplicável">
          <P>
            Uma alteração relevante destes Termos indica a nova versão e a data
            de vigência. Quando a alteração exigir, o painel pede um novo aceite
            antes de liberar o acesso. Aplicam-se as leis brasileiras, sem
            prejuízo das normas obrigatórias de proteção do consumidor, de dados
            pessoais e de competência jurisdicional.
          </P>
        </Section>

        <Section title="11. Contato">
          <P>
            Dúvidas sobre estes Termos: [E-MAIL OU CANAL DE SUPORTE]. Pedidos
            sobre dados pessoais: [E-MAIL OU CANAL DE PRIVACIDADE].
          </P>
        </Section>

        <Typography sx={{ mt: 6 }}>
          <Link href="/">Voltar ao início</Link>
        </Typography>
      </Box>
    </Box>
  );
}
