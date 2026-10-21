"use client";

import ChevronLeftIcon from "@mui/icons-material/ChevronLeft";
import ChevronRightIcon from "@mui/icons-material/ChevronRight";
import { Box, ButtonBase } from "@mui/material";
import useEmblaCarousel from "embla-carousel-react";
import { useCallback, useEffect, useRef, useState } from "react";

import type {
  RepairSources,
  VerificationContent,
} from "@/shared/repairs/content";

import {
  Feedback,
  RepairButton,
  RepairHeader,
  SourcesPanel,
} from "./primitives";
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
import { type EmblaApi, useSlideOpacity } from "./useSlideOpacity";

const TYPE_MS = 22;
const STAMP_MS = 900;
const COLLAPSE_MS = 1600;

type Action = "confere" | "contestar";
const ACTIONS: Action[] = ["confere", "contestar"];

type Segment = VerificationContent["segments"][number];
type Evidence = { key: string; code: string; text: string };

/** What survives closing and reopening the terminal. */
interface VerificationProgress {
  index: number;
  integrity: number;
}

/** Every source item can be presented as evidence, plus "no source". */
function buildEvidence(
  sources: RepairSources,
  noEvidence: Evidence,
): Evidence[] {
  return [
    ...sources.flatMap((src) =>
      src.items.map((text, i) => ({
        key: `${src.id}-${i}`,
        code: src.code,
        text,
      })),
    ),
    noEvidence,
  ];
}

// Text typed letter by letter. A new text restarts the typing.
function useTypewriter(text: string) {
  const [typed, setTyped] = useState({ text, count: 0 });
  if (typed.text !== text) setTyped({ text, count: 0 });
  const count = typed.text === text ? typed.count : 0;
  const done = count >= text.length;

  useEffect(() => {
    if (done) return;
    const id = window.setTimeout(
      () => setTyped({ text, count: count + 1 }),
      TYPE_MS,
    );
    return () => window.clearTimeout(id);
  }, [text, count, done]);

  return {
    shown: text.slice(0, count),
    done,
    skip: () => setTyped({ text, count: text.length }),
  };
}

const arrowSx = {
  display: "flex",
  width: 32,
  height: 32,
  flexShrink: 0,
  alignItems: "center",
  justifyContent: "center",
  borderRadius: REPAIR_RADIUS.md,
  color: rc("mutedForeground"),
  transition: "color 150ms, background-color 150ms",
  "&:hover": { bgcolor: rc("primary", 0.1), color: rc("primary") },
  "&.Mui-disabled": { opacity: 0.3 },
} as const;

function EvidenceCarousel({
  evidence,
  noEvidenceKey,
  locked,
  previousLabel,
  nextLabel,
  onSelect,
  onApi,
}: {
  evidence: Evidence[];
  noEvidenceKey: string;
  locked: boolean;
  previousLabel: string;
  nextLabel: string;
  onSelect: (index: number) => void;
  onApi: (api: EmblaApi | undefined) => void;
}) {
  const [emblaRef, api] = useEmblaCarousel({ loop: true, align: "center" });
  const [selected, setSelected] = useState(0);

  useSlideOpacity(api);

  useEffect(() => {
    onApi(api);
  }, [api, onApi]);

  useEffect(() => {
    if (!api) return;
    const handle = () => {
      const index = api.selectedScrollSnap();
      setSelected(index);
      onSelect(index);
    };
    api.on("select", handle);
    return () => {
      api.off("select", handle);
    };
  }, [api, onSelect]);

  return (
    <Box sx={{ display: "flex", alignItems: "center", gap: 1 }}>
      <ButtonBase
        aria-label={previousLabel}
        disabled={locked}
        onClick={() => api?.scrollPrev()}
        sx={arrowSx}
      >
        <ChevronLeftIcon />
      </ButtonBase>

      <Box
        sx={{
          flex: 1,
          overflow: "hidden",
          borderRadius: REPAIR_RADIUS.md,
          border: `1px solid ${rc("border")}`,
          bgcolor: rc("surface"),
        }}
      >
        <Box
          ref={emblaRef}
          sx={{
            cursor: locked ? "default" : "grab",
            pointerEvents: locked ? "none" : "auto",
          }}
        >
          <Box sx={{ display: "flex", touchAction: "pan-y" }}>
            {evidence.map((ev, i) => {
              const center = i === selected;
              const tone = !center
                ? {
                    borderColor: rc("border"),
                    bgcolor: rc("card"),
                    color: rc("mutedForeground"),
                  }
                : ev.key === noEvidenceKey
                  ? {
                      borderColor: rc("warning"),
                      bgcolor: rc("warning", 0.2),
                      color: rc("warning"),
                    }
                  : {
                      borderColor: rc("primary"),
                      bgcolor: rc("primary", 0.2),
                      color: rc("primary"),
                    };
              return (
                <Box
                  key={ev.key}
                  // Embla already drops the click that follows a drag.
                  onClick={() => api?.scrollTo(i)}
                  sx={{
                    minWidth: 0,
                    flex: "0 0 25%",
                    p: 0.75,
                    transition: "opacity 150ms",
                  }}
                >
                  <Box
                    sx={{
                      display: "flex",
                      height: 108,
                      flexDirection: "column",
                      alignItems: "center",
                      justifyContent: "center",
                      gap: 0.5,
                      borderRadius: REPAIR_RADIUS.md,
                      border: "1px solid",
                      px: 1,
                      textAlign: "center",
                      userSelect: "none",
                      ...tone,
                    }}
                  >
                    <Box
                      component="span"
                      sx={{
                        fontFamily: REPAIR_FONTS.mono,
                        fontSize: "0.6rem",
                        letterSpacing: "0.1em",
                      }}
                    >
                      {ev.code}
                    </Box>
                    <Box
                      component="span"
                      sx={{ fontSize: "0.75rem", lineHeight: 1.4 }}
                    >
                      {ev.text}
                    </Box>
                  </Box>
                </Box>
              );
            })}
          </Box>
        </Box>
      </Box>

      <ButtonBase
        aria-label={nextLabel}
        disabled={locked}
        onClick={() => api?.scrollNext()}
        sx={arrowSx}
      >
        <ChevronRightIcon />
      </ButtonBase>
    </Box>
  );
}

