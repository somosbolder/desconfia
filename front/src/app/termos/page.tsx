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

function P({ children }: { children: ReactNode }) {
  return <Typography sx={{ mb: 1.5 }}>{children}</Typography>;
}

/**
 * Fields marked with brackets are facts only the Bolder or the client know.
 * They stay visible on purpose until legal review fills them in.
 */
const IDENTIFICATION: Array<[string, string]> = [
  ["Responsável pela plataforma", "Instituto 42 Rio"],
  ["CNPJ", "36.233.390/0001-97"],
  [
    "Endereço",
    "Avenida Oscar Niemeyer, 2000, bloco 1, sala 301, Santo Cristo, Rio de Janeiro/RJ, CEP 20220-297",
  ],
  ["Suporte", "[E-MAIL OU CANAL DE SUPORTE]"],
];

/**
 * Public Terms of Use of DesconfIA and of the institutional dashboard. The
 * text keeps only what the institution needs to know to accept it, and
 * leaves out operational details such as link expirations, which would go
 * stale when the code changes. Read the note on INSTITUTION_TERMS_VERSION in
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

        <Section title="1. Quem oferece o serviço">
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

        <Section title="2. O serviço">
          <P>
            O DesconfIA é um jogo de treinamento sobre o uso crítico de
            inteligência artificial no trabalho. A instituição cria uma conta,
            envia links de convite a quem vai jogar e acompanha o treinamento
            num painel. Jogar é gratuito e não exige conta.
          </P>
          <P>
            O tratamento de dados pessoais está no{" "}
            <Link href="/privacidade">
              Aviso de Privacidade e Política de Cookies
            </Link>
            , que faz parte destes Termos.
          </P>
        </Section>

        <Section title="3. Conta da instituição">
          <P>
            Quem cadastra a instituição declara que pode agir em nome dela e que
            as informações do cadastro são verdadeiras. Cada instituição usa uma
            única conta. A conta só entra no painel depois que o Instituto 42
            Rio libera o acesso.
          </P>
          <P>
            A instituição pode excluir a conta a qualquer momento, no painel. A
            exclusão é imediata, não pode ser desfeita e apaga os links de
            convite e os resultados ligados à instituição.
          </P>
        </Section>

        <Section title="4. Links de convite e painel">
          <P>
            Quem abre um link de convite joga sem conta e sem informar nome ou
            e-mail. O resultado só fica ligado à instituição se a pessoa aceitar
            a medição do treinamento no aviso de cookies. A instituição se
            compromete a avisar quem participa que o jogo mede os resultados de
            forma agregada.
          </P>
          <P>
            O painel mostra só números agregados e nunca o resultado de uma
            pessoa. Os números de grupos pequenos ficam ocultos. Os indicadores
            não são certificação nem avaliação de desempenho. É proibido usar o
            painel para tentar identificar alguém ou para decisões
            discriminatórias.
          </P>
        </Section>

        <Section title="5. Uso permitido">
          <P>
            É proibido acessar contas ou dados sem autorização, explorar falhas,
            interferir no serviço ou forjar acessos para alterar os indicadores.
            O uso indevido pode levar à suspensão do acesso.
          </P>
        </Section>

        <Section title="6. Propriedade intelectual">
          <P>
            Marcas, artes, imagens, músicas, textos e demais materiais do jogo
            pertencem aos seus titulares. Usar o DesconfIA não transfere nenhum
            desses direitos.
          </P>
        </Section>

        <Section title="7. Disponibilidade e responsabilidade">
          <P>
            O serviço pode passar por manutenção e ficar fora do ar. Não há
            garantia de disponibilidade contínua nem de resultado do
            treinamento. A responsabilidade de cada parte segue a legislação
            aplicável.
          </P>
        </Section>

        <Section title="8. Alterações, lei aplicável e contato">
          <P>
            Uma alteração relevante destes Termos traz uma nova versão. Quando a
            alteração exigir, o painel pede um novo aceite antes de liberar o
            acesso. Aplicam-se as leis brasileiras. Dúvidas: [E-MAIL OU CANAL DE
            SUPORTE].
          </P>
        </Section>

        <Typography sx={{ mt: 6 }}>
          <Link href="/">Voltar ao início</Link>
        </Typography>
      </Box>
    </Box>
  );
}
