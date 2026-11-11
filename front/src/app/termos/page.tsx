import { Box, Link, Typography } from "@mui/material";
import type { Metadata } from "next";
import type { ReactNode } from "react";
import { INSTITUTION_TERMS_VERSION } from "@/lib/consent/institutionTerms";

export const metadata: Metadata = {
  title: "Termos de Uso · DesconfIA",
  description:
    "Condições de uso do painel da instituição no DesconfIA, aceitas no cadastro.",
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

/**
 * Public Terms of Use of the institutional dashboard. Adapted from the
 * gameplate's text. The text still needs product and legal approval, and
 * the section that names who operates the service is missing until then.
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
          Painel da instituição · Versão{" "}
          {formatVersion(INSTITUTION_TERMS_VERSION)}
        </Typography>

        <Section title="O que é o painel">
          <Typography sx={{ mb: 2 }}>
            O DesconfIA é um jogo que treina profissionais a verificar respostas
            de IA antes de usá-las no trabalho. O painel da instituição é a área
            restrita onde uma instituição cadastrada acompanha o uso do jogo
            pelos seus próprios links.
          </Typography>
        </Section>

        <Section title="Quem pode se cadastrar">
          <Typography sx={{ mb: 2 }}>
            O cadastro é para instituições, representadas por uma pessoa
            autorizada a aceitar estes termos em nome delas. Ao concluir o
            cadastro, você declara ter essa autorização.
          </Typography>
          <Typography sx={{ mb: 2 }}>
            Jogar não exige cadastro, login nem dado pessoal.
          </Typography>
        </Section>

        <Section title="O que a conta guarda">
          <Box component="ul" sx={{ mt: 0 }}>
            <li>o e-mail da pessoa responsável, usado para entrar;</li>
            <li>
              o nome da instituição e um identificador derivado dele, que separa
              os dados de cada instituição;
            </li>
            <li>
              a senha, guardada só como hash argon2id e nunca em texto legível;
            </li>
            <li>a versão destes termos que foi aceita, com data e hora.</li>
          </Box>
        </Section>

        <Section title="O que o painel mostra">
          <Typography sx={{ mb: 2 }}>
            O painel mostra números agregados de uso do jogo atribuídos aos
            links da instituição. Ele não mostra nome, e-mail nem outro dado
            individual de quem joga.
          </Typography>
          <Typography sx={{ mb: 2 }}>
            Cada instituição vê só os próprios números.
          </Typography>
        </Section>

        <Section title="Uso aceitável">
          <Box component="ul" sx={{ mt: 0 }}>
            <li>manter a senha em sigilo;</li>
            <li>
              usar os números só para fins educacionais e de avaliação do uso do
              jogo;
            </li>
            <li>
              não tentar identificar jogadores nem acessar dados de outra
              instituição.
            </li>
          </Box>
          <Typography sx={{ mb: 2 }}>
            O descumprimento destes termos pode levar à suspensão do acesso.
          </Typography>
        </Section>

        <Section title="Alterações destes termos">
          <Typography sx={{ mb: 2 }}>
            Cada versão é identificada pela data de publicação. Quando uma
            revisão mudar o que está sendo acordado, o painel pede um novo
            aceite no próximo acesso.
          </Typography>
        </Section>

        <Typography sx={{ mt: 6 }}>
          <Link href="/">Voltar ao início</Link>
        </Typography>
      </Box>
    </Box>
  );
}
