"use client";

import { Box } from "@mui/material";
import { type ReactNode, useEffect, useRef, useState } from "react";

import type { AiChatBundle, AiChatContent } from "@/shared/aiChat/content";
import { REPAIR_KINDS } from "@/shared/repairs/content";
import { RepairButton, SourcesPanel } from "@/ui/repairs/primitives";
import { useRepairKeys } from "@/ui/repairs/RepairKeys";
import {
  labelXs,
  REPAIR_ANIMATIONS,
  REPAIR_FONTS,
  REPAIR_RADIUS,
  rc,
} from "@/ui/repairs/repairTokens";

import { AiChatIntro } from "./AiChatIntro";

/** 0: the request. 1: the AI's answer. 2: the doubt and the AI's admission. */
type Beat = 0 | 1 | 2;

/**
 * Opens on the intro, then the player asks the AI for help and reads its
 * flawed answer. Each step waits for a button or ENTER. The last one hands
 * control to `onConfirm`.
 */
export function AiChat({
  content,
  onConfirm,
}: {
  content: AiChatBundle;
  onConfirm: () => void;
}) {
  const { chat, sources, answer } = content;
  const [started, setStarted] = useState(false);
  const [beat, setBeat] = useState<Beat>(0);
  const scrollRef = useRef<HTMLDivElement>(null);

  const advance = () => {
    if (!started) setStarted(true);
    else if (beat === 2) onConfirm();
    else setBeat(beat === 0 ? 1 : 2);
  };

  useRepairKeys((e) => {
    if (e.key !== "Enter") return false;
    e.preventDefault();
    advance();
    return true;
  });

  // The conversation opens at the top. Each later beat adds lines at the
  // bottom, so the panel follows them.
  // biome-ignore lint/correctness/useExhaustiveDependencies: runs per step
  useEffect(() => {
    const el = scrollRef.current;
    if (el) el.scrollTop = beat === 0 ? 0 : el.scrollHeight;
  }, [started, beat]);

  return (
    <Box
      ref={scrollRef}
      sx={{
        display: "flex",
        flexDirection: "column",
        gap: 3,
        minHeight: 0,
        overflowY: "auto",
      }}
    >
      {started ? (
        <AiChatConversation
          chat={chat}
          sources={sources}
          answer={answer}
          beat={beat}
          onAdvance={advance}
        />
      ) : (
        <AiChatIntro chat={chat} onStart={advance} />
      )}
    </Box>
  );
}

function AiChatConversation({
  chat,
  sources,
  answer,
  beat,
  onAdvance,
}: AiChatBundle & { beat: Beat; onAdvance: () => void }) {
  return (
    <>
      <AiAvatar name={chat.speakers.ai} modules={chat.modules} />

      <Section title={chat.sourcesTitle}>
        <SourcesPanel sources={sources} />
      </Section>

      <Section title={chat.chatTitle} subtitle={chat.chatSubtitle}>
        <Box sx={{ display: "flex", flexDirection: "column", gap: 2 }}>
          <Bubble who="player" speakers={chat.speakers}>
            {chat.request}
          </Bubble>

          {beat >= 1 && (
            <Bubble who="ai" speakers={chat.speakers}>
              <Box component="p" sx={{ mt: 0, mb: 1 }}>
                {chat.answerIntro}
              </Box>
              <Box
                sx={{
                  borderRadius: REPAIR_RADIUS.md,
                  border: `1px solid ${rc("border")}`,
                  bgcolor: rc("surface"),
                  p: 1.5,
                  lineHeight: 1.625,
                }}
              >
                {answer.join(" ")}
              </Box>
            </Bubble>
          )}

          {beat >= 2 && (
            <>
              <Bubble who="player" speakers={chat.speakers}>
                {chat.doubt}
              </Bubble>
              <Bubble who="ai" speakers={chat.speakers}>
                {chat.admission.map((line) => (
                  <Box component="p" key={line} sx={{ m: 0 }}>
                    {line}
                  </Box>
                ))}
              </Bubble>
            </>
          )}
        </Box>

        <Box sx={{ mt: 3, display: "flex", flexWrap: "wrap", gap: 1.5 }}>
          {beat === 0 && (
            <RepairButton onClick={onAdvance}>{chat.labels.send}</RepairButton>
          )}
          {beat === 1 && (
            <>
              <RepairButton variant="ghost" onClick={onAdvance}>
                {chat.labels.doubt}
              </RepairButton>
              <Box
                component="p"
                sx={{
                  width: "100%",
                  m: 0,
                  fontSize: "0.75rem",
                  color: rc("mutedForeground"),
                }}
              >
                {chat.labels.readHint}
              </Box>
            </>
          )}
          {beat === 2 && (
            <RepairButton onClick={onAdvance}>{chat.labels.enter}</RepairButton>
          )}
        </Box>
      </Section>
    </>
  );
}

