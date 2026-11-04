"use client";

import { Box, ButtonBase } from "@mui/material";
import { keyframes } from "@mui/material/styles";
import { type ReactNode, useEffect, useState } from "react";

import type {
  SupervisionContent,
  VerificationContent,
} from "@/shared/repairs/content";

import { Feedback, RepairButton, RepairHeader } from "./primitives";
import { takeKey, useRepairKeys } from "./RepairKeys";
import {
  cursorOutline,
  labelXs,
  REPAIR_ANIMATIONS,
  REPAIR_FONTS,
  REPAIR_RADIUS,
  rc,
} from "./repairTokens";
import type { RepairPanelProps } from "./types";
import { useRepairProgress } from "./useRepairProgress";

/** Time between two flaws turning into their revised text. */
export const REVEAL_STEP_MS = 700;

type Segment = VerificationContent["segments"][number];

type Progress = {
  selected: string | null;
  /** The right decision is registered, so the chat return shows. */
  solved: boolean;
};

const panelSx = {
  borderRadius: REPAIR_RADIUS.md,
  border: `1px solid ${rc("border")}`,
  bgcolor: rc("card"),
  p: 2,
} as const;

const flawSx = {
  color: "inherit",
  bgcolor: rc("destructive", 0.18),
  textDecoration: "underline",
  textDecorationColor: rc("destructive"),
  textUnderlineOffset: "3px",
  borderRadius: REPAIR_RADIUS.sm,
  px: 0.25,
} as const;

// The revised text lights up and settles, inline with the rest.
const settle = keyframes`
  from { background-color: ${rc("success", 0.6)}; }
  to { background-color: ${rc("success", 0.18)}; }
`;

const fixedSx = {
  color: "inherit",
  bgcolor: rc("success", 0.18),
  textDecoration: "underline",
  textDecorationColor: rc("success"),
  textUnderlineOffset: "3px",
  borderRadius: REPAIR_RADIUS.sm,
  px: 0.25,
  animation: `${settle} 0.9s ease-out both`,
} as const;

/**
 * Maria's response, segment by segment. Flaws are marked, except the first
 * `revealed` ones, which show their revised text instead.
 */
function ResponseText({
  segments,
  revealed = 0,
}: {
  segments: Segment[];
  revealed?: number;
}) {
  let flawIndex = 0;
  return (
    <Box component="p" sx={{ m: 0, fontSize: "0.9rem", lineHeight: 1.7 }}>
      {segments.map((segment) => {
        if (segment.verdict === "confere") return `${segment.text} `;
        const fixed = flawIndex < revealed && segment.fixed;
        flawIndex += 1;
        return (
          <span key={segment.id}>
            {fixed ? (
              <Box component="mark" data-fixed sx={fixedSx}>
                {segment.fixed}
              </Box>
            ) : (
              <Box component="mark" data-flaw={segment.verdict} sx={flawSx}>
                {segment.text}
              </Box>
            )}{" "}
          </span>
        );
      })}
    </Box>
  );
}

/**
 * Last terminal of the archive. The player reads Maria's response with the
 * flaws found in the Verification and decides what happens to it. Only one
 * decision is right; a wrong one shows why and counts an error. The right
 * one takes the player back to the chat, where Maria sends the revised
 * response, as in the prototype.
 */
export function SupervisionRepair({
  instanceId,
  content,
  onAttempt,
  onSolved,
}: RepairPanelProps) {
  const [progress, setProgress] = useRepairProgress<Progress>(
    instanceId,
    () => ({ selected: null, solved: false }),
  );
  // Reopened after the decision: the revised text shows at once.
  const [reopenedSolved] = useState(progress.solved);

  if (progress.solved) {
    return (
      <ChatReturn
        supervision={content.supervision}
        segments={content.verification.segments}
        animate={!reopenedSolved}
        onFinish={onSolved}
      />
    );
  }

  return (
    <DecisionStage
      supervision={content.supervision}
      segments={content.verification.segments}
      selected={progress.selected}
      onSelect={(id) => setProgress((p) => ({ ...p, selected: id }))}
      onRegister={(choice) => {
        const correct = choice === content.supervision.answer;
        onAttempt({ correct, wrongCount: correct ? 0 : 1, choice });
        if (correct) setProgress((p) => ({ ...p, solved: true }));
        return correct;
      }}
    />
  );
}

