import { emailTemplates } from "../../../src/core/email/templates/email-templates";

describe("emailTemplates", () => {
  describe("approvalRequest", () => {
    const account = {
      email: "contato@empresa.exemplo",
      institutionName: "Empresa <b>Exemplo</b>",
      via: "password" as const,
      approveCommand:
        "npm run institution:approve:prod -- contato@empresa.exemplo",
    };

    it("names the account and carries the command in both versions", () => {
      const template = emailTemplates.approvalRequest(account);

      expect(template.subject).toContain("contato@empresa.exemplo");
      expect(template.text).toContain(account.approveCommand);
      expect(template.html).toContain(account.approveCommand);
      expect(template.text).toContain("Cadastro: e-mail e senha");
    });

    it("escapes the institution name typed at registration", () => {
      const template = emailTemplates.approvalRequest(account);

      expect(template.html).toContain("Empresa &lt;b&gt;Exemplo&lt;/b&gt;");
      expect(template.html).not.toContain("<b>Exemplo</b>");
    });

    it("says when the account came from Google and has no name yet", () => {
      const template = emailTemplates.approvalRequest({
        ...account,
        institutionName: null,
        via: "google",
      });

      expect(template.text).toContain("Instituição: ainda sem nome");
      expect(template.text).toContain("Cadastro: conta Google");
    });
  });

  it("links the released account to the login page", () => {
    const template = emailTemplates.accountApproved(
      "https://desconf-ia.com/login",
    );

    expect(template.text).toContain("https://desconf-ia.com/login");
    expect(template.html).toContain('href="https://desconf-ia.com/login"');
  });
});
