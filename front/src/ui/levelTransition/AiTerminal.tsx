"use client";

import MemoryOutlined from "@mui/icons-material/MemoryOutlined";
import WarningAmberOutlined from "@mui/icons-material/WarningAmberOutlined";
import { Box } from "@mui/material";
import { useEffect, useRef, useState } from "react";

import type { AiChatBundle } from "@/shared/aiChat/content";
import { speakerInitials } from "@/shared/dialogue/speakerLine";
import { useTypewriter } from "@/ui/hooks/useTypewriter";
import { useRepairKeys } from "@/ui/repairs/RepairKeys";
import {
  AiMessage,
  DraftCard,
  NewsCard,
  PlayerMessage,
  SystemCard,
  TerminalButton,
} from "@/ui/terminal/TerminalParts";
import { type TerminalBar, TerminalShell } from "@/ui/terminal/TerminalShell";
import { tc } from "@/ui/terminal/terminalTokens";

/**
 * Where the conversation is. "mission": the mission card. "request": the
 * player's request waits to be sent. "answer": the AI's flawed draft.
 * "analysis": the doubt, the AI's admission and the way to the level.
 */
type Step = "mission" | "request" | "answer" | "analysis";

const NEXT_STEP: Record<Exclude<Step, "analysis">, Step> = {
  mission: "request",
  request: "answer",
  answer: "analysis",
};

/** Between the lines typed as one text. No line of the content has it. */
const LINE_BREAK = "\n";

/** Sof-IA's lines in a step: her answer with the draft, or her admission. */
function aiLines(chat: AiChatBundle["chat"], step: Step): string[] {
  if (step === "answer") {
    return [chat.answerIntro.text, ...chat.draft.paragraphs];
  }
  if (step === "analysis") return chat.admission.map((line) => line.text);
  return [];
}

/**
 * The Sof-IA terminal the office computer opens, over the whole canvas.
 * Each step of the conversation waits for a button or ENTER, and the last
 * one hands control to `onConfirm`. Sof-IA's lines are typed letter by
 * letter. Until they end, ENTER or a click on the conversation completes
 * them, and the button of the next step waits. ESC closes the open panel
 * first, then the terminal, through `onClose`.
 */
export function AiTerminal({
  content,
  onConfirm,
  onClose,
}: {
  content: AiChatBundle;
  onConfirm: () => void;
  onClose: () => void;
}) {
  const { frame, chat, sources } = content;
  const [step, setStep] = useState<Step>("mission");
  // A new conversation remounts the stream, so its lines animate again.
  const [conversation, setConversation] = useState(0);

  const typing = useTypewriter(aiLines(chat, step).join(LINE_BREAK));

  const advance = () => {
    if (!typing.done) typing.skip();
    else if (step === "analysis") onConfirm();
    else setStep(NEXT_STEP[step]);
  };

  const restart = () => {
    setStep("mission");
    setConversation((n) => n + 1);
  };

  const bar: TerminalBar = {
    mission: { text: chat.hints.mission },
    request: {
      text: chat.request.text,
      emphasis: true,
      reply: { label: chat.labels.send, onClick: advance },
    },
    answer: {
      text: chat.hints.answer,
      reply: {
        label: chat.labels.doubt,
        onClick: advance,
        disabled: !typing.done,
      },
    },
    analysis: { text: chat.hints.analysis },
  }[step];

  return (
    <TerminalShell
      frame={frame}
      label={chat.terminal.label}
      subtitle={chat.terminal.subtitle}
      panels={{
        history: content.history ?? chat.briefing ?? [],
        sources,
        help: chat.help,
      }}
      bar={bar}
      onRestart={restart}
      onClose={onClose}
    >
      <Conversation
        key={conversation}
        content={content}
        step={step}
        typed={typing.shown.split(LINE_BREAK)}
        typing={!typing.done}
        onAdvance={advance}
        onConfirm={onConfirm}
      />
    </TerminalShell>
  );
}

