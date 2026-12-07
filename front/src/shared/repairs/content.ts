import { z } from "zod";

import { type TerminalFrame, terminalFrameSchema } from "../terminal/content";
import {
  type AmbiguityPuzzleContent,
  ambiguityPuzzleSchema,
} from "./ambiguity";
import { type ContextPuzzleContent, contextPuzzleSchema } from "./context";
import { headerSchema } from "./header";
import { type ProtocolPuzzleContent, protocolPuzzleSchema } from "./protocol";

// Content of the repair terminals. The text lives in
// public/assets/data/levels/<level>/repairs/*.json; this file only defines
// the shape, so the game and the React panels agree on it.

export const REPAIR_KINDS = [
  "prompt",
  "grounding",
  "verification",
  "supervision",
  "context",
  "ambiguity",
  "protocol",
] as const;
export type RepairKind = (typeof REPAIR_KINDS)[number];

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

// A block either belongs to a category or is a distractor, a request that
// belongs nowhere. `why` tells what is wrong with a distractor.
const promptBlockSchema = z
  .object({
    id: z.string(),
    text: z.string(),
    category: z.string().optional(),
    why: z.string().optional(),
  })
  .refine((b) => (b.category === undefined) !== (b.why === undefined), {
    message: "a block has either a category or, as a distractor, a why",
  });

export const promptContentSchema = headerSchema
  .extend({
    controls: z.string(),
    zoneCapacity: z.number().int().positive(),
    poolLabel: z.string(),
    dropHint: z.string(),
    validateLabel: z.string(),
    validateDisabledHint: z.string(),
    /**
     * What Sof-IA says about each wrong block after a validation. Fills in
     * {text}, {why}, {zone}, {describes} and {zoneDescribes}.
     */
    warnings: z.object({ distractor: z.string(), wrongZone: z.string() }),
    categories: z
      .array(
        z.object({
          id: z.string(),
          label: z.string(),
          hint: z.string(),
          /** What a block of this category tells the AI, for the warnings. */
          describes: z.string(),
        }),
      )
      .min(1),
    blocks: z.array(promptBlockSchema).min(1),
  })
  .refine(
    (c) =>
      c.blocks.every(
        (b) =>
          b.category === undefined ||
          c.categories.some((cat) => cat.id === b.category),
      ),
    { message: "every block category must exist in categories" },
  )
  .refine(
    (c) =>
      c.categories.every(
        (cat) =>
          c.blocks.filter((b) => b.category === cat.id).length ===
          c.zoneCapacity,
      ),
    { message: "every category needs exactly zoneCapacity blocks" },
  );

export const groundingContentSchema = headerSchema
  .extend({
    controls: z.string(),
    confirmLabel: z.string(),
    emptyLabel: z.string(),
    /**
     * Why a connection is wrong, after a check. `missingSource`: a source
     * backs the claim, but the player picked none. `noSource`: no source
     * backs it. `wrongSource`: another source backs it.
     */
    feedback: z.object({
      missingSource: z.string(),
      noSource: z.string(),
      wrongSource: z.string(),
    }),
    targets: z.array(z.object({ id: z.string(), label: z.string() })).min(1),
    claims: z
      .array(
        z.object({
          id: z.string(),
          text: z.string(),
          answer: z.string(),
          /** Where the sources stand on the claim, once it is right. */
          why: z.string(),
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

/** What the player answers about each segment of Sof-IA's response. */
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
          /** What Sof-IA says once the player registers this decision. */
          feedback: z.string(),
        }),
      )
      .min(2),
    /**
     * Back in the chat after the right decision: Sof-IA sends the revised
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
  frame: TerminalFrame;
  sources: RepairSources;
  prompt: PromptContent;
  grounding: GroundingContent;
  verification: VerificationContent;
  supervision: SupervisionContent;
  /** The block terminals of Fase 2. Only a level that has them brings them. */
  context?: ContextPuzzleContent;
  ambiguity?: AmbiguityPuzzleContent;
  protocol?: ProtocolPuzzleContent;
}

/** The kinds a level may leave out. */
export const BLOCK_REPAIR_KINDS = ["context", "ambiguity", "protocol"] as const;
export type BlockRepairKind = (typeof BLOCK_REPAIR_KINDS)[number];

// A mapped type keeps the `?` of the optional kinds. Record would not.
export type RepairContentFiles = { [K in keyof RepairContentBundle]: unknown };

function issuesOf(
  file: string,
  result: { success: boolean; error?: z.ZodError },
): string[] {
  return result.success || !result.error
    ? []
    : result.error.issues.map(
        (issue) => `${file}: ${issue.path.join(".")} ${issue.message}`,
      );
}

/**
 * Validates the raw JSON of every repair file. Returns the issues instead of
 * throwing, so a broken text file disables the terminals without crashing
 * the level. An optional kind is checked when its key is present, even with
 * an undefined value: a file the level declares must load.
 */
export function parseRepairContent(
  raw: RepairContentFiles,
):
  | { ok: true; content: RepairContentBundle }
  | { ok: false; errors: string[] } {
  const results = {
    frame: terminalFrameSchema.safeParse(raw.frame),
    sources: sourcesSchema.safeParse(raw.sources),
    prompt: promptContentSchema.safeParse(raw.prompt),
    grounding: groundingContentSchema.safeParse(raw.grounding),
    verification: verificationContentSchema.safeParse(raw.verification),
    supervision: supervisionContentSchema.safeParse(raw.supervision),
  };
  const blocks = {
    context:
      "context" in raw ? contextPuzzleSchema.safeParse(raw.context) : null,
    ambiguity:
      "ambiguity" in raw
        ? ambiguityPuzzleSchema.safeParse(raw.ambiguity)
        : null,
    protocol:
      "protocol" in raw ? protocolPuzzleSchema.safeParse(raw.protocol) : null,
  };

  const errors = [
    ...Object.entries(results).flatMap(([file, result]) =>
      issuesOf(file, result),
    ),
    ...Object.entries(blocks).flatMap(([file, result]) =>
      result ? issuesOf(file, result) : [],
    ),
  ];

  if (
    errors.length > 0 ||
    !results.frame.success ||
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
      frame: results.frame.data,
      sources: results.sources.data.sources,
      prompt: results.prompt.data,
      grounding: results.grounding.data,
      verification: results.verification.data,
      supervision: results.supervision.data,
      ...(blocks.context?.success && { context: blocks.context.data }),
      ...(blocks.ambiguity?.success && { ambiguity: blocks.ambiguity.data }),
      ...(blocks.protocol?.success && { protocol: blocks.protocol.data }),
    },
  };
}
