import { randomUUID } from "node:crypto";
import { Writable } from "node:stream";
import {
  Global,
  type INestApplication,
  Module,
  ValidationPipe,
} from "@nestjs/common";
import type { NestExpressApplication } from "@nestjs/platform-express";
import { Test } from "@nestjs/testing";
import { Logger, LoggerModule as PinoLoggerModule } from "nestjs-pino";
import { DataSource } from "typeorm";
import { AppModule } from "../../src/app.module";
import { ConfigService } from "../../src/core/config/config.service";
import { entities } from "../../src/core/database/data-source";
import { EMAIL_SERVICE } from "../../src/core/email/email.constants";
import type { IEmailService } from "../../src/core/email/interfaces/email-service.interface";
import {
  LoggerModule,
  pinoHttpOptions,
} from "../../src/core/logger/logger.module";
import type { DashboardMetricsDto } from "../../src/modules/dashboard/dto/dashboard-metrics.dto";
import {
  INVITE_COOKIE,
  signInviteCookie,
} from "../../src/modules/events/invite-cookie";
import { INSTITUTION_TERMS_VERSION } from "../../src/shared/consent/institution-terms";
import {
  GAMEPLATE_MIGRATIONS,
  migrationClasses,
  V1_MIGRATIONS,
} from "../core/database/migration-files";

// Two institutions use the product end to end, over HTTP, against a real
// Postgres (#279). Each one registers, confirms the e-mail, logs in and
// creates invite links. Anonymous players open the links, accept the
// measurement and send the events of Phase 1. Nothing is mocked but the
// e-mail, which the spec reads to get the confirmation link, and the log
// destination, which the spec reads to check what the back writes.
//
// Runs only when TEST_DATABASE_URL is set, like the other integration specs.
// It creates <database>_e2e next to that database and drops it at the end,
// and refuses a database whose name does not end in _test.
const databaseUrl = process.env.TEST_DATABASE_URL;
if (databaseUrl && !new URL(databaseUrl).pathname.endsWith("_test")) {
  throw new Error(
    "TEST_DATABASE_URL must point to a database whose name ends in _test",
  );
}
const describeWithDatabase = databaseUrl ? describe : describe.skip;

const PASSWORD = "Senha-de-teste-e2e-279";
const CONSENT_COOKIE = `cc_cookie=${encodeURIComponent(
  JSON.stringify({ categories: ["necessary", "measurement"] }),
)}`;
const CONTENT_VERSION = "fase1-2026.11";

/** Keeps the confirmation links the back would e-mail. */
class CapturedEmails implements IEmailService {
  readonly verifyUrls = new Map<string, string>();

  async sendEmailVerificationEmail(email: string, verifyUrl: string) {
    this.verifyUrls.set(email, verifyUrl);
  }

  async sendPasswordResetEmail() {}
}

/** Every log line the back writes, as JSON. */
const logLines: string[] = [];
const logStream = new Writable({
  write(chunk, _encoding, done) {
    logLines.push(...chunk.toString().split("\n").filter(Boolean));
    done();
  },
});

/**
 * The back's own pino-http options, written to `logStream` as JSON instead
 * of pino-pretty.
 */
@Global()
@Module({
  imports: [
    PinoLoggerModule.forRootAsync({
      inject: [ConfigService],
      useFactory: (config: ConfigService) => ({
        pinoHttp: [
          { ...pinoHttpOptions(config), transport: undefined },
          logStream,
        ],
      }),
    }),
  ],
  exports: [PinoLoggerModule],
})
class CapturedLoggerModule {}

type Institution = {
  name: string;
  email: string;
  slug: string;
  token: string;
};

type Link = { id: string; groupName: string; groupSlug: string };

type Body = Record<string, unknown>;

/** One anonymous player, with the cookies its browser would hold. */
type Player = {
  distinctId: string;
  ip: string;
  invite: string | null;
  sent: Body[];
};

/** Fields that change on every call, left out of the comparisons. */
function stable(metrics: DashboardMetricsDto) {
  const { generatedAt: _generatedAt, ...rest } = metrics;
  return rest;
}