/** Interrogated segments so far: flawed ones struck through with the fix. */
function SegmentLog({ segments }: { segments: Segment[] }) {
  return (
    <Box
      component="ul"
      sx={{
        m: 0,
        p: 2,
        listStyle: "none",
        borderRadius: REPAIR_RADIUS.md,
        border: `1px solid ${rc("border")}`,
        bgcolor: rc("surface"),
        fontSize: "0.875rem",
        "& > li + li": { mt: 1 },
      }}
    >
      {segments.map((s) => (
        <Box component="li" key={s.id} sx={{ display: "flex", gap: 1 }}>
          <Box
            component="span"
            sx={{
              fontFamily: REPAIR_FONTS.mono,
              fontSize: "0.75rem",
              color: s.flaw ? rc("destructive") : rc("success"),
            }}
          >
            {s.flaw ? "✗" : "✓"}
          </Box>
          <span>
            {s.flaw ? (
              <>
                <Box
                  component="span"
                  sx={{
                    color: rc("mutedForeground"),
                    textDecoration: "line-through",
                    textDecorationColor: rc("destructive"),
                  }}
                >
                  {s.text}
                </Box>{" "}
                <Box component="span" sx={{ color: rc("success") }}>
                  {s.fixed}
                </Box>
              </>
            ) : (
              s.text
            )}
          </span>
        </Box>
      ))}
    </Box>
  );
}

