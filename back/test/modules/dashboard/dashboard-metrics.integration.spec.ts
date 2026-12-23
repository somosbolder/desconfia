import { randomUUID } from "node:crypto";
import { DataSource } from "typeorm";
import { entities } from "../../../src/core/database/data-source";
import { GameEvent } from "../../../src/modules/analytics/game-event.entity";
import { DashboardBenchmarkService } from "../../../src/modules/dashboard/dashboard-benchmark.service";
import { DashboardMetricsService } from "../../../src/modules/dashboard/dashboard-metrics.service";
import type {
  DashboardBenchmarkChallengeDto,
  DashboardBenchmarkDto,
} from "../../../src/modules/dashboard/dto/dashboard-benchmark.dto";
import type {
  DashboardChallengeDto,
  DashboardMetricsDto,
} from "../../../src/modules/dashboard/dto/dashboard-metrics.dto";
import { groupSlugFor } from "../../../src/modules/invite-links/invite-links.service";
import {
  GAMEPLATE_MIGRATIONS,
  migrationClasses,
  V1_MIGRATIONS,
} from "../../core/database/migration-files";

// The dashboard SQL against a real Postgres, with fixtures that pin every
// denominator. Runs only when TEST_DATABASE_URL is set, like the migrations
// spec. It creates its own database next to that one, named
// <database>_dashboard, so the two specs can run in parallel, and drops it
// at the end. Like the migrations spec, it refuses a TEST_DATABASE_URL whose
// database name does not end in _test.
const databaseUrl = process.env.TEST_DATABASE_URL;
if (databaseUrl && !new URL(databaseUrl).pathname.endsWith("_test")) {
  throw new Error(
    "TEST_DATABASE_URL must point to a database whose name ends in _test",
  );
}
const describeWithDatabase = databaseUrl ? describe : describe.skip;

const NOW = new Date("2026-11-18T15:00:00Z");
const NOVEMBER = { from: "2026-11-01", to: "2026-11-30" };

type Metadata = Record<string, unknown>;

interface Fixture {
  user: string;
  type: string;
  metadata: Metadata;
  session?: string;
  at?: string;
  institution?: string | null;
  group?: string | null;
  eventId?: string;
}