describeWithDatabase("two institutions end to end (#279)", () => {
  let admin: DataSource;
  let dataSource: DataSource;
  let databaseName: string;
  let app: INestApplication;
  let url: string;
  const emails = new CapturedEmails();
  const previousEnv: Record<string, string | undefined> = {};

  let alfa: Institution;
  let beta: Institution;
  let alfaComercial: Link;
  let betaComercial: Link;
  let betaDiretoria: Link;
  const alfaPlayers: Player[] = [];
  const betaPlayers: Player[] = [];
  let clock = 0;
  let ipCounter = 0;

  async function api(
    path: string,
    init: {
      method?: string;
      body?: unknown;
      token?: string;
      cookies?: string[];
      ip?: string;
    } = {},
  ): Promise<Response> {
    const headers: Record<string, string> = {};
    if (init.body !== undefined) headers["Content-Type"] = "application/json";
    if (init.token) headers.Authorization = `Bearer ${init.token}`;
    if (init.cookies?.length) headers.Cookie = init.cookies.join("; ");
    // nginx forwards the client IP in both headers.
    if (init.ip) {
      headers["X-Forwarded-For"] = init.ip;
      headers["X-Real-IP"] = init.ip;
    }
    return fetch(`${url}/api/v1${path}`, {
      method: init.method ?? (init.body === undefined ? "GET" : "POST"),
      headers,
      body: init.body === undefined ? undefined : JSON.stringify(init.body),
    });
  }

  async function json<T>(response: Response, status = 200): Promise<T> {
    const text = await response.text();
    if (response.status !== status) {
      throw new Error(`expected ${status}, got ${response.status}: ${text}`);
    }
    return (text ? JSON.parse(text) : undefined) as T;
  }

  /** Register, confirm the e-mail through the link, and log in. */
  async function registerInstitution(
    name: string,
    email: string,
  ): Promise<Institution> {
    await json(
      await api("/auth/password/register", {
        body: {
          email,
          password: PASSWORD,
          institutionName: name,
          termsAccepted: true,
          termsVersion: INSTITUTION_TERMS_VERSION,
        },
      }),
    );
    const verifyUrl = emails.verifyUrls.get(email);
    if (!verifyUrl) throw new Error(`no confirmation e-mail for ${email}`);
    const token = new URL(verifyUrl).searchParams.get("token");
    await json(
      await api("/auth/password/verify-email/confirm", { body: { token } }),
    );
    const session = await json<{
      accessToken: string;
      user: { institutionSlug: string };
    }>(
      await api("/auth/password/login", {
        body: { email, password: PASSWORD },
      }),
    );
    return {
      name,
      email,
      slug: session.user.institutionSlug,
      token: session.accessToken,
    };
  }

  async function createLink(owner: Institution, groupName: string) {
    return json<Link>(
      await api("/invite-links", { token: owner.token, body: { groupName } }),
      201,
    );
  }

  function newPlayer(): Player {
    ipCounter += 1;
    return {
      distinctId: randomUUID(),
      ip: `198.51.100.${ipCounter}`,
      invite: null,
      sent: [],
    };
  }

  function cookiesOf(player: Player): string[] {
    return [
      CONSENT_COOKIE,
      `gp_distinct_id=${player.distinctId}`,
      ...(player.invite ? [`${INVITE_COOKIE}=${player.invite}`] : []),
    ];
  }

  /** Opens the link after the consent, as the game does, and keeps gp_invite. */
  async function claim(
    player: Player,
    institution: string,
    group: string,
  ): Promise<string> {
    const response = await api("/invite-links/claim", {
      body: { institution, group },
      cookies: cookiesOf(player),
      ip: player.ip,
    });
    const { status } = await json<{ status: string }>(response);
    const cookie = response.headers
      .getSetCookie()
      .find((value) => value.startsWith(`${INVITE_COOKIE}=`));
    if (cookie) {
      player.invite = decodeURIComponent(
        cookie.slice(INVITE_COOKIE.length + 1).split(";")[0],
      );
    }
    return status;
  }

  async function send(player: Player, body: Body): Promise<void> {
    const response = await api("/events", {
      body,
      cookies: cookiesOf(player),
      ip: player.ip,
    });
    expect(await json(response, 202)).toEqual({ accepted: true });
  }

  /** Sends one event and keeps it, so it can be resent as it was. */
  async function event(
    player: Player,
    sessionId: string,
    type: string,
    metadata: Body,
  ): Promise<void> {
    clock += 1;
    const body = {
      eventId: randomUUID(),
      sessionId,
      type,
      schemaVersion: 1,
      contentVersion: CONTENT_VERSION,
      // Each event one second after the previous, all in the last hour.
      timestamp: new Date(Date.now() - 3_600_000 + clock * 1000).toISOString(),
      metadata,
    };
    player.sent.push(body);
    await send(player, body);
  }

  type Script = {
    /** Wrong answers before the right one in the prompt repair. */
    wrongPrompts: number;
    /** False when the player leaves after the wrong answers. */
    solvesPrompt: boolean;
    completesPhase: boolean;
  };

  /** One Phase 1 session, with the same events the game sends. */
  async function play(player: Player, script: Script): Promise<void> {
    const session = randomUUID();
    const level = { level_id: "level_01" };
    const prompt = { level_id: "level_01", step: "prompt", floor: 1 };
    await event(player, session, "progression_start", {
      ...level,
      step: "level",
    });
    await event(player, session, "progression_start", prompt);
    let attempt = 0;
    for (let i = 0; i < script.wrongPrompts; i++) {
      attempt += 1;
      await event(player, session, "progression_attempt", {
        ...prompt,
        attempt,
        is_correct: false,
      });
    }
    if (!script.solvesPrompt) return;
    attempt += 1;
    await event(player, session, "progression_attempt", {
      ...prompt,
      attempt,
      is_correct: true,
    });
    await event(player, session, "progression_complete", {
      ...prompt,
      duration_ms: 2000,
    });
    await event(player, session, "clue_open", {
      level_id: "level_01",
      floor: 1,
      clue_id: "pista_01",
      open_count: 1,
    });
    if (!script.completesPhase) return;
    await event(player, session, "progression_complete", {
      ...level,
      step: "level",
      duration_ms: 60000,
    });
  }

  async function metrics(
    owner: Institution,
    query = "",
  ): Promise<DashboardMetricsDto> {
    return json<DashboardMetricsDto>(
      await api(`/dashboard/metrics${query}`, { token: owner.token }),
    );
  }

  async function rowCount(where = "TRUE"): Promise<number> {
    const [{ count }] = await dataSource.query(
      `SELECT count(*)::int AS count FROM "game_event" WHERE ${where}`,
    );
    return count;
  }

  beforeAll(async () => {
    const base = new URL(databaseUrl as string);
    databaseName = `${base.pathname.slice(1)}_e2e`;
    admin = new DataSource({ type: "postgres", url: base.toString() });
    await admin.initialize();
    await admin.query(`DROP DATABASE IF EXISTS "${databaseName}"`);
    await admin.query(`CREATE DATABASE "${databaseName}"`);

    const target = new URL(base);
    target.pathname = `/${databaseName}`;
    dataSource = new DataSource({
      type: "postgres",
      url: target.toString(),
      entities,
      migrations: migrationClasses([...GAMEPLATE_MIGRATIONS, ...V1_MIGRATIONS]),
      migrationsTableName: "migrations",
      migrationsTransactionMode: "each",
    });
    await dataSource.initialize();
    await dataSource.runMigrations();

    const env = {
      DATABASE_URL: target.toString(),
      APP_ENV: "staging",
      LOG_LEVEL: "info",
      EVENTS_RATE_LIMIT_PER_IP: "1000",
    };
    for (const [key, value] of Object.entries(env)) {
      previousEnv[key] = process.env[key];
      process.env[key] = value;
    }

    const moduleRef = await Test.createTestingModule({ imports: [AppModule] })
      .overrideModule(LoggerModule)
      .useModule(CapturedLoggerModule)
      .overrideProvider(EMAIL_SERVICE)
      .useValue(emails)
      .compile();

    // The same setup as main.ts.
    const nest = moduleRef.createNestApplication<NestExpressApplication>({
      bufferLogs: true,
    });
    nest.useLogger(nest.get(Logger));
    nest.set("trust proxy", nest.get(ConfigService).trustProxy);
    nest.setGlobalPrefix("api/v1");
    nest.useGlobalPipes(
      new ValidationPipe({
        transform: true,
        whitelist: true,
        forbidNonWhitelisted: true,
      }),
    );
    await nest.listen(0);
    app = nest;
    url = (await app.getUrl()).replace("[::1]", "localhost");

    alfa = await registerInstitution(
      "Empresa Alfa de Teste",
      "rh@alfa.exemplo",
    );
    beta = await registerInstitution(
      "Empresa Beta de Teste",
      "rh@beta.exemplo",
    );
    // Both institutions name a group "Equipe Comercial", so both get the
    // same group slug. Only the institution tells them apart.
    alfaComercial = await createLink(alfa, "Equipe Comercial");
    betaComercial = await createLink(beta, "Equipe Comercial");
    betaDiretoria = await createLink(beta, "Diretoria Executiva");

    // Alfa's known base, 12 players in Equipe Comercial:
    //   players 1 to 8 get the prompt repair right first and finish the phase,
    //     except player 8, who stops after the repair
    //   players 9 and 10 need two tries, and only player 9 finishes the phase
    //   players 11 and 12 answer wrong once and leave
    //   player 12 comes back in a second session and only opens the phase
    const scripts: Script[] = [
      ...Array.from({ length: 7 }, () => ({
        wrongPrompts: 0,
        solvesPrompt: true,
        completesPhase: true,
      })),
      { wrongPrompts: 0, solvesPrompt: true, completesPhase: false },
      { wrongPrompts: 1, solvesPrompt: true, completesPhase: true },
      { wrongPrompts: 1, solvesPrompt: true, completesPhase: false },
      { wrongPrompts: 1, solvesPrompt: false, completesPhase: false },
      { wrongPrompts: 1, solvesPrompt: false, completesPhase: false },
    ];
    for (const script of scripts) {
      const player = newPlayer();
      expect(await claim(player, alfa.slug, alfaComercial.groupSlug)).toBe(
        "set",
      );
      await play(player, script);
      alfaPlayers.push(player);
    }
    await event(alfaPlayers[11], randomUUID(), "progression_start", {
      level_id: "level_01",
      step: "level",
    });

    // Beta: 10 players in its own Equipe Comercial, all retrying and
    // finishing, and 3 in Diretoria Executiva who leave.
    for (let i = 0; i < 13; i++) {
      const player = newPlayer();
      const link = i < 10 ? betaComercial : betaDiretoria;
      expect(await claim(player, beta.slug, link.groupSlug)).toBe("set");
      await play(
        player,
        i < 10
          ? { wrongPrompts: 3, solvesPrompt: true, completesPhase: true }
          : { wrongPrompts: 1, solvesPrompt: false, completesPhase: false },
      );
      betaPlayers.push(player);
    }
  }, 60000);

  afterAll(async () => {
    await app?.close();
    for (const [key, value] of Object.entries(previousEnv)) {
      if (value === undefined) delete process.env[key];
      else process.env[key] = value;
    }
    if (dataSource?.isInitialized) await dataSource.destroy();
    if (admin?.isInitialized) {
      await admin.query(`DROP DATABASE IF EXISTS "${databaseName}"`);
      await admin.destroy();
    }
  });

  describe("the known base reproduces the cards", () => {
    it("fills Alfa's cards with the expected values", async () => {
      const result = await metrics(alfa);

      expect(result.institutionSlug).toBe(alfa.slug);
      // Sessões iniciadas and Jogadores: 12 players, 13 sessions.
      expect(result.sample).toEqual({
        players: 12,
        sessions: 13,
        insufficient: false,
        minimum: 10,
      });
      expect(result.summary).toEqual({
        uniquePlayers: 12,
        sessions: 13,
        // Only players 9 and 10 have 2 attempts. Players 11 and 12 tried once.
        playersWithRetry: 2,
        playersWithRetryRate: 2 / 12,
      });
      // Conclusão da Fase 1: players 1 to 7 and 9.
      expect(result.phases).toEqual([
        {
          phase: "level_01",
          started: 12,
          insufficient: false,
          completed: 8,
          completionRate: 8 / 12,
          medianDurationMs: 60000,
        },
      ]);
      expect(result.challenges.find((c) => c.id === "F1-INSTR")).toEqual({
        id: "F1-INSTR",
        step: "prompt",
        phase: "level_01",
        started: 12,
        insufficient: false,
        completed: 10,
        completionRate: 10 / 12,
        playersWithRetry: 2,
        retryRate: 2 / 12,
        totalRetries: 2,
        avgAttempts: 14 / 12,
        medianAttempts: 1,
        firstTryRate: 8 / 12,
        medianDurationMs: 2000,
      });
      // The other challenges have fewer than 10 players and stay hidden.
      expect(result.funnels[0].steps).toEqual([
        { id: "level_01:start", label: "Início da Fase 1", players: 12 },
        { id: "F1-INSTR", label: "Reparo de Instrução", players: 10 },
        { id: "F1-EVID", label: "Reparo de Evidências", players: null },
        { id: "F1-VERIF", label: "Reparo de Verificação", players: null },
        { id: "F1-SUP", label: "Decisão de Supervisão", players: null },
        { id: "level_01:complete", label: "Conclusão da Fase 1", players: 8 },
      ]);
      expect(result.groups).toEqual([
        { groupSlug: "equipe-comercial", players: 12, insufficient: false },
      ]);
    });

    it("fills Beta's cards with its own values", async () => {
      const result = await metrics(beta);

      expect(result.institutionSlug).toBe(beta.slug);
      expect(result.sample).toMatchObject({ players: 13, sessions: 13 });
      expect(result.summary.playersWithRetry).toBe(10);
      expect(result.phases[0]).toMatchObject({ started: 13, completed: 10 });
      expect(result.groups).toEqual([
        { groupSlug: "diretoria-executiva", players: 3, insufficient: true },
        { groupSlug: "equipe-comercial", players: 10, insufficient: false },
      ]);
    });

    it("keeps a group below 10 players insufficient", async () => {
      const result = await metrics(beta, "?group=diretoria-executiva");

      expect(result.sample).toMatchObject({ players: 3, insufficient: true });
      expect(result.phases).toEqual([]);
      expect(result.funnels).toEqual([]);
    });
  });

  describe("Alfa never sees Beta's data", () => {
    it("lists only its own invite links", async () => {
      const alfaLinks = await json<Link[]>(
        await api("/invite-links", { token: alfa.token }),
      );
      const betaLinks = await json<Link[]>(
        await api("/invite-links", { token: beta.token }),
      );

      expect(alfaLinks.map((l) => l.id)).toEqual([alfaComercial.id]);
      expect(betaLinks.map((l) => l.id).sort()).toEqual(
        [betaComercial.id, betaDiretoria.id].sort(),
      );
    });

    it("cannot delete Beta's link, which stays in place", async () => {
      const response = await api(`/invite-links/${betaDiretoria.id}`, {
        method: "DELETE",
        token: alfa.token,
      });

      expect(response.status).toBe(404);
      const betaLinks = await json<Link[]>(
        await api("/invite-links", { token: beta.token }),
      );
      expect(betaLinks.map((l) => l.id)).toContain(betaDiretoria.id);
    });

    it("cannot create a link for Beta", async () => {
      const response = await api("/invite-links", {
        token: alfa.token,
        body: { groupName: "Intrusa", institutionSlug: beta.slug },
      });

      expect(response.status).toBe(403);
      const betaLinks = await json<Link[]>(
        await api("/invite-links", { token: beta.token }),
      );
      expect(betaLinks.map((l) => l.groupName)).not.toContain("Intrusa");
    });

    it("gets 403 when it names Beta in the query of any institutional route", async () => {
      for (const path of [
        "/auth/institution/me",
        "/invite-links",
        "/dashboard/metrics",
      ]) {
        const response = await api(`${path}?institutionSlug=${beta.slug}`, {
          token: alfa.token,
        });
        expect([path, response.status]).toEqual([path, 403]);
      }
    });

    it("sees only its own profile", async () => {
      const me = await json<{ institutionSlug: string; email: string }>(
        await api("/auth/institution/me", { token: alfa.token }),
      );

      expect(me).toMatchObject({
        institutionSlug: alfa.slug,
        email: alfa.email,
      });
    });

    it("sees nothing of Beta's groups through the group filter", async () => {
      const diretoria = await metrics(alfa, "?group=diretoria-executiva");
      // Same slug in both institutions: Alfa still sees only its 12 players.
      const comercial = await metrics(alfa, "?group=equipe-comercial");

      expect(diretoria.sample).toMatchObject({ players: 0, sessions: 0 });
      expect(diretoria.groups).toEqual([
        { groupSlug: "equipe-comercial", players: 12, insufficient: false },
      ]);
      expect(comercial.sample).toMatchObject({ players: 12, sessions: 13 });
    });

    it("gets 401 on every institutional route without a token", async () => {
      for (const [method, path] of [
        ["GET", "/auth/institution/me"],
        ["GET", "/invite-links"],
        ["DELETE", `/invite-links/${alfaComercial.id}`],
        ["GET", "/dashboard/metrics"],
      ]) {
        const response = await api(path, { method });
        expect([path, response.status]).toEqual([path, 401]);
      }
    });
  });

  describe("an invalid or tampered link is refused", () => {
    let before: { alfa: DashboardMetricsDto; beta: DashboardMetricsDto };

    beforeAll(async () => {
      before = { alfa: await metrics(alfa), beta: await metrics(beta) };
    });

    afterAll(async () => {
      // Whatever was tried, both dashboards stay as they were.
      expect(stable(await metrics(alfa))).toEqual(stable(before.alfa));
      expect(stable(await metrics(beta))).toEqual(stable(before.beta));
    });

    it("does not attribute a link no institution created", async () => {
      const player = newPlayer();

      expect(await claim(player, alfa.slug, "grupo-inventado")).toBe(
        "unknown_link",
      );
      // Beta's group under Alfa's slug, and an institution that does not exist.
      expect(await claim(player, alfa.slug, betaDiretoria.groupSlug)).toBe(
        "unknown_link",
      );
      expect(await claim(player, "empresa-inventada", "equipe-comercial")).toBe(
        "unknown_link",
      );
      expect(player.invite).toBeNull();
    });

    it("refuses a malformed link with 400", async () => {
      const player = newPlayer();
      const response = await api("/invite-links/claim", {
        body: { institution: "Alfa; DROP TABLE", group: "" },
        cookies: cookiesOf(player),
        ip: player.ip,
      });

      expect(response.status).toBe(400);
    });

    it("does not attribute the link before the measurement consent", async () => {
      const response = await api("/invite-links/claim", {
        body: { institution: alfa.slug, group: alfaComercial.groupSlug },
        cookies: [`gp_distinct_id=${randomUUID()}`],
      });

      expect(await json(response)).toEqual({ status: "no_consent" });
      expect(response.headers.getSetCookie()).toEqual([]);
    });

    it("leaves unattributed the events of a forged or edited gp_invite", async () => {
      const pair = {
        institutionSlug: alfa.slug,
        groupSlug: "equipe-comercial",
      };
      const forged = newPlayer();
      forged.invite = signInviteCookie(pair, "x".repeat(40));
      // A real Beta cookie with Alfa's pair in place of Beta's.
      const edited = newPlayer();
      expect(await claim(edited, beta.slug, betaComercial.groupSlug)).toBe(
        "set",
      );
      const [version, , signature] = (edited.invite as string).split(".");
      const alfaPayload = signInviteCookie(pair, "y".repeat(40)).split(".")[1];
      edited.invite = `${version}.${alfaPayload}.${signature}`;
      const unattributed = await rowCount(`"institutionSlug" IS NULL`);

      for (const player of [forged, edited]) {
        await play(player, {
          wrongPrompts: 0,
          solvesPrompt: true,
          completesPhase: true,
        });
      }

      expect(await rowCount(`"institutionSlug" IS NULL`)).toBe(
        unattributed + forged.sent.length + edited.sent.length,
      );
    });

    it("stops attributing a link once the institution deletes it", async () => {
      const temporary = await createLink(alfa, "Grupo Temporario");
      const player = newPlayer();
      expect(await claim(player, alfa.slug, temporary.groupSlug)).toBe("set");
      const response = await api(`/invite-links/${temporary.id}`, {
        method: "DELETE",
        token: alfa.token,
      });
      expect(response.status).toBe(204);

      await play(player, {
        wrongPrompts: 0,
        solvesPrompt: true,
        completesPhase: true,
      });

      expect(await rowCount(`"groupSlug" = '${temporary.groupSlug}'`)).toBe(0);
    });
  });

  it("resending every event leaves the indicators and the table as they were", async () => {
    const before = {
      alfa: await metrics(alfa),
      beta: await metrics(beta),
      rows: await rowCount(),
    };

    for (const player of [...alfaPlayers, ...betaPlayers]) {
      for (const body of player.sent) await send(player, body);
    }

    expect(await rowCount()).toBe(before.rows);
    expect(stable(await metrics(alfa))).toEqual(stable(before.alfa));
    expect(stable(await metrics(beta))).toEqual(stable(before.beta));
  });

  describe("the logs", () => {
    let logs: Record<string, unknown>[];
    let text: string;

    beforeAll(() => {
      logs = logLines.map((line) => JSON.parse(line));
      text = logLines.join("\n");
    });

    it("record the requests of the run", () => {
      const urls = logs
        .map((line) => (line.req as { url?: string } | undefined)?.url)
        .filter(Boolean);
      expect(urls).toEqual(
        expect.arrayContaining([
          "/api/v1/events",
          "/api/v1/invite-links/claim",
          "/api/v1/dashboard/metrics",
        ]),
      );
    });

    it("carry no free text typed by an institution", () => {
      for (const value of [
        alfa.name,
        beta.name,
        "Equipe Comercial",
        "Diretoria Executiva",
        "Grupo Temporario",
        "Intrusa",
        PASSWORD,
      ]) {
        expect([value, text.includes(value)]).toEqual([value, false]);
      }
    });

    it("carry no e-mail, token or cookie", () => {
      const secrets = [
        alfa.email,
        beta.email,
        alfa.token,
        beta.token,
        ...[...emails.verifyUrls.values()].map(
          (link) => new URL(link).searchParams.get("token") as string,
        ),
      ];
      for (const value of secrets) {
        expect(text.includes(value)).toBe(false);
      }
      expect(text).not.toContain("gp_invite=");
      expect(text).not.toContain("gp_distinct_id");
    });

    it("carry no data of the players", () => {
      for (const player of [...alfaPlayers, ...betaPlayers]) {
        expect([player.distinctId, text.includes(player.distinctId)]).toEqual([
          player.distinctId,
          false,
        ]);
        expect([player.ip, text.includes(player.ip)]).toEqual([
          player.ip,
          false,
        ]);
        for (const body of player.sent) {
          expect(text.includes(body.sessionId as string)).toBe(false);
        }
      }
      // No event body or metadata reaches the logs.
      expect(text).not.toContain("is_correct");
      expect(text).not.toContain("clue_id");
    });
  });
});
