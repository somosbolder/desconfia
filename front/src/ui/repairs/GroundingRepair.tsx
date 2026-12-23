"use client";

import ChevronLeftIcon from "@mui/icons-material/ChevronLeft";
import ChevronRightIcon from "@mui/icons-material/ChevronRight";
import { Box, ButtonBase } from "@mui/material";
import useEmblaCarousel from "embla-carousel-react";
import { useCallback, useEffect, useRef, useState } from "react";

import type { GroundingContent } from "@/shared/repairs/content";

import {
  RepairButton,
  RepairControls,
  RepairHeader,
  RepairStage,
  SourcesPanel,
} from "./primitives";
import { takeKey, useRepairKeys } from "./RepairKeys";
import {
  cursorOutline,
  REPAIR_ANIMATIONS,
  REPAIR_FONTS,
  REPAIR_RADIUS,
  rc,
} from "./repairTokens";
import type { RepairPanelProps } from "./types";
import { useRepairProgress } from "./useRepairProgress";
import { type EmblaApi, useSlideOpacity } from "./useSlideOpacity";

type Answers = Record<string, string | undefined>;
/** The answer per claim, and the claims a check found right. Those lock. */
interface Progress {
  answers: Answers;
  locked: string[];
}
type Slide = { key: string; label: string; target: string | undefined };
type Claim = GroundingContent["claims"][number];

/** Target that means "no source backs this claim". It gets the warning tone. */
const NO_EVIDENCE_ID = "nenhuma";

/** Why a wrong connection is wrong, by what the player picked. */
function wrongReason(
  content: GroundingContent,
  claim: Claim,
  picked: string | undefined,
): string {
  if (picked === NO_EVIDENCE_ID) return content.feedback.missingSource;
  if (claim.answer === NO_EVIDENCE_ID) return content.feedback.noSource;
  return content.feedback.wrongSource;
}

// Carousel order: the empty slide sits in the middle, so every row starts
// without an answer.
function buildSlides(content: GroundingContent): Slide[] {
  const targets = content.targets.map((t) => ({
    key: t.id,
    label: t.label,
    target: t.id,
  }));
  const middle = Math.floor(targets.length / 2);
  return [
    ...targets.slice(0, middle),
    { key: "vazio", label: content.emptyLabel, target: undefined },
    ...targets.slice(middle),
  ];
}

function slideTone(slide: Slide, center: boolean, locked: boolean) {
  if (locked && center) {
    return {
      borderColor: rc("success"),
      bgcolor: rc("success", 0.15),
      color: rc("success"),
    };
  }
  if (slide.target === undefined) {
    return center
      ? {
          borderStyle: "dashed",
          borderColor: rc("empty"),
          bgcolor: rc("empty", 0.15),
          color: rc("empty"),
        }
      : {
          borderStyle: "dashed",
          borderColor: rc("border"),
          color: rc("mutedForeground"),
        };
  }
  if (!center) {
    return {
      borderColor: rc("border"),
      bgcolor: rc("card"),
      color: rc("mutedForeground"),
    };
  }
  return slide.target === NO_EVIDENCE_ID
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

/**
 * A row of sources that turns like a wheel. A locked row keeps its slide:
 * its arrows are disabled, and the track takes no drag or click.
 */
function EvidenceCarousel({
  slides,
  startIndex,
  wrong,
  locked,
  focused,
  onChange,
  onApi,
  onInteract,
}: {
  slides: Slide[];
  startIndex: number;
  wrong: boolean;
  locked: boolean;
  focused: boolean;
  onChange: (target: string | undefined) => void;
  onApi: (api: EmblaApi | undefined) => void;
  onInteract: () => void;
}) {
  // The start index comes from the saved answer, which changes on every
  // pick. Read once: new options make Embla reinit, which skips the slide
  // animation and resets a drag in progress.
  const [initialIndex] = useState(startIndex);
  const [emblaRef, api] = useEmblaCarousel({
    loop: true,
    align: "center",
    startIndex: initialIndex,
  });
  const [selected, setSelected] = useState(initialIndex);

  // The slides exactly fill the visible width, and Embla turns the loop off
  // when nothing is left over. A second copy keeps the row turning like a wheel.
  const track = ["a", "b"].flatMap((copy) =>
    slides.map((slide) => ({ ...slide, trackKey: `${slide.key}-${copy}` })),
  );

  useSlideOpacity(api);

  useEffect(() => {
    onApi(api);
  }, [api, onApi]);

  useEffect(() => {
    if (!api) return;
    const onSelect = () => {
      const index = api.selectedScrollSnap() % slides.length;
      setSelected(index);
      onChange(slides[index]?.target);
    };
    api.on("select", onSelect);
    return () => {
      api.off("select", onSelect);
    };
  }, [api, onChange, slides]);

  return (
    <Box
      aria-disabled={locked || undefined}
      onPointerDownCapture={locked ? undefined : onInteract}
      sx={{
        display: "flex",
        alignItems: "center",
        gap: 1,
        borderRadius: REPAIR_RADIUS.md,
        transition: "all 150ms",
        ...(focused && cursorOutline(4)),
      }}
    >
      <ButtonBase
        aria-label="Anterior"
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
          border: "1px solid",
          borderColor: wrong
            ? rc("destructive")
            : locked
              ? rc("success")
              : rc("border"),
          bgcolor: rc("surface"),
          ...(wrong && { animation: REPAIR_ANIMATIONS.shake }),
        }}
      >
        <Box
          ref={emblaRef}
          sx={{
            cursor: locked ? "default" : "grab",
            ...(locked && { pointerEvents: "none" }),
          }}
        >
          <Box sx={{ display: "flex", touchAction: "pan-y" }}>
            {track.map((slide, i) => {
              const center = i % slides.length === selected;
              return (
                <Box
                  key={slide.trackKey}
                  // Embla already drops the click that follows a drag.
                  onClick={() => api?.scrollTo(i)}
                  sx={{
                    minWidth: 0,
                    flex: `0 0 ${100 / slides.length}%`,
                    p: 0.5,
                    transition: "opacity 150ms",
                  }}
                >
                  <Box
                    sx={{
                      display: "flex",
                      height: 36,
                      alignItems: "center",
                      justifyContent: "center",
                      borderRadius: REPAIR_RADIUS.md,
                      border: "1px solid",
                      px: 0.5,
                      textAlign: "center",
                      fontFamily: REPAIR_FONTS.mono,
                      fontSize: "0.75rem",
                      lineHeight: 1.25,
                      letterSpacing: "0.1em",
                      userSelect: "none",
                      ...slideTone(slide, center, locked),
                    }}
                  >
                    {slide.label}
                  </Box>
                </Box>
              );
            })}
          </Box>
        </Box>
      </Box>

      <ButtonBase
        aria-label="Próximo"
        disabled={locked}
        onClick={() => api?.scrollNext()}
        sx={arrowSx}
      >
        <ChevronRightIcon />
      </ButtonBase>
    </Box>
  );
}