describeWithDatabase("dashboard metrics against Postgres", () => {
  let admin: DataSource;
  let dataSource: DataSource;
  // `service` has no minimum sample, so the fixtures below can pin every
  // denominator with a handful of players. `strictService` has the real
  // minimum of 10 and checks what the response hides.
  let service: DashboardMetricsService;
  let strictService: DashboardMetricsService;
  let benchmarkService: DashboardBenchmarkService;
  let strictBenchmarkService: DashboardBenchmarkService;
  let databaseName: string;
  let clock = 0;

  /**
   * Stores one event the way ingestion does. Each call is one second after
   * the previous one, so attempts keep the order they were written in.
   */
  async function event(fixture: Fixture): Promise<void> {
    clock += 1;
    const at =
      fixture.at ??
      new Date(Date.UTC(2026, 10, 10, 12, 0, clock)).toISOString();
    const institution =
      fixture.institution === undefined ? "empresa-a" : fixture.institution;
    const group =
      fixture.group === undefined
        ? institution === null
          ? null
          : "equipe-1"
        : fixture.group;
    await dataSource.query(
      `INSERT INTO "game_event"
        ("eventId", "userId", "sessionId", "type", "schemaVersion",
         "contentVersion", "institutionSlug", "groupSlug", "metadata",
         "timestamp", "createdAt")
       VALUES ($1, $2, $3, $4, 1, 'fase1-2026.11', $5, $6, $7, $8::timestamptz, $8::timestamptz)
       ON CONFLICT ("eventId") DO NOTHING`,
      [
        fixture.eventId ?? randomUUID(),
        fixture.user,
        fixture.session ?? `session-${fixture.user ?? "anon"}`,
        fixture.type,
        institution,
        group,
        JSON.stringify(fixture.metadata),
        at,
      ],
    );
  }

  type Extra = Omit<Fixture, "user" | "type" | "metadata">;

  const start = (user: string, step: string, extra: Extra = {}) =>
    event({
      user,
      type: "progression_start",
      metadata: {
        level_id: "level_01",
        step,
        ...(step === "level" ? {} : { floor: 1 }),
      },
      ...extra,
    });

  const attempt = (
    user: string,
    step: string,
    n: number,
    isCorrect: boolean,
    extra: Extra = {},
  ) =>
    event({
      user,
      type: "progression_attempt",
      metadata: {
        level_id: "level_01",
        step,
        floor: 1,
        attempt: n,
        is_correct: isCorrect,
      },
      ...extra,
    });

  const complete = (
    user: string,
    step: string,
    durationMs?: number,
    extra: Extra = {},
  ) =>
    event({
      user,
      type: "progression_complete",
      metadata: {
        level_id: "level_01",
        step,
        ...(step === "level" ? {} : { floor: 1 }),
        ...(durationMs === undefined ? {} : { duration_ms: durationMs }),
      },
      ...extra,
    });

  function metrics(
    institution: string,
    query: { from?: string; to?: string; group?: string; phase?: string } = {},
  ): Promise<DashboardMetricsDto> {
    return service.metrics(institution, { ...NOVEMBER, ...query }, NOW);
  }

  function challenge(
    result: DashboardMetricsDto,
    step: string,
    phase = "level_01",
  ): DashboardChallengeDto {
    const found = result.challenges.find(
      (c) => c.step === step && c.phase === phase,
    );
    if (!found) throw new Error(`no challenge ${phase}/${step}`);
    return found;
  }

  beforeAll(async () => {
    const url = new URL(databaseUrl as string);
    databaseName = `${url.pathname.slice(1)}_dashboard`;
    admin = new DataSource({ type: "postgres", url: url.toString() });
    await admin.initialize();
    await admin.query(`DROP DATABASE IF EXISTS "${databaseName}"`);
    await admin.query(`CREATE DATABASE "${databaseName}"`);

    url.pathname = `/${databaseName}`;
    dataSource = new DataSource({
      type: "postgres",
      url: url.toString(),
      entities,
      migrations: migrationClasses([...GAMEPLATE_MIGRATIONS, ...V1_MIGRATIONS]),
      migrationsTableName: "migrations",
      migrationsTransactionMode: "each",
    });
    await dataSource.initialize();
    await dataSource.runMigrations();
    service = new DashboardMetricsService(
      dataSource.getRepository(GameEvent),
      0,
    );
    strictService = new DashboardMetricsService(
      dataSource.getRepository(GameEvent),
    );
    benchmarkService = new DashboardBenchmarkService(
      dataSource.getRepository(GameEvent),
      0,
    );
    strictBenchmarkService = new DashboardBenchmarkService(
      dataSource.getRepository(GameEvent),
    );
  });

  afterAll(async () => {
    if (dataSource?.isInitialized) await dataSource.destroy();
    if (admin?.isInitialized) {
      await admin.query(`DROP DATABASE IF EXISTS "${databaseName}"`);
      await admin.destroy();
    }
  });

  beforeEach(async () => {
    await dataSource.query(`TRUNCATE "game_event"`);
    clock = 0;
  });

  describe("one institution with a known history", () => {
    // Group equipe-1 of empresa-a, in November:
    //
    //   p1 starts the phase and the prompt repair, gets it right on the first
    //      try and completes both. A resent attempt counts once
    //   p2 needs three tries, across two sessions, and completes
    //   p3 needs two tries and completes
    //   p4 starts the prompt repair and never tries. Retries the grounding
    //      repair once
    //   p5 tries once, wrong, and leaves
    //   p6 started everything in October. Its November attempts and
    //      completions do not count, because it did not start in the period
    //
    // p1 also fails the floor puzzle three times. A puzzle is not a
    // challenge, so it adds no retry. Group equipe-2 has p7, who retries the
    // prompt repair. Empresa-b has twelve players who all retry, and none of
    // them may show up in empresa-a's numbers.
    beforeEach(async () => {
      const resent = randomUUID();

      for (const p of ["p1", "p2", "p3", "p4", "p5"]) {
        await start(p, "level");
        await start(p, "prompt");
      }

      await attempt("p1", "prompt", 1, true, { eventId: resent });
      await attempt("p1", "prompt", 1, true, { eventId: resent });
      await complete("p1", "prompt", 1000);
      await attempt("p1", "puzzle", 1, false);
      await attempt("p1", "puzzle", 2, false);
      await attempt("p1", "puzzle", 3, true);

      await attempt("p2", "prompt", 1, false);
      await attempt("p2", "prompt", 2, false);
      await attempt("p2", "prompt", 1, true, { session: "session-p2-b" });
      await complete("p2", "prompt", 3000, { session: "session-p2-b" });

      await attempt("p3", "prompt", 1, false);
      await attempt("p3", "prompt", 2, true);
      await complete("p3", "prompt", 2000);

      await start("p4", "grounding");
      await attempt("p4", "grounding", 1, false);
      await attempt("p4", "grounding", 2, true);

      await attempt("p5", "prompt", 1, false);

      await complete("p1", "level", 10000);
      await complete("p2", "level", 20000, { session: "session-p2-b" });
      await complete("p3", "level", 40000);

      const october = "2026-10-20T12:00:00Z";
      await start("p6", "level", { at: october });
      await start("p6", "prompt", { at: october });
      await attempt("p6", "prompt", 1, false);
      await attempt("p6", "prompt", 2, true);
      await complete("p6", "prompt", 500);
      await attempt("p6", "grounding", 1, false);
      await attempt("p6", "grounding", 2, true);
      await complete("p6", "level", 1000);

      await start("p7", "level", { group: "equipe-2" });
      await start("p7", "prompt", { group: "equipe-2" });
      await attempt("p7", "prompt", 1, false, { group: "equipe-2" });
      await attempt("p7", "prompt", 2, true, { group: "equipe-2" });

      for (let i = 1; i <= 12; i++) {
        const other = { institution: "empresa-b", group: "equipe-1" };
        await start(`p${i}`, "level", other);
        await start(`p${i}`, "prompt", other);
        await attempt(`p${i}`, "prompt", 1, false, other);
        await attempt(`p${i}`, "prompt", 2, true, other);
      }
      await start("x1", "prompt", { institution: null });
      await attempt("x1", "prompt", 1, false, { institution: null });
      await attempt("x1", "prompt", 2, false, { institution: null });
    });

    describe("filtered by group equipe-1", () => {
      let result: DashboardMetricsDto;

      beforeEach(async () => {
        result = await metrics("empresa-a", { group: "equipe-1" });
      });

      it("counts unique players and sessions, with the sample flag", () => {
        expect(result.institutionSlug).toBe("empresa-a");
        expect(result.filters).toEqual({
          ...NOVEMBER,
          group: "equipe-1",
          phase: null,
        });
        // p1 to p6. The event without a player adds a session only.
        expect(result.sample).toEqual({
          players: 6,
          sessions: 7,
          insufficient: false,
          minimum: 0,
        });
        expect(result.summary.uniquePlayers).toBe(6);
        expect(result.summary.sessions).toBe(7);
        expect(result.generatedAt).toBe(NOW.toISOString());
      });

      it("rates retry over the players who started some challenge", () => {
        // p2 and p3 in prompt, p4 in grounding, over p1 to p5. Not p1's
        // puzzle, not p6, who started nothing in November.
        expect(result.summary.playersWithRetry).toBe(3);
        expect(result.summary.playersWithRetryRate).toBeCloseTo(3 / 5);
      });

      it("computes the prompt repair over unique players", () => {
        expect(challenge(result, "prompt")).toEqual({
          id: "F1-INSTR",
          step: "prompt",
          phase: "level_01",
          started: 5,
          insufficient: false,
          completed: 3,
          completionRate: 3 / 5,
          playersWithRetry: 2,
          retryRate: 2 / 5,
          // p2 has 3 attempts and p3 has 2: (3 - 1) + (2 - 1).
          totalRetries: 3,
          // p1 1, p2 3, p3 2, p5 1. p4 never tried and is left out.
          avgAttempts: 7 / 4,
          medianAttempts: 1.5,
          // Only p1 got the first attempt right, out of the 4 who tried.
          firstTryRate: 1 / 4,
          medianDurationMs: 2000,
        });
      });

      it("computes a challenge that only one player retried", () => {
        expect(challenge(result, "grounding")).toMatchObject({
          id: "F1-EVID",
          started: 1,
          completed: 0,
          completionRate: 0,
          playersWithRetry: 1,
          retryRate: 1,
          totalRetries: 1,
          firstTryRate: 0,
          medianDurationMs: null,
        });
      });

      it("answers null, never NaN, for a challenge nobody started", () => {
        expect(challenge(result, "supervision")).toEqual({
          id: "F1-SUP",
          step: "supervision",
          phase: "level_01",
          started: 0,
          insufficient: false,
          completed: 0,
          completionRate: null,
          playersWithRetry: 0,
          retryRate: null,
          totalRetries: 0,
          avgAttempts: null,
          medianAttempts: null,
          firstTryRate: null,
          medianDurationMs: null,
        });
      });

      it("computes phase completion over the players who started the phase", () => {
        // p6 completed in November but started in October.
        expect(result.phases).toEqual([
          {
            phase: "level_01",
            started: 5,
            insufficient: false,
            completed: 3,
            completionRate: 3 / 5,
            medianDurationMs: 20000,
          },
        ]);
      });

      it("builds the funnel in the fixed order", () => {
        expect(result.funnels[0].steps).toEqual([
          { id: "level_01:start", label: "Início da Fase 1", players: 5 },
          // Each challenge counts who completed it: p1, p2 and p3 in prompt,
          // nobody in grounding.
          { id: "F1-INSTR", label: "Reparo de Instrução", players: 3 },
          { id: "F1-EVID", label: "Reparo de Evidências", players: 0 },
          { id: "F1-VERIF", label: "Reparo de Verificação", players: 0 },
          { id: "F1-SUP", label: "Decisão de Supervisão", players: 0 },
          { id: "level_01:complete", label: "Conclusão da Fase 1", players: 3 },
        ]);
      });

      it("lists every group of the institution, ignoring the group filter", () => {
        expect(result.groups).toEqual([
          { groupSlug: "equipe-1", players: 6, insufficient: false },
          { groupSlug: "equipe-2", players: 1, insufficient: false },
        ]);
      });
    });

    it("adds the other groups without a group filter", async () => {
      const result = await metrics("empresa-a");

      expect(result.sample.players).toBe(7);
      expect(challenge(result, "prompt")).toMatchObject({
        started: 6,
        playersWithRetry: 3,
        totalRetries: 4,
      });
      expect(result.summary.playersWithRetry).toBe(4);
      expect(result.summary.playersWithRetryRate).toBeCloseTo(4 / 6);
    });

    it("counts only the group asked for", async () => {
      const result = await metrics("empresa-a", { group: "equipe-2" });

      expect(result.sample.players).toBe(1);
      expect(challenge(result, "prompt")).toMatchObject({
        started: 1,
        playersWithRetry: 1,
        retryRate: 1,
      });
    });

    it("never counts another institution's events", async () => {
      const a = await metrics("empresa-a");
      const b = await metrics("empresa-b");

      // Empresa-b reuses the ids p1 to p12, and all of them retried.
      expect(a.sample.players).toBe(7);
      expect(b.sample).toMatchObject({ players: 12, insufficient: false });
      expect(challenge(b, "prompt")).toMatchObject({
        started: 12,
        playersWithRetry: 12,
        totalRetries: 12,
      });
      expect(b.groups).toEqual([
        { groupSlug: "equipe-1", players: 12, insufficient: false },
      ]);
    });

    it("answers an unknown institution with an empty scope", async () => {
      const result = await metrics("empresa-c");

      expect(result.sample).toEqual({
        players: 0,
        sessions: 0,
        insufficient: false,
        minimum: 0,
      });
      expect(result.lastEventAt).toBeNull();
      expect(result.groups).toEqual([]);
      expect(result.summary).toEqual({
        uniquePlayers: 0,
        sessions: 0,
        playersWithRetry: 0,
        playersWithRetryRate: null,
      });
      expect(result.phases).toEqual([
        {
          phase: "level_01",
          started: 0,
          insufficient: false,
          completed: 0,
          completionRate: null,
          medianDurationMs: null,
        },
      ]);
      expect(result.challenges.map((c) => c.id)).toEqual([
        "F1-INSTR",
        "F1-EVID",
        "F1-VERIF",
        "F1-SUP",
      ]);
      expect(result.funnels.map((f) => f.phase)).toEqual(["level_01"]);
      expect(result.funnels[0].steps.every((step) => step.players === 0)).toBe(
        true,
      );
      expect(JSON.stringify(result)).not.toMatch(/NaN|Infinity/);
      for (const c of result.challenges) {
        for (const value of Object.values(c)) {
          if (typeof value === "number")
            expect(Number.isFinite(value)).toBe(true);
        }
      }
    });
  });

  describe("slugs of invite links", () => {
    // The longest institution slug onboarding gives and the longest group
    // slug `groupSlugFor` gives. Both columns are varchar without a limit.
    const institution = `${"a".repeat(100)}-1a2b`;
    const longGroup = groupSlugFor(`Equipe ${"z".repeat(70)}`);

    it("stores and filters by the longest institution and group slugs", async () => {
      expect(longGroup).toHaveLength(64);
      await start("p1", "level", { institution, group: longGroup });
      await start("p2", "level", { institution, group: "equipe-1" });

      const all = await metrics(institution);
      const one = await metrics(institution, { group: longGroup });

      expect(all.groups).toEqual([
        { groupSlug: "equipe-1", players: 1, insufficient: false },
        { groupSlug: longGroup, players: 1, insufficient: false },
      ]);
      expect(one.sample.players).toBe(1);
      expect(one.filters.group).toBe(longGroup);
    });
  });

  describe("period", () => {
    it("cuts the days at midnight in Brasília time and reports the last event", async () => {
      // 2026-11-01 02:00 UTC is still October 31 in Brasília.
      await start("early", "level", { at: "2026-11-01T02:00:00Z" });
      // 2026-12-01 02:00 UTC is still November 30 in Brasília.
      await start("late", "level", { at: "2026-12-01T02:00:00Z" });
      await start("inside", "level", { at: "2026-11-15T12:00:00Z" });

      const result = await metrics("empresa-a");

      expect(result.sample.players).toBe(2);
      expect(result.lastEventAt).toBe("2026-12-01T02:00:00.000Z");
    });

    it("leaves out events after the last day", async () => {
      await start("inside", "level", { at: "2026-11-10T12:00:00Z" });
      await start("after", "level", { at: "2026-11-20T12:00:00Z" });

      const result = await metrics("empresa-a", { to: "2026-11-15" });

      expect(result.sample.players).toBe(1);
      expect(result.lastEventAt).toBe("2026-11-10T12:00:00.000Z");
    });
  });

  describe("phase filter", () => {
    beforeEach(async () => {
      await start("p1", "level");
      await event({
        user: "p2",
        type: "progression_start",
        metadata: { level_id: "level_02", step: "level" },
      });
      await event({
        user: "p2",
        type: "progression_start",
        metadata: { level_id: "level_02", step: "context", floor: 1 },
      });
    });

    it("lists every phase with events when there is no phase filter", async () => {
      const result = await metrics("empresa-a");

      expect(result.phases.map((p) => p.phase)).toEqual([
        "level_01",
        "level_02",
      ]);
      expect(result.challenges.map((c) => c.id)).toEqual([
        "F1-INSTR",
        "F1-EVID",
        "F1-VERIF",
        "F1-SUP",
        "F2-CONT",
        "F2-AMB",
        "F2-PROT",
        "F2-SUP",
      ]);
      expect(result.funnels.map((f) => f.phase)).toEqual([
        "level_01",
        "level_02",
      ]);
      expect(result.funnels[0].steps[0]).toEqual({
        id: "level_01:start",
        label: "Início da Fase 1",
        players: 1,
      });
    });

    it("counts the repairs of the Fase 2 apart from the Fase 1", async () => {
      const phase2 = (type: string, step: string, rest: Metadata = {}) =>
        event({
          user: "p2",
          type,
          metadata: { level_id: "level_02", step, floor: 1, ...rest },
        });
      await phase2("progression_attempt", "context", {
        attempt: 1,
        is_correct: false,
        choice_ids: ["tray:andar1_b_log"],
      });
      await phase2("progression_attempt", "context", {
        attempt: 2,
        is_correct: true,
      });
      await phase2("progression_complete", "context", { duration_ms: 4000 });
      await phase2("progression_start", "supervision");
      await start("p1", "supervision");
      await complete("p1", "supervision", 1000);

      const result = await metrics("empresa-a");

      expect(challenge(result, "context", "level_02")).toMatchObject({
        id: "F2-CONT",
        started: 1,
        completed: 1,
        playersWithRetry: 1,
        totalRetries: 1,
        firstTryRate: 0,
        medianDurationMs: 4000,
      });
      expect(challenge(result, "supervision", "level_01")).toMatchObject({
        id: "F1-SUP",
        completed: 1,
      });
      expect(challenge(result, "supervision", "level_02")).toMatchObject({
        id: "F2-SUP",
        started: 1,
        completed: 0,
      });
      expect(result.summary.playersWithRetry).toBe(1);
      expect(result.funnels[1].steps.map((step) => step.players)).toEqual([
        1, 1, 0, 0, 0, 0,
      ]);
      expect(result.recommendations.map((r) => r.challengeId)).toEqual(
        result.challenges.map((c) => c.id),
      );

      const compared = await benchmarkService.benchmark(
        "empresa-a",
        NOVEMBER,
        NOW,
      );
      expect(compared.challenges.map((c) => c.id)).toEqual(
        result.challenges.map((c) => c.id),
      );
      expect(
        compared.challenges.find((c) => c.id === "F2-CONT")?.institution,
      ).toMatchObject({ started: 1, playersWithRetry: 1 });
    });

    it("leaves out a step that is not a challenge of its phase", async () => {
      const stray = { level_id: "level_02", step: "grounding", floor: 2 };
      await event({ user: "p3", type: "progression_start", metadata: stray });
      for (const n of [1, 2]) {
        await event({
          user: "p3",
          type: "progression_attempt",
          metadata: { ...stray, attempt: n, is_correct: false },
        });
      }

      const result = await metrics("empresa-a", { phase: "level_02" });

      expect(result.summary.playersWithRetry).toBe(0);
      expect(result.challenges.map((c) => c.step)).not.toContain("grounding");
    });

    it("keeps only the events of the phase asked for", async () => {
      const result = await metrics("empresa-a", { phase: "level_02" });

      expect(result.sample.players).toBe(1);
      expect(result.phases).toEqual([
        {
          phase: "level_02",
          started: 1,
          completed: 0,
          completionRate: 0,
          medianDurationMs: null,
          insufficient: false,
        },
      ]);
      expect(challenge(result, "context", "level_02").started).toBe(1);
      expect(result.funnels[0].steps.map((step) => step.id)).toEqual([
        "level_02:start",
        "F2-CONT",
        "F2-AMB",
        "F2-PROT",
        "F2-SUP",
        "level_02:complete",
      ]);
      expect(result.funnels[0].steps[0].label).toBe("Início da Fase 2");
    });
  });

  describe("boss and AI tokens (#462)", () => {
    const at2 = (
      user: string,
      type: string,
      metadata: Metadata,
      extra: Extra = {},
    ) =>
      event({
        user,
        type,
        metadata: { level_id: "level_02", floor: 4, ...metadata },
        ...extra,
      });
    const fight = (user: string, won: boolean[], extra: Extra = {}) =>
      won.reduce(async (before, isWin, index) => {
        await before;
        await at2(user, "progression_start", { step: "boss" }, extra);
        await at2(
          user,
          "progression_attempt",
          { step: "boss", attempt: index + 1, is_correct: isWin },
          extra,
        );
        if (!isWin) return;
        await at2(
          user,
          "progression_complete",
          { step: "boss", attempt_count: index + 1, duration_ms: 60_000 },
          extra,
        );
      }, Promise.resolve());

    it("counts the fight apart from the challenges, the funnel and the retry", async () => {
      await fight("p1", [false, false, true]);
      await fight("p2", [false]);
      await fight("p3", [true], { institution: "empresa-b" });

      const result = await metrics("empresa-a");

      expect(result.bosses).toEqual([
        {
          phase: "level_02",
          started: 2,
          insufficient: false,
          completed: 1,
          completionRate: 1 / 2,
          medianAttempts: 2,
          medianDurationMs: 60_000,
        },
      ]);
      expect(result.summary.playersWithRetry).toBe(0);
      expect(result.summary.playersWithRetryRate).toBeNull();
      expect(result.challenges.map((c) => c.step)).not.toContain("boss");
      expect(JSON.stringify(result.funnels)).not.toContain("boss");
    });

    it("keeps the fight out of the comparison with every player", async () => {
      await fight("p1", [false, true]);
      await fight("p2", [true], { institution: "empresa-b" });

      const compared = await benchmarkService.benchmark(
        "empresa-a",
        NOVEMBER,
        NOW,
      );

      // Only a row of the comparison brings a phase in, and there is none.
      expect(compared.challenges.map((c) => c.phase)).not.toContain("level_02");
    });

    it("sends no fight and no token in a scope of fewer than 10 players", async () => {
      await fight("p1", [true]);
      await at2("p1", "token_collect", { token_id: "t_1", balance: 1 });

      const result = await strictService.metrics(
        "empresa-a",
        { ...NOVEMBER, phase: "level_02" },
        NOW,
      );

      expect(result.sample).toMatchObject({ players: 1, insufficient: true });
      expect(result.bosses).toEqual([]);
      expect(result.tokens).toEqual([]);
    });

    it("counts each token and each spender once per player", async () => {
      await start("p1", "level");
      await at2("p1", "progression_start", { step: "level" });
      const collect = (user: string, token_id: string, extra?: Extra) =>
        at2(user, "token_collect", { floor: 1, token_id, balance: 1 }, extra);
      await collect("p1", "t_1");
      await collect("p1", "t_1", { session: "session-p1-b" });
      await collect("p1", "t_2");
      await collect("p2", "t_1");
      await collect("p9", "t_1", { institution: "empresa-b" });
      const spend = (user: string) =>
        at2(user, "token_spend", { cost: 3, spent: 3, balance: 0 });
      await spend("p1");
      await spend("p1");
      await spend("p2");

      const result = await metrics("empresa-a");

      expect(result.tokens).toEqual([
        {
          phase: "level_01",
          collectors: 0,
          avgCollected: null,
          spenders: 0,
        },
        {
          phase: "level_02",
          collectors: 2,
          avgCollected: 1.5,
          spenders: 2,
        },
      ]);
    });

    it("answers with a stored spend that overflows an int", async () => {
      await at2("p1", "token_spend", { cost: 3, spent: 3, balance: 0 });
      await at2("p2", "token_spend", {
        cost: 3,
        spent: 3_000_000_000,
        balance: 0,
      });

      const result = await metrics("empresa-a", { phase: "level_02" });

      expect(result.tokens).toMatchObject([{ phase: "level_02", spenders: 2 }]);
    });

    it("hides the numbers of fewer than 10 players", async () => {
      for (let i = 1; i <= 10; i++) {
        const user = `p${i}`;
        await at2(user, "progression_start", { step: "level" });
        await at2(user, "token_collect", { token_id: "t_1", balance: 1 });
      }
      await fight("p1", [true]);
      await at2("p1", "token_spend", { cost: 3, spent: 3, balance: 0 });

      const result = await strictService.metrics(
        "empresa-a",
        { ...NOVEMBER, phase: "level_02" },
        NOW,
      );

      expect(result.bosses).toEqual([
        {
          phase: "level_02",
          started: 1,
          insufficient: true,
          completed: null,
          completionRate: null,
          medianAttempts: null,
          medianDurationMs: null,
        },
      ]);
      expect(result.tokens).toEqual([
        {
          phase: "level_02",
          collectors: 10,
          avgCollected: 1,
          spenders: 1,
        },
      ]);
    });
  });

  describe("tokens with few collectors (#462)", () => {
    it("hides the average of fewer than 10 collectors", async () => {
      const at2 = (user: string, type: string, metadata: Metadata) =>
        event({
          user,
          type,
          metadata: { level_id: "level_02", floor: 4, ...metadata },
        });
      for (let i = 1; i <= 10; i++) {
        await at2(`p${i}`, "token_spend", { cost: 3, spent: 3, balance: 0 });
      }
      await at2("p1", "token_collect", { token_id: "t_1", balance: 1 });

      const result = await strictService.metrics(
        "empresa-a",
        { ...NOVEMBER, phase: "level_02" },
        NOW,
      );

      expect(result.tokens).toEqual([
        { phase: "level_02", collectors: 1, avgCollected: null, spenders: 10 },
      ]);
    });
  });

  describe("sample size", () => {
    it("flags a group with fewer than 10 players and clears one with 10", async () => {
      for (let i = 1; i <= 10; i++) {
        await start(`big-${i}`, "level", { group: "equipe-grande" });
      }
      for (let i = 1; i <= 9; i++) {
        await start(`small-${i}`, "level", { group: "equipe-pequena" });
      }

      const strict = (query: { group?: string } = {}) =>
        strictService.metrics("empresa-a", { ...NOVEMBER, ...query }, NOW);
      const all = await strict();
      const big = await strict({ group: "equipe-grande" });
      const small = await strict({ group: "equipe-pequena" });

      expect(all.groups).toEqual([
        { groupSlug: "equipe-grande", players: 10, insufficient: false },
        { groupSlug: "equipe-pequena", players: 9, insufficient: true },
      ]);
      expect(big.sample).toMatchObject({ players: 10, insufficient: false });
      expect(small.sample).toMatchObject({ players: 9, insufficient: true });
      // Below the minimum, only the sample size leaves the back.
      expect(small.summary).toEqual({
        uniquePlayers: 9,
        sessions: 9,
        playersWithRetry: null,
        playersWithRetryRate: null,
      });
      expect(small.phases).toEqual([]);
      expect(small.challenges).toEqual([]);
      expect(small.funnels).toEqual([]);
      expect(small.recommendations).toEqual([]);
      // A challenge hidden for its own small sample gets no classification.
      expect(
        big.recommendations.find((r) => r.step === "prompt"),
      ).toMatchObject({ level: "insufficient", rule: "R0" });
      // With 10 players the phase shows, but a challenge nobody started
      // stays hidden: it has fewer than 10 players of its own.
      expect(big.phases[0]).toMatchObject({ started: 10, insufficient: false });
      expect(challenge(big, "prompt")).toMatchObject({
        started: 0,
        insufficient: true,
        completed: null,
        retryRate: null,
      });
    });

    it("hides in the funnel who completed a step fewer than 10 started", async () => {
      for (let i = 1; i <= 12; i++) {
        await start(`player-${i}`, "level");
      }
      for (let i = 1; i <= 5; i++) {
        await start(`player-${i}`, "supervision");
      }
      for (let i = 1; i <= 2; i++) {
        await complete(`player-${i}`, "supervision");
        await complete(`player-${i}`, "level");
      }

      const result = await strictService.metrics("empresa-a", NOVEMBER, NOW);

      expect(result.sample).toMatchObject({ players: 12, insufficient: false });
      expect(challenge(result, "supervision")).toMatchObject({
        started: 5,
        insufficient: true,
        completed: null,
      });
      expect(result.funnels[0].steps).toEqual([
        { id: "level_01:start", label: "Início da Fase 1", players: 12 },
        { id: "F1-INSTR", label: "Reparo de Instrução", players: null },
        { id: "F1-EVID", label: "Reparo de Evidências", players: null },
        { id: "F1-VERIF", label: "Reparo de Verificação", players: null },
        { id: "F1-SUP", label: "Decisão de Supervisão", players: null },
        { id: "level_01:complete", label: "Conclusão da Fase 1", players: 2 },
      ]);
    });
  });

  describe("benchmark against every player (#388)", () => {
    function benchmark(
      institution: string,
      query: { group?: string; phase?: string } = {},
      strict = false,
    ): Promise<DashboardBenchmarkDto> {
      const target = strict ? strictBenchmarkService : benchmarkService;
      return target.benchmark(institution, { ...NOVEMBER, ...query }, NOW);
    }

    function prompt(
      result: DashboardBenchmarkDto,
    ): DashboardBenchmarkChallengeDto {
      const found = result.challenges.find(
        (c) => c.step === "prompt" && c.phase === "level_01",
      );
      if (!found) throw new Error("no prompt challenge");
      return found;
    }

    async function tries(
      user: string,
      count: number,
      firstCorrect: boolean,
      extra: Extra = {},
    ): Promise<void> {
      for (let n = 1; n <= count; n++) {
        await attempt(
          user,
          "prompt",
          n,
          n === 1 ? firstCorrect : n === count,
          extra,
        );
      }
    }

    describe("with a known history in two institutions and without invite", () => {
      // empresa-a: a1 right on the first try, a2 two tries, a3 four tries
      // across two sessions, a4 starts and never tries. a1 and a2 are in
      // equipe-1, a3 and a4 in equipe-2.
      // empresa-b: b1 three tries, b2 one wrong try.
      // Without invite: n1 two tries.
      beforeEach(async () => {
        for (const p of ["a1", "a2"]) await start(p, "prompt");
        for (const p of ["a3", "a4"]) {
          await start(p, "prompt", { group: "equipe-2" });
        }
        for (const p of ["b1", "b2"]) {
          await start(p, "prompt", { institution: "empresa-b" });
        }
        await start("n1", "prompt", { institution: null });

        await tries("a1", 1, true);
        await tries("a2", 2, false);
        await tries("a3", 2, false, { group: "equipe-2" });
        await tries("a3", 2, false, {
          group: "equipe-2",
          session: "session-a3-b",
        });
        await tries("b1", 3, false, { institution: "empresa-b" });
        await tries("b2", 1, false, { institution: "empresa-b" });
        await tries("n1", 2, false, { institution: null });
      });

      it("counts the institution and every player with the same definitions", async () => {
        const result = await benchmark("empresa-a");

        expect(result.filters).toEqual({
          from: "2026-11-01",
          to: "2026-11-30",
          group: null,
          phase: null,
        });
        expect(result.institution).toEqual({ players: 4, insufficient: false });
        expect(result.overall).toEqual({ players: 7, insufficient: false });
        expect(prompt(result).institution).toEqual({
          started: 4,
          insufficient: false,
          attempted: 3,
          firstTryCorrect: 1,
          firstTryRate: 1 / 3,
          playersWithRetry: 2,
          retryRate: 0.5,
          distribution: [
            { attempts: "1", players: 1, rate: 1 / 3 },
            { attempts: "2", players: 1, rate: 1 / 3 },
            { attempts: "3", players: 0, rate: 0 },
            { attempts: "4+", players: 1, rate: 1 / 3 },
          ],
        });
        expect(prompt(result).overall).toEqual({
          started: 7,
          insufficient: false,
          attempted: 6,
          firstTryCorrect: 1,
          firstTryRate: 1 / 6,
          playersWithRetry: 4,
          retryRate: 4 / 7,
          distribution: [
            { attempts: "1", players: 2, rate: 2 / 6 },
            { attempts: "2", players: 2, rate: 2 / 6 },
            { attempts: "3", players: 1, rate: 1 / 6 },
            { attempts: "4+", players: 1, rate: 1 / 6 },
          ],
        });
      });

      it("matches the retry of GET /dashboard/metrics", async () => {
        const result = await benchmark("empresa-a");
        const fromMetrics = challenge(await metrics("empresa-a"), "prompt");

        expect(prompt(result).institution).toMatchObject({
          started: fromMetrics.started,
          playersWithRetry: fromMetrics.playersWithRetry,
          retryRate: fromMetrics.retryRate,
          firstTryRate: fromMetrics.firstTryRate,
        });
      });

      it("applies the group filter only to the institution side", async () => {
        const result = await benchmark("empresa-a", { group: "equipe-1" });

        expect(result.filters.group).toBe("equipe-1");
        expect(result.institution.players).toBe(2);
        expect(prompt(result).institution.started).toBe(2);
        expect(result.overall.players).toBe(7);
        expect(prompt(result).overall.started).toBe(7);
      });

      it("never names another institution or a group", async () => {
        const body = JSON.stringify(await benchmark("empresa-a"));

        expect(body).not.toContain("empresa-b");
        expect(body).not.toContain("empresa-a");
        expect(body).not.toContain("equipe-");
        expect(body).not.toContain("institutionSlug");
        expect(body).not.toContain("groupSlug");
      });
    });

    describe("minimum sample", () => {
      async function players(
        prefix: string,
        count: number,
        institution: string | null,
      ): Promise<void> {
        for (let i = 1; i <= count; i++) {
          await start(`${prefix}-${i}`, "prompt", { institution });
          await tries(`${prefix}-${i}`, 2, false, { institution });
        }
      }

      it("hides the overall side with fewer than 10 players outside the institution", async () => {
        await players("a", 12, "empresa-a");
        await players("b", 5, "empresa-b");
        await players("n", 4, null);

        const result = await benchmark("empresa-a", {}, true);

        // 21 players in total, but only 9 outside empresa-a. Subtracting
        // empresa-a would give away those 9.
        expect(result.overall).toEqual({ players: null, insufficient: true });
        expect(prompt(result).overall).toEqual({
          started: null,
          insufficient: true,
          attempted: null,
          firstTryCorrect: null,
          firstTryRate: null,
          playersWithRetry: null,
          retryRate: null,
          distribution: [],
        });
        expect(prompt(result).institution).toMatchObject({
          started: 12,
          insufficient: false,
          playersWithRetry: 12,
        });
      });

      it("shows the overall side with 10 players outside the institution", async () => {
        await players("a", 12, "empresa-a");
        await players("b", 5, "empresa-b");
        await players("n", 5, null);

        const result = await benchmark("empresa-a", {}, true);

        expect(result.overall).toEqual({ players: 22, insufficient: false });
        expect(prompt(result).overall).toMatchObject({
          started: 22,
          insufficient: false,
          retryRate: 1,
        });
      });

      it("hides the institution side below 10 players and keeps the overall", async () => {
        await players("a", 9, "empresa-a");
        await players("b", 12, "empresa-b");

        const result = await benchmark("empresa-a", {}, true);

        expect(result.institution).toEqual({ players: 9, insufficient: true });
        expect(prompt(result).institution).toMatchObject({
          started: null,
          insufficient: true,
          distribution: [],
        });
        expect(prompt(result).overall).toMatchObject({
          started: 21,
          insufficient: false,
        });
      });

      it("hides a challenge that fewer than 10 outside the institution started", async () => {
        await players("a", 12, "empresa-a");
        for (let i = 1; i <= 12; i++) {
          await start(`b-${i}`, "level", { institution: "empresa-b" });
        }
        for (let i = 1; i <= 3; i++) {
          await start(`b-${i}`, "prompt", { institution: "empresa-b" });
        }

        const result = await benchmark("empresa-a", {}, true);

        expect(result.overall).toEqual({ players: 24, insufficient: false });
        expect(prompt(result).overall).toMatchObject({
          started: null,
          insufficient: true,
        });
      });
    });
  });
});