function DecisionStage({
  supervision,
  segments,
  selected,
  onSelect,
  onRegister,
}: {
  supervision: SupervisionContent;
  segments: Segment[];
  selected: string | null;
  onSelect: (id: string) => void;
  /** Reports the decision and returns whether it is the right one. */
  onRegister: (choice: string) => boolean;
}) {
  const { decisions } = supervision;
  // The last wrong decision registered: what Maria comments on.
  const [wrongId, setWrongId] = useState<string | null>(null);
  // Changes on every wrong decision, so the shake replays.
  const [wrongTick, setWrongTick] = useState(0);
  const wrongDecision = decisions.find((d) => d.id === wrongId);

  function move(step: number) {
    const index = decisions.findIndex((d) => d.id === selected);
    const next =
      index < 0
        ? step > 0
          ? 0
          : decisions.length - 1
        : (index + step + decisions.length) % decisions.length;
    const decision = decisions[next];
    if (decision) onSelect(decision.id);
  }

  function register() {
    if (!selected) return;
    if (onRegister(selected)) return;
    setWrongId(selected);
    setWrongTick((t) => t + 1);
  }

  useRepairKeys((e) => {
    const key = e.key.toLowerCase();
    if (key === "a" || key === "arrowleft") {
      takeKey(e);
      move(-1);
      return true;
    }
    if (key === "d" || key === "arrowright") {
      takeKey(e);
      move(1);
      return true;
    }
    if (key === "enter" || key === " ") {
      takeKey(e);
      if (!e.repeat) register();
      return true;
    }
    return false;
  });

  return (
    <StageLayout>
      <RepairHeader
        terminal={supervision.terminal}
        title={supervision.title}
        instructions={supervision.instructions}
      />

      <Box
        component="section"
        aria-label={supervision.responseLabel}
        sx={panelSx}
      >
        <Box
          sx={{
            display: "flex",
            flexWrap: "wrap",
            alignItems: "center",
            justifyContent: "space-between",
            gap: 1,
            mb: 1.5,
          }}
        >
          <Box component="p" sx={{ ...labelXs, m: 0, color: rc("primary") }}>
            {supervision.responseLabel}
          </Box>
          <Box
            component="p"
            sx={{
              ...labelXs,
              m: 0,
              display: "flex",
              alignItems: "center",
              gap: 0.75,
            }}
          >
            <Box
              component="span"
              sx={{
                width: 12,
                height: 12,
                borderRadius: REPAIR_RADIUS.sm,
                bgcolor: rc("destructive", 0.25),
                borderBottom: `2px solid ${rc("destructive")}`,
              }}
            />
            {supervision.flawLegend}
          </Box>
        </Box>
        <ResponseText segments={segments} />
      </Box>

      <Box component="section" aria-label={supervision.decisionLabel}>
        <Box component="p" sx={{ ...labelXs, mt: 0, mb: 1 }}>
          {supervision.decisionLabel}
        </Box>
        <Box
          role="radiogroup"
          aria-label={supervision.decisionLabel}
          sx={{
            display: "grid",
            gap: 1.5,
            gridTemplateColumns: {
              xs: "1fr",
              sm: `repeat(${decisions.length}, 1fr)`,
            },
          }}
        >
          {decisions.map((decision) => {
            const isSelected = decision.id === selected;
            const isWrong = decision.id === wrongId;
            return (
              <ButtonBase
                key={isWrong ? `${decision.id}-${wrongTick}` : decision.id}
                role="radio"
                aria-checked={isSelected}
                onClick={() => onSelect(decision.id)}
                sx={{
                  display: "flex",
                  flexDirection: "column",
                  alignItems: "flex-start",
                  justifyContent: "flex-start",
                  textAlign: "left",
                  borderRadius: REPAIR_RADIUS.md,
                  border: "1px solid",
                  p: 2,
                  transition: "all 150ms",
                  borderColor: isWrong
                    ? rc("destructive")
                    : isSelected
                      ? rc("primary")
                      : rc("border"),
                  bgcolor: isWrong
                    ? rc("destructive", 0.12)
                    : isSelected
                      ? rc("primary", 0.15)
                      : rc("surface"),
                  ...(isSelected && cursorOutline(2)),
                  ...(isWrong && { animation: REPAIR_ANIMATIONS.shake }),
                  "&:hover": {
                    borderColor: isWrong ? rc("destructive") : rc("primary"),
                  },
                }}
              >
                <Box
                  component="span"
                  sx={{
                    fontFamily: REPAIR_FONTS.display,
                    fontSize: "0.875rem",
                    fontWeight: 600,
                    letterSpacing: "0.04em",
                    color: isWrong ? rc("destructive") : rc("foreground"),
                  }}
                >
                  {decision.label}
                </Box>
                <Box
                  component="span"
                  sx={{
                    mt: 0.5,
                    fontSize: "0.75rem",
                    color: rc("mutedForeground"),
                  }}
                >
                  {decision.description}
                </Box>
              </ButtonBase>
            );
          })}
        </Box>
      </Box>

      {wrongDecision && (
        <Feedback
          key={`${wrongDecision.id}-${wrongTick}`}
          tone="warn"
          title={supervision.wrongTitle}
        >
          <p>{wrongDecision.feedback}</p>
        </Feedback>
      )}

      <StageFooter controls={supervision.controls}>
        <RepairButton disabled={!selected} onClick={register}>
          {supervision.confirmLabel}
        </RepairButton>
      </StageFooter>
    </StageLayout>
  );
}