function Conversation({
  content,
  step,
  typed,
  typing,
  onAdvance,
  onConfirm,
}: {
  content: AiChatBundle;
  step: Step;
  /** What shows of each of Sof-IA's lines in this step. */
  typed: readonly string[];
  /** Sof-IA is still typing. */
  typing: boolean;
  onAdvance: () => void;
  onConfirm: () => void;
}) {
  const { frame, chat } = content;
  const { speakers } = frame;
  const streamRef = useRef<HTMLDivElement>(null);

  useRepairKeys((e) => {
    if (e.key !== "Enter") return false;
    e.preventDefault();
    // A held key repeats. Only a new press completes a line or moves on.
    if (!e.repeat) onAdvance();
    return true;
  });

  // Steps and typed letters grow the bottom, so the stream follows them.
  // biome-ignore lint/correctness/useExhaustiveDependencies: runs per letter
  useEffect(() => {
    const el = streamRef.current;
    if (el) el.scrollTop = el.scrollHeight;
  }, [step, typed.join(LINE_BREAK), typing]);

  const answered = step === "answer" || step === "analysis";
  const [intro, ...draft] = step === "answer" ? typed : aiLines(chat, "answer");

  return (
    <Box
      ref={streamRef}
      onClick={typing ? onAdvance : undefined}
      sx={{ flex: 1, overflowY: "auto" }}
    >
      <Box
        sx={{
          mx: "auto",
          maxWidth: 768,
          display: "flex",
          flexDirection: "column",
          gap: 3,
          px: 2,
          py: 4,
        }}
      >
        <NewsCard {...chat.news} />

        <SystemCard
          tone="warning"
          icon={WarningAmberOutlined}
          label={chat.mission.label}
          title={chat.mission.title}
        >
          <CardDetail>{chat.mission.detail}</CardDetail>
          <Box sx={{ mt: 2 }}>
            <TerminalButton
              onClick={onAdvance}
              disabled={step !== "mission"}
              arrow={step === "mission"}
            >
              {step === "mission" ? chat.mission.start : chat.mission.started}
            </TerminalButton>
          </Box>
        </SystemCard>

        {answered && (
          <>
            <PlayerMessage
              label={speakers.playerLabel}
              initials={speakerInitials(speakers.player)}
            >
              {chat.request.text}
            </PlayerMessage>
            <AiMessage label={speakers.aiLabel}>
              <p>{intro}</p>
            </AiMessage>
            {draft.length > 0 && (
              <AiMessage label={speakers.aiLabel} wide>
                <DraftCard
                  title={chat.draftTitle}
                  sentences={chat.draft.paragraphs}
                  typed={draft}
                />
              </AiMessage>
            )}
          </>
        )}

        {step === "analysis" && (
          <>
            <PlayerMessage
              label={speakers.playerLabel}
              initials={speakerInitials(speakers.player)}
            >
              {chat.doubt.text}
            </PlayerMessage>
            <AiMessage label={speakers.aiLabel}>
              {chat.admission.slice(0, typed.length).map((line, i) => (
                <p key={line.text}>{typed[i]}</p>
              ))}
            </AiMessage>
            {!typing && (
              <SystemCard
                tone="electric"
                icon={MemoryOutlined}
                label={chat.analysis.label}
                title={chat.analysis.title}
              >
                <Box sx={{ mt: 2 }}>
                  <TerminalButton onClick={onConfirm} arrow>
                    {chat.analysis.enter}
                  </TerminalButton>
                </Box>
              </SystemCard>
            )}
          </>
        )}
      </Box>
    </Box>
  );
}

function CardDetail({ children }: { children: string }) {
  return (
    <Box
      component="p"
      sx={{
        mt: 0.5,
        mb: 0,
        fontSize: "0.875rem",
        color: tc("mutedForeground"),
      }}
    >
      {children}
    </Box>
  );
}
