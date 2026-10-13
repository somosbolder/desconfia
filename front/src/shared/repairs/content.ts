import { z } from "zod";

// Content of the three repair terminals. The text lives in
// public/assets/data/levels/<level>/repairs/*.json; this file only defines
// the shape, so the game and the React panels agree on it.

export const REPAIR_KINDS = ["prompt", "grounding", "verification"] as const;
export type RepairKind = (typeof REPAIR_KINDS)[number];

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

export const verificationContentSchema = headerSchema.extend({
  controls: z.string(),
  maxIntegrity: z.number().int().positive(),
  noEvidence: z.object({ key: z.string(), code: z.string(), text: z.string() }),
  labels: z.object({
    testimony: z.string(),
    integrity: z.string(),
    evidence: z.string(),
    previous: z.string(),
    next: z.string(),
    confirm: z.string(),
    contest: z.string(),
    confirmStamp: z.string(),
    contestStamp: z.string(),
    collapsedTitle: z.string(),
    collapsedBody: z.string(),
    hintTitle: z.string(),
  }),
  segments: z
    .array(
      z.object({
        id: z.string(),
        text: z.string(),
        flaw: z.enum(["inventado", "divergente", "sem-evidencia"]).nullable(),
        fixed: z.string().optional(),
        evidence: z.array(z.string()).min(1),
        hint: z.string(),
      }),
    )
    .min(1),
});

export type RepairSources = z.infer<typeof sourcesSchema>["sources"];
export type PromptContent = z.infer<typeof promptContentSchema>;
export type GroundingContent = z.infer<typeof groundingContentSchema>;
export type VerificationContent = z.infer<typeof verificationContentSchema>;

export interface RepairContentBundle {
  sources: RepairSources;
  prompt: PromptContent;
  grounding: GroundingContent;
  verification: VerificationContent;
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
    !results.verification.success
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
    },
  };
}