function Section({
  title,
  subtitle,
  children,
}: {
  title: string;
  subtitle?: string;
  children: ReactNode;
}) {
  return (
    <Box
      component="section"
      sx={{
        flexShrink: 0,
        borderRadius: REPAIR_RADIUS.lg,
        border: `1px solid ${rc("border")}`,
        p: { xs: 2, md: 3 },
      }}
    >
      <Box
        component="header"
        sx={{
          mb: 2,
          pb: 1.5,
          display: "flex",
          alignItems: "baseline",
          justifyContent: "space-between",
          gap: 2,
          borderBottom: `1px solid ${rc("border")}`,
        }}
      >
        <Box
          component="h2"
          sx={{
            m: 0,
            fontFamily: REPAIR_FONTS.display,
            fontSize: "1.125rem",
            fontWeight: 600,
          }}
        >
          {title}
        </Box>
        {subtitle && <Box sx={labelXs}>{subtitle}</Box>}
      </Box>
      {children}
    </Box>
  );
}

function Bubble({
  who,
  speakers,
  children,
}: {
  who: "player" | "ai";
  speakers: AiChatContent["speakers"];
  children: ReactNode;
}) {
  const isPlayer = who === "player";
  return (
    <Box
      sx={{
        display: "flex",
        justifyContent: isPlayer ? "flex-end" : "flex-start",
        animation: REPAIR_ANIMATIONS.rise,
      }}
    >
      <Box
        sx={{
          maxWidth: "80%",
          borderRadius: REPAIR_RADIUS.lg,
          border: `1px solid ${isPlayer ? rc("accent", 0.4) : rc("border")}`,
          bgcolor: isPlayer ? rc("accent", 0.1) : rc("card"),
          p: 2,
          fontSize: "0.875rem",
          "& > p + p": { mt: 1 },
        }}
      >
        <Box component="p" sx={{ ...labelXs, mt: 0, mb: 0.5 }}>
          {isPlayer ? speakers.player : speakers.ai}
        </Box>
        {children}
      </Box>
    </Box>
  );
}

/**
 * The AI with one light per repair terminal. Before the level every light
 * is off and the avatar flickers.
 */
function AiAvatar({
  name,
  modules,
}: {
  name: string;
  modules: AiChatContent["modules"];
}) {
  return (
    <Box sx={{ display: "flex", alignItems: "center", gap: 1.5 }}>
      <Box
        sx={{
          display: "grid",
          placeItems: "center",
          flexShrink: 0,
          width: 48,
          height: 48,
          borderRadius: "50%",
          border: `1px solid ${rc("primary", 0.5)}`,
          bgcolor: rc("primary", 0.1),
          animation: REPAIR_ANIMATIONS.flicker,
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
          {name}
        </Box>
        <Box sx={{ mt: 0.5, display: "flex", gap: 0.75 }}>
          {REPAIR_KINDS.map((kind) => (
            <Box
              key={kind}
              title={modules[kind]}
              sx={{
                width: 24,
                height: 6,
                borderRadius: "9999px",
                bgcolor: rc("border"),
              }}
            />
          ))}
        </Box>
      </Box>
    </Box>
  );
}