export function GroundingRepair({
  instanceId,
  content,
  onAttempt,
  onFail,
  onSolved,
}: RepairPanelProps) {
  const grounding = content.grounding;
  const { claims } = grounding;
  const [slides] = useState(() => buildSlides(grounding));
  const emptyIndex = slides.findIndex((s) => s.target === undefined);

  const [progress, setProgress] = useRepairProgress<Progress>(
    instanceId,
    () => ({ answers: {}, locked: [] }),
  );
  const { answers, locked } = progress;
  // Misses of the last check. A changed answer drops its miss.
  const [wrong, setWrong] = useState<string[]>([]);

  // Keyboard cursor: 0..n-1 are the claims, n is the confirm button. It
  // stops on the claims still open, then on the button.
  const CONFIRM = claims.length;
  const stops = [
    ...claims.flatMap((c, i) => (locked.includes(c.id) ? [] : [i])),
    CONFIRM,
  ];
  const [cursor, setCursor] = useState(() => stops[0] ?? CONFIRM);
  const apis = useRef<(EmblaApi | undefined)[]>([]);
  const nodes = useRef<(HTMLElement | null)[]>([]);
  const apiSetters = useRef<((api: EmblaApi | undefined) => void)[]>([]);
  const choosers = useRef(new Map<string, (t: string | undefined) => void>());

  const complete = claims.every((c) => answers[c.id]);

  // Stable callbacks per row, so the carousel effects do not rerun each render.
  function apiSetter(i: number) {
    let fn = apiSetters.current[i];
    if (!fn) {
      fn = (api) => {
        apis.current[i] = api;
      };
      apiSetters.current[i] = fn;
    }
    return fn;
  }

  const chooser = useCallback(
    (claimId: string) => {
      let fn = choosers.current.get(claimId);
      if (!fn) {
        fn = (target) => {
          // A locked claim keeps its answer, whatever its carousel reports.
          setProgress((p) =>
            p.locked.includes(claimId)
              ? p
              : { ...p, answers: { ...p.answers, [claimId]: target } },
          );
          setWrong((w) => w.filter((id) => id !== claimId));
        };
        choosers.current.set(claimId, fn);
      }
      return fn;
    },
    [setProgress],
  );

  function check() {
    const misses = claims
      .filter((c) => answers[c.id] !== c.answer)
      .map((c) => c.id);
    onAttempt({
      correct: misses.length === 0,
      wrongCount: misses.length,
      choices: claims.map((c) => `${c.id}:${answers[c.id]}`),
    });
    if (misses.length === 0) {
      onSolved();
      return;
    }
    onFail?.();
    setWrong(misses);
    // The right connections lock, so the next try only goes over the misses.
    setProgress((p) => ({
      ...p,
      locked: claims.filter((c) => !misses.includes(c.id)).map((c) => c.id),
    }));
    setCursor(claims.findIndex((c) => misses.includes(c.id)));
  }

  useRepairKeys((e) => {
    const key = e.key.toLowerCase();
    if (key === "w" || key === "arrowup") {
      takeKey(e);
      setCursor((c) => stops.filter((s) => s < c).at(-1) ?? c);
      return true;
    }
    if (key === "s" || key === "arrowdown") {
      takeKey(e);
      setCursor((c) => stops.find((s) => s > c) ?? c);
      return true;
    }
    if (key === "a" || key === "arrowleft") {
      takeKey(e);
      apis.current[cursor]?.scrollPrev();
      return true;
    }
    if (key === "d" || key === "arrowright") {
      takeKey(e);
      apis.current[cursor]?.scrollNext();
      return true;
    }
    if (key === "enter" || key === " ") {
      takeKey(e);
      if (!e.repeat && cursor === CONFIRM && complete) check();
      return true;
    }
    return false;
  });

  useEffect(() => {
    nodes.current[cursor]?.scrollIntoView?.({
      block: "nearest",
      behavior: "smooth",
    });
  }, [cursor]);

  return (
    <RepairStage
      header={
        <RepairHeader
          terminal={grounding.terminal}
          title={grounding.title}
          instructions={grounding.instructions}
        />
      }
    >
      {/* Opens the source picked on the claim under the cursor. */}
      <SourcesPanel
        sources={content.sources}
        follow={answers[claims[cursor]?.id ?? ""]}
      />

      <Box
        sx={{
          mx: "auto",
          width: "100%",
          // maxWidth: 1024,
          display: "flex",
          flexDirection: "column",
          gap: 1.5,
          px: 1,
        }}
      >
        {claims.map((c, i) => {
          const isWrong = wrong.includes(c.id);
          const isLocked = locked.includes(c.id);
          const answerIndex = slides.findIndex(
            (s) => s.target !== undefined && s.target === answers[c.id],
          );
          return (
            <Box
              key={c.id}
              data-testid={`claim-${c.id}`}
              data-locked={isLocked}
              ref={(el: HTMLElement | null) => {
                nodes.current[i] = el;
              }}
              // Claim and carousel share a row, so the list fits the modal
              // without scrolling. Narrow screens stack them again.
              sx={{
                display: "grid",
                gridTemplateColumns: {
                  xs: "1fr",
                  sm: "1fr minmax(360px, 2fr)",
                },
                alignItems: "center",
                gap: { xs: 1, sm: 2 },
              }}
            >
              <Box
                component="p"
                sx={{
                  m: 0,
                  textAlign: { xs: "center", sm: "left" },
                  fontSize: "0.9375rem",
                  transition: "color 150ms",
                  color: isWrong ? rc("destructive") : rc("foreground"),
                }}
              >
                {c.text}
              </Box>
              <EvidenceCarousel
                slides={slides}
                startIndex={answerIndex >= 0 ? answerIndex : emptyIndex}
                wrong={isWrong}
                locked={isLocked}
                focused={cursor === i}
                onChange={chooser(c.id)}
                onApi={apiSetter(i)}
                onInteract={() => setCursor(i)}
              />
              {(isLocked || isWrong) && (
                <Box
                  component="p"
                  data-testid={`claim-feedback-${c.id}`}
                  aria-live="polite"
                  sx={{
                    gridColumn: "1 / -1",
                    m: 0,
                    fontSize: "0.8125rem",
                    color: isLocked ? rc("success") : rc("destructive"),
                  }}
                >
                  {isLocked
                    ? `✓ ${c.why}`
                    : `✕ ${wrongReason(grounding, c, answers[c.id])}`}
                </Box>
              )}
            </Box>
          );
        })}
      </Box>

      <Box
        sx={{
          mx: "auto",
          width: "100%",
          maxWidth: 768,
          display: "flex",
          flexDirection: "column",
          alignItems: "center",
          gap: 1.5,
          px: 1,
          textAlign: "center",
        }}
      >
        <Box
          ref={(el: HTMLElement | null) => {
            nodes.current[CONFIRM] = el;
          }}
          onPointerDownCapture={() => setCursor(CONFIRM)}
          sx={{
            width: "fit-content",
            borderRadius: REPAIR_RADIUS.md,
            transition: "all 150ms",
            ...(cursor === CONFIRM && cursorOutline(4)),
          }}
        >
          <RepairButton disabled={!complete} onClick={check}>
            {grounding.confirmLabel}
          </RepairButton>
        </Box>
        <RepairControls controls={grounding.controls} />
      </Box>
    </RepairStage>
  );
}
