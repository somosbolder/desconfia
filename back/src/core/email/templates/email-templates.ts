import type { PendingAccountSummary } from "../interfaces/email-service.interface";

export interface EmailTemplate {
  subject: string;
  html: string;
  text: string;
}

function escapeHtml(unsafe: string): string {
  return unsafe
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#039;");
}

/**
 * Plain layout with inline styles, since many e-mail clients drop `<style>`.
 * The gameplate's branded layout pulled a logo from the front; this one has
 * no images, so it reads the same with remote images blocked.
 */
function layout(title: string, body: string): string {
  return `<!DOCTYPE html>
<html lang="pt-BR">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>${escapeHtml(title)}</title>
</head>
<body style="margin:0;padding:24px;background-color:#f5f5f5;font-family:Arial,Helvetica,sans-serif;color:#1a1a1a;">
  <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="max-width:560px;margin:0 auto;background-color:#ffffff;border-radius:8px;">
    <tr>
      <td style="padding:24px 24px 0;">
        <p style="margin:0;font-size:20px;font-weight:700;">DesconfIA</p>
        <p style="margin:4px 0 0;font-size:16px;color:#555555;">${escapeHtml(title)}</p>
      </td>
    </tr>
    <tr>
      <td style="padding:24px;font-size:16px;line-height:1.5;">
        ${body}
      </td>
    </tr>
  </table>
</body>
</html>`;
}

/** "24 horas" reads better than "1440 minutos" in the e-mail. */
function formatDuration(minutes: number): string {
  if (minutes % 60 !== 0) return `${minutes} minutos`;
  const hours = minutes / 60;
  return hours === 1 ? "1 hora" : `${hours} horas`;
}