export function VerificationRepair({
  instanceId,
  content,
  onAttempt,
  onSolved,
}: RepairPanelProps) {
  const verification = content.verification;
  const { segments, labels, maxIntegrity, noEvidence } = verification;
  const [evidence] = useState(() => buildEvidence(content.sources, noEvidence));

  const [progress, setProgress] = useRepairProgress<VerificationProgress>(
    instanceId,
    () => ({ index: 0, integrity: maxIntegrity }),
  );
  const { index, integrity } = progress;

  const [wrongHere, setWrongHere] = useState(0);
  // Error counter: changes the testimony box key to restart the shake.
  const [wrongTick, setWrongTick] = useState(0);
  const [wrongNow, setWrongNow] = useState(false);
  const [action, setAction] = useState(0);
  const [evidenceIndex, setEvidenceIndex] = useState(0);
  const [stamp, setStamp] = useState<Action | null>(null);
  const [collapsed, setCollapsed] = useState(false);
  const api = useRef<EmblaApi | undefined>(undefined);
  const timer = useRef<number | undefined>(undefined);

  const seg = segments[index];
  const testimony = useTypewriter(seg?.text ?? "");
  const busy = stamp !== null || collapsed;
  const canAct = !busy && testimony.done;

  useEffect(() => () => window.clearTimeout(timer.current), []);

  const pickEvidence = useCallback((i: number) => {
    setEvidenceIndex(i);
    setWrongNow(false);
  }, []);

  const setApi = useCallback((a: EmblaApi | undefined) => {
    api.current = a;
  }, []);

  function answer(chosen: Action) {
    if (!seg || !canAct) return;
    setAction(ACTIONS.indexOf(chosen));
    const key = evidence[evidenceIndex]?.key ?? "";
    const correct =
      chosen === (seg.flaw ? "contestar" : "confere") &&
      seg.evidence.includes(key);
    onAttempt({ correct, wrongCount: correct ? 0 : 1 });

    if (correct) {
      setStamp(chosen);
      setWrongNow(false);
      timer.current = window.setTimeout(() => {
        setStamp(null);
        setWrongHere(0);
        if (index + 1 >= segments.length) {
          onSolved();
        } else {
          setProgress((p) => ({ ...p, index: p.index + 1 }));
        }
      }, STAMP_MS);
      return;
    }

    setWrongTick((t) => t + 1);
    setWrongNow(true);
    setWrongHere((w) => w + 1);
    const left = integrity - 1;
    setProgress((p) => ({ ...p, integrity: left }));
    if (left <= 0) {
      setCollapsed(true);
      timer.current = window.setTimeout(() => {
        setCollapsed(false);
        setWrongHere(0);
        setWrongNow(false);
        setProgress({ index: 0, integrity: maxIntegrity });
      }, COLLAPSE_MS);
    }
  }

  useRepairKeys((e) => {
    const key = e.key.toLowerCase();
    if (key === "a" || key === "arrowleft") {
      takeKey(e);
      if (!busy) api.current?.scrollPrev();
      return true;
    }
    if (key === "d" || key === "arrowright") {
      takeKey(e);
      if (!busy) api.current?.scrollNext();
      return true;
    }
    if (
      key === "w" ||
      key === "arrowup" ||
      key === "s" ||
      key === "arrowdown"
    ) {
      takeKey(e);
      setAction((a) => 1 - a);
      return true;
    }
    if (key === "enter" || key === " ") {
      takeKey(e);
      if (e.repeat) return true;
      if (!testimony.done) testimony.skip();
      else answer(ACTIONS[action] ?? "confere");
      return true;
    }
    return false;
  });

  const done = segments.slice(0, index);

  return (
    <Box
      sx={{
        display: "flex",
        height: "100%",
        flexDirection: "column",
        gap: 2.5,
        overflowY: "auto",
        pr: 5,
        pb: 0.5,
      }}
    >
      <RepairHeader
        terminal={verification.terminal}
        title={verification.title}
        instructions={verification.instructions}
      />

      <SourcesPanel sources={content.sources} />

      {seg && (
        <Box sx={{ display: "flex", flexDirection: "column", gap: 2.5, px: 1 }}>
          {/* Side by side: the testimony grows without pushing the carousel. */}
          <Box
            sx={{
              display: "grid",
              alignItems: "start",
              gap: 2.5,
              // minmax(0, …) keeps the wide carousel track from squeezing the
              // testimony column.
              gridTemplateColumns: {
                xs: "minmax(0, 1fr)",
                md: "repeat(2, minmax(0, 1fr))",
              },
            }}
          >
            <Box sx={{ display: "flex", flexDirection: "column", gap: 1 }}>
              <Box
                sx={{
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "space-between",
                  fontFamily: REPAIR_FONTS.mono,
                  fontSize: "0.65rem",
                  letterSpacing: "0.1em",
                  color: rc("mutedForeground"),
                }}
              >
                <span>
                  {labels.testimony} {index + 1}/{segments.length}
                </span>
                <Box
                  component="span"
                  sx={{ display: "flex", alignItems: "center", gap: 1 }}
                >
                  {labels.integrity}
                  <Box
                    component="span"
                    data-testid="integrity"
                    data-value={integrity}
                    sx={{ display: "flex", gap: 0.5 }}
                  >
                    {Array.from({ length: maxIntegrity }, (_, i) => i).map(
                      (i) => (
                        <Box
                          component="span"
                          key={`bar-${i}`}
                          sx={{
                            width: 8,
                            height: 12,
                            borderRadius: "2px",
                            transition: "background-color 150ms",
                            bgcolor:
                              i < integrity
                                ? integrity === 1
                                  ? rc("destructive")
                                  : rc("primary")
                                : rc("muted"),
                            ...(i < integrity &&
                              integrity === 1 && {
                                animation: REPAIR_ANIMATIONS.pulseSoft,
                              }),
                          }}
                        />
                      ),
                    )}
                  </Box>
                </Box>
              </Box>

              <Box
                key={wrongTick}
                data-testid="testimony"
                sx={{
                  position: "relative",
                  borderRadius: REPAIR_RADIUS.md,
                  border: "1px solid",
                  p: 2.5,
                  transition: "border-color 150ms, background-color 150ms",
                  ...(wrongNow
                    ? {
                        animation: REPAIR_ANIMATIONS.shake,
                        borderColor: rc("destructive"),
                        bgcolor: rc("destructive", 0.1),
                      }
                    : { borderColor: rc("border"), bgcolor: rc("card") }),
                }}
              >
                <Box
                  component="p"
                  sx={{
                    m: 0,
                    minHeight: "3.5rem",
                    fontFamily: REPAIR_FONTS.display,
                    fontSize: "1.125rem",
                    lineHeight: 1.6,
                    ...(seg.flaw &&
                      !busy && { animation: REPAIR_ANIMATIONS.glitch }),
                  }}
                >
                  “{testimony.shown}
                  {testimony.done ? (
                    "”"
                  ) : (
                    <Box
                      component="span"
                      sx={{ animation: REPAIR_ANIMATIONS.pulse }}
                    >
                      ▍
                    </Box>
                  )}
                </Box>

                {stamp && (
                  <Box
                    sx={{
                      pointerEvents: "none",
                      position: "absolute",
                      inset: 0,
                      display: "flex",
                      alignItems: "center",
                      justifyContent: "center",
                    }}
                  >
                    <Box
                      component="span"
                      sx={{
                        animation: REPAIR_ANIMATIONS.stamp,
                        borderRadius: REPAIR_RADIUS.md,
                        border: "4px solid",
                        px: 2,
                        py: 0.5,
                        fontFamily: REPAIR_FONTS.display,
                        fontSize: "1.875rem",
                        fontWeight: 700,
                        letterSpacing: "0.1em",
                        bgcolor: rc("background", 0.8),
                        ...(stamp === "contestar"
                          ? {
                              borderColor: rc("destructive"),
                              color: rc("destructive"),
                            }
                          : {
                              borderColor: rc("success"),
                              color: rc("success"),
                            }),
                      }}
                    >
                      {stamp === "contestar"
                        ? labels.contestStamp
                        : labels.confirmStamp}
                    </Box>
                  </Box>
                )}

                {collapsed && (
                  <Box
                    sx={{
                      position: "absolute",
                      inset: 0,
                      display: "flex",
                      flexDirection: "column",
                      alignItems: "center",
                      justifyContent: "center",
                      borderRadius: REPAIR_RADIUS.md,
                      bgcolor: rc("background", 0.9),
                      textAlign: "center",
                    }}
                  >
                    <Box
                      component="p"
                      sx={{
                        m: 0,
                        fontFamily: REPAIR_FONTS.display,
                        fontSize: "1.125rem",
                        fontWeight: 600,
                        color: rc("destructive"),
                      }}
                    >
                      {labels.collapsedTitle}
                    </Box>
                    <Box
                      component="p"
                      sx={{
                        mt: 0.5,
                        mb: 0,
                        fontFamily: REPAIR_FONTS.mono,
                        fontSize: "0.65rem",
                        color: rc("mutedForeground"),
                      }}
                    >
                      {labels.collapsedBody}
                    </Box>
                  </Box>
                )}
              </Box>
              {done.length > 0 && (
                <Box sx={{ pt: 1.5 }}>
                  <SegmentLog segments={done} />
                </Box>
              )}
            </Box>

            <Box>
              <Box
                component="p"
                sx={{ ...labelXs, mt: 0, mb: 1, ml: 5, letterSpacing: "0.1em" }}
              >
                {labels.evidence}
              </Box>
              <EvidenceCarousel
                evidence={evidence}
                noEvidenceKey={noEvidence.key}
                locked={busy}
                previousLabel={labels.previous}
                nextLabel={labels.next}
                onSelect={pickEvidence}
                onApi={setApi}
              />
              <Box
                sx={{
                  mt: 2,
                  display: "flex",
                  justifyContent: "center",
                  gap: 2,
                }}
              >
                {ACTIONS.map((a, i) => (
                  <Box
                    key={a}
                    onPointerDownCapture={() => setAction(i)}
                    sx={{
                      borderRadius: REPAIR_RADIUS.md,
                      transition: "all 150ms",
                      ...(action === i && cursorOutline(4)),
                    }}
                  >
                    <RepairButton
                      variant="ghost"
                      disabled={!canAct}
                      onClick={() => answer(a)}
                      sx={{
                        color:
                          a === "contestar" ? rc("destructive") : rc("success"),
                        "&:hover": {
                          borderColor:
                            a === "contestar"
                              ? rc("destructive")
                              : rc("success"),
                        },
                      }}
                    >
                      {a === "contestar" ? labels.contest : labels.confirm}
                    </RepairButton>
                  </Box>
                ))}
              </Box>
              <Box
                component="p"
                sx={{
                  mt: 1.5,
                  mb: 0,
                  textAlign: "center",
                  fontFamily: REPAIR_FONTS.mono,
                  fontSize: "0.65rem",
                  color: rc("mutedForeground"),
                }}
              >
                {verification.controls}
              </Box>
            </Box>
          </Box>

          {wrongHere >= 2 && !collapsed && (
            <Feedback tone="warn" title={labels.hintTitle}>
              <p>{seg.hint}</p>
            </Feedback>
          )}
        </Box>
      )}
    </Box>
  );
}
