"use client";

import ChevronLeftIcon from "@mui/icons-material/ChevronLeft";
import ChevronRightIcon from "@mui/icons-material/ChevronRight";
import { Box, ButtonBase } from "@mui/material";
import useEmblaCarousel from "embla-carousel-react";
import {
  type ReactNode,
  useCallback,
  useEffect,
  useRef,
  useState,
} from "react";

import {
  type RepairSources,
  VERDICTS,
  type Verdict,
  type VerificationContent,
} from "@/shared/repairs/content";

import {
  Feedback,
  RepairButton,
  RepairControls,
  RepairHeader,
  RepairStage,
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

/** Color of each answer, on its button and on its stamp. */
const VERDICT_COLOR = {
  confere: "success",
  contestar: "destructive",
  "sem-evidencia": "warning",
} as const satisfies Record<Verdict, string>;

type Segment = VerificationContent["segments"][number];
/** `source` is the id of the source the item comes from. */
type Evidence = { key: string; code: string; text: string; source: string };

/** What survives closing and reopening the terminal. */
interface VerificationProgress {
  index: number;
  integrity: number;
}

/** Every source item can be presented as evidence. */
function buildEvidence(sources: RepairSources): Evidence[] {
  return sources.flatMap((src) =>
    src.items.map((text, i) => ({
      key: `${src.id}-${i}`,
      code: src.code,
      source: src.id,
      text,
    })),
  );
}

/**
 * The cards left to present at a segment. The evidence of the segments
 * already done leaves, unless a segment still ahead uses it too.
 */
function cardsAt(
  evidence: Evidence[],
  segments: Segment[],
  index: number,
): Evidence[] {
  const ahead = new Set(segments.slice(index).flatMap((s) => s.evidence));
  const spent = new Set(
    segments
      .slice(0, index)
      .flatMap((s) => s.evidence)
      .filter((key) => !ahead.has(key)),
  );
  return evidence.filter((ev) => !spent.has(ev.key));
}

/**
 * Where the carousel stands once its cards change: on the same card, or on
 * the next one still there.
 */
function keepPlace(from: Evidence[], to: Evidence[], at: number): number {
  for (let step = 0; step < from.length; step++) {
    const key = from[(at + step) % from.length]?.key;
    const found = to.findIndex((ev) => ev.key === key);
    if (found >= 0) return found;
  }
  return 0;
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
  startIndex,
  locked,
  previousLabel,
  nextLabel,
  onSelect,
  onApi,
}: {
  evidence: Evidence[];
  startIndex: number;
  locked: boolean;
  previousLabel: string;
  nextLabel: string;
  onSelect: (index: number) => void;
  onApi: (api: EmblaApi | undefined) => void;
}) {
  // Read once: new options make Embla reinit, which resets a drag in
  // progress. New cards remount the carousel instead.
  const [initialIndex] = useState(startIndex);
  const [emblaRef, api] = useEmblaCarousel({
    loop: true,
    align: "center",
    startIndex: initialIndex,
  });
  const [selected, setSelected] = useState(initialIndex);

  // Three cards exactly fill the visible width, and Embla turns the loop
  // off when nothing is left over. A second copy keeps the row turning
  // like a wheel as used cards leave.
  const track = ["a", "b"].flatMap((copy) =>
    evidence.map((ev) => ({ ...ev, trackKey: `${ev.key}-${copy}` })),
  );

  useSlideOpacity(api);

  useEffect(() => {
    onApi(api);
  }, [api, onApi]);

  useEffect(() => {
    if (!api) return;
    const handle = () => {
      const index = api.selectedScrollSnap() % evidence.length;
      setSelected(index);
      onSelect(index);
    };
    api.on("select", handle);
    return () => {
      api.off("select", handle);
    };
  }, [api, onSelect, evidence.length]);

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
            {track.map((ev, i) => {
              const center = i % evidence.length === selected;
              const tone = center
                ? {
                    borderColor: rc("primary"),
                    bgcolor: rc("primary", 0.2),
                    color: rc("primary"),
                  }
                : {
                    borderColor: rc("border"),
                    bgcolor: rc("card"),
                    color: rc("mutedForeground"),
                  };
              return (
                <Box
                  key={ev.trackKey}
                  data-testid="evidence-card"
                  data-key={ev.key}
                  data-selected={center}
                  // Embla already drops the click that follows a drag.
                  onClick={() => api?.scrollTo(i)}
                  sx={{
                    minWidth: 0,
                    // Three cards at a time leave each one wide enough to
                    // read its item without clipping.
                    flex: "0 0 calc(100% / 3)",
                    p: 0.75,
                    transition: "opacity 150ms",
                  }}
                >
                  <Box
                    sx={{
                      display: "flex",
                      // The row stretches to the longest item.
                      height: "100%",
                      minHeight: 108,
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
                        fontSize: "0.75rem",
                        letterSpacing: "0.1em",
                      }}
                    >
                      {ev.code}
                    </Box>
                    <Box
                      component="span"
                      sx={{ fontSize: "0.8125rem", lineHeight: 1.4 }}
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

/** Selected answer, and the side the cursor moved to: 1 right, -1 left. */
interface Cursor {
  index: number;
  dir: 1 | -1;
}

/**
 * Shows one item at a time. On a change, the old one leaves toward the side
 * the cursor moved to and the new one comes in behind it.
 */
function SlidingRule({
  cursor,
  render,
}: {
  cursor: Cursor;
  render: (index: number) => ReactNode;
}) {
  const [shown, setShown] = useState({
    index: cursor.index,
    prev: null as number | null,
    dir: cursor.dir,
    tick: 0,
  });
  if (shown.index !== cursor.index) {
    setShown({
      index: cursor.index,
      prev: shown.index,
      dir: cursor.dir,
      tick: shown.tick + 1,
    });
  }

  const layer = {
    gridArea: "1 / 1",
    "--dir": shown.dir,
    "@media (prefers-reduced-motion: reduce)": { animation: "none" },
  } as const;

  return (
    <Box sx={{ display: "grid", overflow: "hidden" }}>
      {shown.prev !== null && (
        <Box
          key={`out-${shown.tick}`}
          aria-hidden
          sx={{
            ...layer,
            animation: REPAIR_ANIMATIONS.ruleOut,
            "@media (prefers-reduced-motion: reduce)": { display: "none" },
          }}
        >
          {render(shown.prev)}
        </Box>
      )}
      <Box
        key={`in-${shown.tick}`}
        sx={{
          ...layer,
          animation: shown.tick > 0 ? REPAIR_ANIMATIONS.ruleIn : "none",
        }}
      >
        {render(shown.index)}
      </Box>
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
      {segments.map((s) => {
        const flaw = s.verdict !== "confere";
        return (
          <Box component="li" key={s.id} sx={{ display: "flex", gap: 1 }}>
            <Box
              component="span"
              sx={{
                fontFamily: REPAIR_FONTS.mono,
                fontSize: "0.75rem",
                color: flaw ? rc("destructive") : rc("success"),
              }}
            >
              {flaw ? "✗" : "✓"}
            </Box>
            <span>
              {flaw ? (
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
        );
      })}
    </Box>
  );
}

export function VerificationRepair({
  instanceId,
  content,
  onAttempt,
  onFail,
  onSolved,
}: RepairPanelProps) {
  const verification = content.verification;
  const { segments, labels, rules, maxIntegrity } = verification;
  const [evidence] = useState(() => buildEvidence(content.sources));
  const verdictLabel: Record<Verdict, string> = {
    confere: labels.confirm,
    contestar: labels.contest,
    "sem-evidencia": labels.noEvidence,
  };
  const stampLabel: Record<Verdict, string> = {
    confere: labels.confirmStamp,
    contestar: labels.contestStamp,
    "sem-evidencia": labels.noEvidenceStamp,
  };

  const [progress, setProgress] = useRepairProgress<VerificationProgress>(
    instanceId,
    () => ({ index: 0, integrity: maxIntegrity }),
  );
  const { index, integrity } = progress;

  const [wrongHere, setWrongHere] = useState(0);
  // Error counter: changes the testimony box key to restart the shake.
  const [wrongTick, setWrongTick] = useState(0);
  const [wrongNow, setWrongNow] = useState(false);
  const [cursor, setCursor] = useState<Cursor>({ index: 0, dir: 1 });
  const action = cursor.index;
  const noSource = VERDICTS[action] === "sem-evidencia";
  const moveTo = useCallback((next: number) => {
    setCursor((c) =>
      c.index === next ? c : { index: next, dir: next > c.index ? 1 : -1 },
    );
  }, []);
  // The cards left at this segment, and the one the carousel stands on.
  // When cards leave or come back, the carousel keeps its place.
  const cards = cardsAt(evidence, segments, index);
  const cardsKey = cards.map((ev) => ev.key).join(" ");
  const [place, setPlace] = useState({ cardsKey, cards, index: 0 });
  const evidenceIndex =
    place.cardsKey === cardsKey
      ? place.index
      : keepPlace(place.cards, cards, place.index);
  if (place.cardsKey !== cardsKey) {
    setPlace({ cardsKey, cards, index: evidenceIndex });
  }
  const [stamp, setStamp] = useState<Verdict | null>(null);
  const [collapsed, setCollapsed] = useState(false);
  const api = useRef<EmblaApi | undefined>(undefined);
  const timer = useRef<number | undefined>(undefined);

  const seg = segments[index];
  const testimony = useTypewriter(seg?.text ?? "");
  const busy = stamp !== null || collapsed;
  const canAct = !busy && testimony.done;

  useEffect(() => () => window.clearTimeout(timer.current), []);

  const pickEvidence = useCallback((i: number) => {
    setPlace((p) => ({ ...p, index: i }));
    setWrongNow(false);
  }, []);

  const setApi = useCallback((a: EmblaApi | undefined) => {
    api.current = a;
  }, []);

  function answer(chosen: Verdict) {
    if (!seg || !canAct) return;
    moveTo(VERDICTS.indexOf(chosen));
    const key = cards[evidenceIndex]?.key ?? "";
    // Without evidence there is no source to present.
    const correct =
      chosen === seg.verdict &&
      (chosen === "sem-evidencia" || seg.evidence.includes(key));
    onAttempt({
      correct,
      wrongCount: correct ? 0 : 1,
      // The verdict of the segment and the evidence on screen with it.
      choices: [`${seg.id}:${chosen}`, ...(key ? [`${seg.id}:${key}`] : [])],
    });
    if (!correct) onFail?.();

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
      if (!busy && !noSource) api.current?.scrollPrev();
      return true;
    }
    if (key === "d" || key === "arrowright") {
      takeKey(e);
      if (!busy && !noSource) api.current?.scrollNext();
      return true;
    }
    if (
      key === "w" ||
      key === "arrowup" ||
      key === "s" ||
      key === "arrowdown"
    ) {
      takeKey(e);
      const step = key === "w" || key === "arrowup" ? -1 : 1;
      setCursor((c) => ({
        index: (c.index + step + VERDICTS.length) % VERDICTS.length,
        dir: step,
      }));
      return true;
    }
    if (key === "enter" || key === " ") {
      takeKey(e);
      if (e.repeat) return true;
      if (!testimony.done) testimony.skip();
      else answer(VERDICTS[action] ?? "confere");
      return true;
    }
    return false;
  });

  const done = segments.slice(0, index);

  return (
    <RepairStage
      header={
        <RepairHeader
          terminal={verification.terminal}
          title={verification.title}
          instructions={verification.instructions}
        />
      }
    >
      {/* Opens the source of the evidence in the carousel. */}
      <SourcesPanel
        sources={content.sources}
        follow={cards[evidenceIndex]?.source}
      />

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
                  fontSize: "0.75rem",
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
                    ...(seg.verdict !== "confere" &&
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
                        borderColor: rc(VERDICT_COLOR[stamp]),
                        color: rc(VERDICT_COLOR[stamp]),
                      }}
                    >
                      {stampLabel[stamp]}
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
                        fontSize: "0.75rem",
                        color: rc("mutedForeground"),
                      }}
                    >
                      {labels.collapsedBody}
                    </Box>
                  </Box>
                )}
              </Box>
              {/* Next to the testimony, so the player sees it without scrolling. */}
              {wrongHere >= 1 && !collapsed && (
                <Box sx={{ pt: 1.5 }}>
                  <Feedback tone="warn" title={labels.explanationTitle}>
                    <p>{seg.explanation}</p>
                  </Feedback>
                </Box>
              )}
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
              {/* SEM EVIDÊNCIA uses no source: the carousel greys out and locks. */}
              <Box
                data-testid="evidence-lock"
                data-locked={noSource}
                sx={{
                  transition: "filter 350ms ease, opacity 350ms ease",
                  ...(noSource && {
                    filter: "grayscale(1) brightness(0.6)",
                    opacity: 0.8,
                  }),
                }}
              >
                <EvidenceCarousel
                  key={cardsKey}
                  evidence={cards}
                  startIndex={evidenceIndex}
                  locked={busy || noSource}
                  previousLabel={labels.previous}
                  nextLabel={labels.next}
                  onSelect={pickEvidence}
                  onApi={setApi}
                />
              </Box>
              <Box
                sx={{
                  mt: 2,
                  display: "flex",
                  flexWrap: "wrap",
                  justifyContent: "center",
                  gap: 1.5,
                }}
              >
                {VERDICTS.map((v, i) => (
                  <Box
                    key={v}
                    onPointerDownCapture={() => moveTo(i)}
                    sx={{
                      borderRadius: REPAIR_RADIUS.md,
                      transition: "all 150ms",
                      ...(action === i && cursorOutline(4)),
                    }}
                  >
                    <RepairButton
                      variant="ghost"
                      disabled={!canAct}
                      onClick={() => answer(v)}
                      sx={{
                        color: rc(VERDICT_COLOR[v]),
                        "&:hover": { borderColor: rc(VERDICT_COLOR[v]) },
                      }}
                    >
                      {verdictLabel[v]}
                    </RepairButton>
                  </Box>
                ))}
              </Box>
              <Box
                data-testid="verdict-rule"
                aria-live="polite"
                sx={{ mt: 1.5, fontSize: "0.8rem", lineHeight: 1.4 }}
              >
                <SlidingRule
                  cursor={cursor}
                  render={(i) => {
                    const v = VERDICTS[i] ?? "confere";
                    return (
                      <Box sx={{ textAlign: "center" }}>
                        <Box
                          component="span"
                          sx={{
                            mr: 1,
                            fontFamily: REPAIR_FONTS.mono,
                            fontSize: "0.75rem",
                            letterSpacing: "0.1em",
                            color: rc(VERDICT_COLOR[v]),
                          }}
                        >
                          {verdictLabel[v]}
                        </Box>
                        <Box
                          component="span"
                          sx={{ color: rc("mutedForeground") }}
                        >
                          {rules[v]}
                        </Box>
                      </Box>
                    );
                  }}
                />
              </Box>
              <Box sx={{ mt: 1.5 }}>
                <RepairControls controls={verification.controls} />
              </Box>
            </Box>
          </Box>
        </Box>
      )}
    </RepairStage>
  );
}