export const emailTemplates = {
  emailVerification(
    verifyUrl: string,
    expiresInMinutes: number,
  ): EmailTemplate {
    const safeUrl = escapeHtml(verifyUrl);
    const duration = formatDuration(expiresInMinutes);
    return {
      subject: "Confirme o e-mail da sua conta no DesconfIA",
      html: layout(
        "Confirmação de e-mail",
        `<p style="margin:0 0 16px;">Olá!</p>
        <p style="margin:0 0 16px;">A conta da sua instituição no DesconfIA foi criada. Para entrar no painel, confirme este e-mail pelo botão abaixo.</p>
        <p style="margin:24px 0;text-align:center;">
          <a href="${safeUrl}" style="display:inline-block;padding:12px 28px;background-color:#1a1a1a;color:#ffffff;text-decoration:none;border-radius:6px;font-weight:700;">Confirmar e-mail</a>
        </p>
        <p style="margin:0 0 16px;font-size:14px;color:#555555;">Se o botão não funcionar, copie este endereço no navegador:<br><a href="${safeUrl}" style="color:#1a1a1a;word-break:break-all;">${safeUrl}</a></p>
        <p style="margin:0 0 16px;font-size:14px;color:#555555;">O link vale por ${duration} e só pode ser usado uma vez. Se você não pediu este cadastro, ignore este e-mail.</p>`,
      ),
      text: [
        "Olá!",
        "",
        "A conta da sua instituição no DesconfIA foi criada.",
        "Para entrar no painel, confirme este e-mail abrindo este endereço:",
        verifyUrl,
        "",
        `O link vale por ${duration} e só pode ser usado uma vez.`,
        "Se você não pediu este cadastro, ignore este e-mail.",
      ].join("\n"),
    };
  },

  passwordReset(resetUrl: string, expiresInMinutes: number): EmailTemplate {
    const safeUrl = escapeHtml(resetUrl);
    return {
      subject: "Redefinição de senha do DesconfIA",
      html: layout(
        "Redefinição de senha",
        `<p style="margin:0 0 16px;">Olá!</p>
        <p style="margin:0 0 16px;">Recebemos um pedido para redefinir a senha da conta da sua instituição no DesconfIA. Para criar uma nova senha, use o botão abaixo.</p>
        <p style="margin:24px 0;text-align:center;">
          <a href="${safeUrl}" style="display:inline-block;padding:12px 28px;background-color:#1a1a1a;color:#ffffff;text-decoration:none;border-radius:6px;font-weight:700;">Criar nova senha</a>
        </p>
        <p style="margin:0 0 16px;font-size:14px;color:#555555;">Se o botão não funcionar, copie este endereço no navegador:<br><a href="${safeUrl}" style="color:#1a1a1a;word-break:break-all;">${safeUrl}</a></p>
        <p style="margin:0 0 16px;font-size:14px;color:#555555;">O link vale por ${expiresInMinutes} minutos e só pode ser usado uma vez. Se você não pediu a redefinição, ignore este e-mail: a senha atual continua valendo.</p>`,
      ),
      text: [
        "Olá!",
        "",
        "Recebemos um pedido para redefinir a senha da conta da sua instituição no DesconfIA.",
        "Para criar uma nova senha, abra este endereço:",
        resetUrl,
        "",
        `O link vale por ${expiresInMinutes} minutos e só pode ser usado uma vez.`,
        "Se você não pediu a redefinição, ignore este e-mail: a senha atual continua valendo.",
      ].join("\n"),
    };
  },

  approvalRequest(account: PendingAccountSummary): EmailTemplate {
    const name = account.institutionName ?? "ainda sem nome";
    const via = account.via === "google" ? "conta Google" : "e-mail e senha";
    return {
      subject: `Instituição aguardando liberação no DesconfIA: ${account.email}`,
      html: layout(
        "Instituição aguardando liberação",
        `<p style="margin:0 0 16px;">Uma instituição nova pediu acesso ao painel do DesconfIA.</p>
        <p style="margin:0 0 16px;">E-mail: ${escapeHtml(account.email)}<br>Instituição: ${escapeHtml(name)}<br>Cadastro: ${via}</p>
        <p style="margin:0 0 16px;">Para liberar o acesso, rode este comando no terminal do serviço <code>back</code> no Coolify:</p>
        <p style="margin:0 0 16px;padding:12px;background-color:#f5f5f5;font-family:monospace;font-size:14px;word-break:break-all;">${escapeHtml(account.approveCommand)}</p>
        <p style="margin:0 0 16px;font-size:14px;color:#555555;">A instituição recebe um e-mail quando a conta é liberada. Se o pedido não for de um cliente, não faça nada: a conta continua sem acesso.</p>`,
      ),
      text: [
        "Uma instituição nova pediu acesso ao painel do DesconfIA.",
        "",
        `E-mail: ${account.email}`,
        `Instituição: ${name}`,
        `Cadastro: ${via}`,
        "",
        "Para liberar o acesso, rode este comando no terminal do serviço back no Coolify:",
        account.approveCommand,
        "",
        "A instituição recebe um e-mail quando a conta é liberada.",
        "Se o pedido não for de um cliente, não faça nada: a conta continua sem acesso.",
      ].join("\n"),
    };
  },

  accountApproved(loginUrl: string): EmailTemplate {
    const safeUrl = escapeHtml(loginUrl);
    return {
      subject: "Sua conta no DesconfIA foi liberada",
      html: layout(
        "Conta liberada",
        `<p style="margin:0 0 16px;">Olá!</p>
        <p style="margin:0 0 16px;">A Bolder liberou a conta da sua instituição no DesconfIA. Você já pode entrar no painel.</p>
        <p style="margin:24px 0;text-align:center;">
          <a href="${safeUrl}" style="display:inline-block;padding:12px 28px;background-color:#1a1a1a;color:#ffffff;text-decoration:none;border-radius:6px;font-weight:700;">Entrar no painel</a>
        </p>
        <p style="margin:0 0 16px;font-size:14px;color:#555555;">Se o botão não funcionar, copie este endereço no navegador:<br><a href="${safeUrl}" style="color:#1a1a1a;word-break:break-all;">${safeUrl}</a></p>`,
      ),
      text: [
        "Olá!",
        "",
        "A Bolder liberou a conta da sua instituição no DesconfIA. Você já pode entrar no painel:",
        loginUrl,
      ].join("\n"),
    };
  },
};
