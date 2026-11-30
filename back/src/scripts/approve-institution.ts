import "reflect-metadata";
import { Module } from "@nestjs/common";
import { NestFactory } from "@nestjs/core";
import { Logger } from "nestjs-pino";
import { ConfigModule } from "../core/config/config.module";
import { DatabaseModule } from "../core/database/database.module";
import { EmailModule } from "../core/email/email.module";
import { LoggerModule } from "../core/logger/logger.module";
import { AccountApprovalService } from "../modules/auth/services/account-approval.service";
import { UsersModule } from "../modules/users/users.module";

const USAGE = "Uso: npm run institution:approve:prod -- [e-mail]";

/**
 * Lists the institution accounts waiting for release, or releases one by
 * e-mail (#382). Returns the exit code.
 */
export async function runApprovalCommand(
  service: Pick<AccountApprovalService, "listPending" | "approve">,
  args: string[],
  print: (line: string) => void,
): Promise<number> {
  if (args.length > 1) {
    print(USAGE);
    return 2;
  }

  const [email] = args;
  if (!email) {
    const pending = await service.listPending();
    if (pending.length === 0) {
      print("Nenhuma conta aguardando liberação.");
      return 0;
    }
    print("Contas aguardando liberação, da mais antiga para a mais nova:");
    for (const user of pending) {
      const name = user.institutionName ?? "sem nome";
      print(`${user.createdAt.toISOString()}  ${user.email}  ${name}`);
    }
    print(USAGE);
    return 0;
  }

  switch (await service.approve(email)) {
    case "approved":
      print(`Conta liberada: ${email}. A instituição recebe um e-mail.`);
      return 0;
    case "already_approved":
      print(`A conta ${email} já estava liberada.`);
      return 0;
    case "not_found":
      print(`Nenhuma conta de instituição com o e-mail ${email}.`);
      return 1;
  }
}

/** Only what the command needs: no HTTP server, guards or scheduled jobs. */
@Module({
  imports: [
    LoggerModule,
    ConfigModule,
    DatabaseModule,
    UsersModule,
    EmailModule,
  ],
  providers: [AccountApprovalService],
})
class ApprovalCommandModule {}

async function main(): Promise<void> {
  const app = await NestFactory.createApplicationContext(
    ApprovalCommandModule,
    { bufferLogs: true },
  );
  app.useLogger(app.get(Logger));
  let code = 1;
  try {
    code = await runApprovalCommand(
      app.get(AccountApprovalService),
      process.argv.slice(2),
      (line) => process.stdout.write(`${line}\n`),
    );
  } finally {
    await app.close();
  }
  process.exit(code);
}

if (require.main === module) {
  main().catch((error: unknown) => {
    console.error(error);
    process.exit(1);
  });
}