function ChatReturn({
  supervision,
  segments,
  animate,
  onFinish,
}: {
  supervision: SupervisionContent;
  segments: Segment[];
  animate: boolean;
  onFinish: () => void;
}) {
  const chat = supervision.chatReturn;
  const flaws = segments.filter((s) => s.verdict !== "confere").length;
  const [revealed, setRevealed] = useState(animate ? 0 : flaws);
  const done = revealed >= flaws;
  const answerFeedback = supervision.decisions.find(
    (d) => d.id === supervision.answer,
  )?.feedback;

  // One flaw at a time turns into its revised text.
  useEffect(() => {
    if (revealed >= flaws) return;
    const timer = window.setTimeout(
      () => setRevealed(revealed + 1),
      REVEAL_STEP_MS,
    );
    return () => window.clearTimeout(timer);
  }, [revealed, flaws]);

  useRepairKeys((e) => {
    const key = e.key.toLowerCase();
    if (key === "enter" || key === " ") {
      takeKey(e);
      if (!e.repeat && done) onFinish();
      return true;
    }
    return false;
  });

  return (
    <StageLayout>
      <Box
        sx={{
          display: "flex",
          flexWrap: "wrap",
          alignItems: "center",
          justifyContent: "space-between",
          gap: 2,
        }}
      >
        <RepairHeader terminal={chat.label} title={chat.title} />
        <MariaModules speaker={chat.speaker} modules={chat.modules} />
      </Box>

      <ChatBubble speaker={chat.speaker}>
        <p>{chat.revisedIntro}</p>
        <Box
          data-testid="revised-response"
          sx={{
            mt: 1.5,
            borderRadius: REPAIR_RADIUS.md,
            border: `1px solid ${rc("primary", 0.4)}`,
            bgcolor: rc("surface"),
            p: 1.5,
          }}
        >
          <ResponseText segments={segments} revealed={revealed} />
        </Box>
      </ChatBubble>

      {done && (
        <ChatBubble speaker={chat.speaker}>
          {[answerFeedback, ...chat.closing]
            .filter((line): line is string => Boolean(line))
            .map((line) => (
              <p key={line}>{line}</p>
            ))}
        </ChatBubble>
      )}

      <StageFooter controls={chat.controls}>
        <RepairButton disabled={!done} onClick={onFinish}>
          {chat.finishLabel}
        </RepairButton>
      </StageFooter>
    </StageLayout>
  );
}

function StageLayout({ children }: { children: ReactNode }) {
  return (
    <Box
      sx={{
        display: "flex",
        // Lets the panel shrink inside the modal and scroll on short screens.
        minHeight: 0,
        flexDirection: "column",
        gap: 2.5,
        overflowY: "auto",
        pr: 5,
        pb: 0.5,
      }}
    >
      {children}
    </Box>
  );
}

function StageFooter({
  controls,
  children,
}: {
  controls: string;
  children: ReactNode;
}) {
  return (
    <Box
      sx={{
        display: "flex",
        flexDirection: "column",
        alignItems: "center",
        gap: 1.5,
        textAlign: "center",
      }}
    >
      {children}
      <Box
        component="p"
        sx={{
          m: 0,
          fontFamily: REPAIR_FONTS.mono,
          fontSize: "0.65rem",
          color: rc("mutedForeground"),
        }}
      >
        {controls}
      </Box>
    </Box>
  );
}

function ChatBubble({
  speaker,
  children,
}: {
  speaker: string;
  children: ReactNode;
}) {
  return (
    <Box
      sx={{
        ...panelSx,
        animation: REPAIR_ANIMATIONS.rise,
        fontSize: "0.875rem",
        "& > p": { m: 0 },
        "& > p + p": { mt: 1 },
      }}
    >
      <Box component="p" sx={{ ...labelXs, mb: 0.5 }}>
        {speaker}
      </Box>
      {children}
    </Box>
  );
}

/** Maria with one light per repaired module, all on at the end. */
function MariaModules({
  speaker,
  modules,
}: {
  speaker: string;
  modules: string[];
}) {
  return (
    <Box sx={{ display: "flex", alignItems: "center", gap: 1.5 }}>
      <Box
        sx={{
          display: "grid",
          placeItems: "center",
          width: 48,
          height: 48,
          flexShrink: 0,
          borderRadius: "50%",
          border: `1px solid ${rc("primary", 0.5)}`,
          bgcolor: rc("primary", 0.1),
        }}
      >
        <Box
          sx={{
            width: 20,
            height: 20,
            transform: "rotate(45deg)",
            borderRadius: REPAIR_RADIUS.sm,
            bgcolor: rc("primary"),
          }}
        />
      </Box>
      <Box>
        <Box
          component="p"
          sx={{
            m: 0,
            fontFamily: REPAIR_FONTS.display,
            fontSize: "0.875rem",
            fontWeight: 600,
            textTransform: "uppercase",
          }}
        >
          {speaker}
        </Box>
        <Box sx={{ mt: 0.5, display: "flex", gap: 0.75 }}>
          {modules.map((module) => (
            <Box
              key={module}
              component="span"
              title={module}
              aria-label={module}
              sx={{
                width: 24,
                height: 6,
                borderRadius: 999,
                bgcolor: rc("success"),
              }}
            />
          ))}
        </Box>
      </Box>
    </Box>
  );
}
