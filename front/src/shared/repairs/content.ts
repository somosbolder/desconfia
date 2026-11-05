import { z } from "zod";

// Content of the four repair terminals. The text lives in
// public/assets/data/levels/<level>/repairs/*.json; this file only defines
// the shape, so the game and the React panels agree on it.

export const REPAIR_KINDS = [
  "prompt",
  "grounding",
  "verification",
  "supervision",
] as const;
export type RepairKind = (typeof REPAIR_KINDS)[number];

// Texts shown in a terminal accept two marks: *word* highlights the action
// the player takes, and [KEY] draws a keyboard key.
const headerSchema = z.object({
  terminal: z.string(),
  title: z.string(),
  instructions: z.string(),
});

export const sourcesSchema = z.object({
  sources: z
    .array(
      z.object({
        id: z.string(),
        code: z.string(),
        title: z.string(),
        items: z.array(z.string()),
      }),
    )
    .min(1),
});

export const promptContentSchema = headerSchema
  .extend({
    controls: z.string(),
    zoneCapacity: z.number().int().positive(),
    poolLabel: z.string(),
    dropHint: z.string(),
    validateLabel: z.string(),
    validateDisabledHint: z.string(),
    categories: z
      .array(z.object({ id: z.string(), label: z.string(), hint: z.string() }))
      .min(1),
    blocks: z
      .array(
        z.object({ id: z.string(), text: z.string(), category: z.string() }),
      )
      .min(1),
  })
  .refine(
    (c) =>
      c.blocks.every((b) => c.categories.some((cat) => cat.id === b.category)),
    { message: "every block category must exist in categories" },
  );

export const groundingContentSchema = headerSchema
  .extend({
    controls: z.string(),
    confirmLabel: z.string(),
    emptyLabel: z.string(),
    targets: z.array(z.object({ id: z.string(), label: z.string() })).min(1),
    claims: z
      .array(
        z.object({
          id: z.string(),
          text: z.string(),
          answer: z.string(),
        }),
      )
      .min(1),
  })
  .refine(
    (c) => c.claims.every((cl) => c.targets.some((t) => t.id === cl.answer)),
    {
      message: "every claim answer must exist in targets",
    },
  );

/** What the player answers about each segment of Maria's response. */
export const VERDICTS = ["confere", "contestar", "sem-evidencia"] as const;
export type Verdict = (typeof VERDICTS)[number];

export const verificationContentSchema = headerSchema.extend({
  controls: z.string(),
  maxIntegrity: z.number().int().positive(),
  labels: z.object({
    testimony: z.string(),
    integrity: z.string(),
    evidence: z.string(),
    previous: z.string(),
    next: z.string(),
    confirm: z.string(),
    contest: z.string(),
    noEvidence: z.string(),
    confirmStamp: z.string(),
    contestStamp: z.string(),
    noEvidenceStamp: z.string(),
    collapsedTitle: z.string(),
    collapsedBody: z.string(),
    explanationTitle: z.string(),
  }),
  /** The rule of each answer, shown next to the buttons. */
  rules: z.object({
    confere: z.string(),
    contestar: z.string(),
    "sem-evidencia": z.string(),
  }),
  segments: z
    .array(
      z
        .object({
          id: z.string(),
          text: z.string(),
          verdict: z.enum(VERDICTS),
          fixed: z.string().optional(),
          /** Source items that back the verdict. Empty when no source does. */
          evidence: z.array(z.string()),
          /** How the sources treat the claim, shown after the first error. */
          explanation: z.string(),
        })
        .refine(
          (s) =>
            s.verdict === "sem-evidencia"
              ? s.evidence.length === 0
              : s.evidence.length > 0,
          {
            message:
              "sem-evidencia takes no evidence; confere and contestar need one",
          },
        ),
    )
    .min(1),
});

// The supervision shows the verification segments, so it only holds the
// decision, one right answer among the decisions, and the chat return.
export const supervisionContentSchema = headerSchema
  .extend({
    controls: z.string(),
    responseLabel: z.string(),
    flawLegend: z.string(),
    decisionLabel: z.string(),
    confirmLabel: z.string(),
    wrongTitle: z.string(),
    answer: z.string(),
    decisions: z
      .array(
        z.object({
          id: z.string(),
          label: z.string(),
          description: z.string(),
          /** What Maria says once the player registers this decision. */
          feedback: z.string(),
        }),
      )
      .min(2),
    /**
     * Back in the chat after the right decision: Maria sends the revised
     * response, with each flaw swapped for its `fixed` text, and closes the
     * case. The right decision's feedback opens her closing lines.
     */
    chatReturn: z.object({
      label: z.string(),
      title: z.string(),
      speaker: z.string(),
      modules: z.array(z.string()).min(1),
      revisedIntro: z.string(),
      closing: z.array(z.string()).min(1),
      finishLabel: z.string(),
      controls: z.string(),
    }),
  })
  .refine((c) => c.decisions.some((d) => d.id === c.answer), {
    message: "answer must exist in decisions",
  });

export type RepairSources = z.infer<typeof sourcesSchema>["sources"];
export type PromptContent = z.infer<typeof promptContentSchema>;
export type GroundingContent = z.infer<typeof groundingContentSchema>;
export type VerificationContent = z.infer<typeof verificationContentSchema>;
export type SupervisionContent = z.infer<typeof supervisionContentSchema>;

export interface RepairContentBundle {
  sources: RepairSources;
  prompt: PromptContent;
  grounding: GroundingContent;
  verification: VerificationContent;
  supervision: SupervisionContent;
}

export type RepairContentFiles = Record<keyof RepairContentBundle, unknown>;

/**
 * Validates the raw JSON of every repair file. Returns the issues instead of
 * throwing, so a broken text file disables the terminals without crashing
 * the level.
 */
export function parseRepairContent(
  raw: RepairContentFiles,
):
  | { ok: true; content: RepairContentBundle }
  | { ok: false; errors: string[] } {
  const results = {
    sources: sourcesSchema.safeParse(raw.sources),
    prompt: promptContentSchema.safeParse(raw.prompt),
    grounding: groundingContentSchema.safeParse(raw.grounding),
    verification: verificationContentSchema.safeParse(raw.verification),
    supervision: supervisionContentSchema.safeParse(raw.supervision),
  };

  const errors = Object.entries(results).flatMap(([file, result]) =>
    result.success
      ? []
      : result.error.issues.map(
          (issue) => `${file}: ${issue.path.join(".")} ${issue.message}`,
        ),
  );

  if (
    errors.length > 0 ||
    !results.sources.success ||
    !results.prompt.success ||
    !results.grounding.success ||
    !results.verification.success ||
    !results.supervision.success
  ) {
    return { ok: false, errors };
  }

  return {
    ok: true,
    content: {
      sources: results.sources.data.sources,
      prompt: results.prompt.data,
      grounding: results.grounding.data,
      verification: results.verification.data,
      supervision: results.supervision.data,
    },
  };
}
