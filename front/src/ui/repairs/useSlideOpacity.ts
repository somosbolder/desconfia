"use client";

import type { UseEmblaCarouselType } from "embla-carousel-react";
import { useCallback, useEffect, useRef } from "react";

export type EmblaApi = NonNullable<UseEmblaCarouselType[1]>;

// Fades slides away from the center by distance, continuously while
// dragging: neighbors around 0.5, the ends at the minimum.
const TWEEN_FACTOR_BASE = 0.5;
const TWEEN_MIN_OPACITY = 0.25;

export function useSlideOpacity(api: EmblaApi | undefined) {
  const tweenFactor = useRef(0);

  const setTweenFactor = useCallback((a: EmblaApi) => {
    tweenFactor.current = TWEEN_FACTOR_BASE * a.scrollSnapList().length;
  }, []);

  const setOpacity = useCallback((a: EmblaApi) => {
    const engine = a.internalEngine();
    const progress = a.scrollProgress();
    const inView = a.slidesInView();

    a.scrollSnapList().forEach((snap, snapIndex) => {
      let diff = snap - progress;
      for (const slideIndex of engine.slideRegistry[snapIndex] ?? []) {
        if (!inView.includes(slideIndex)) continue;
        if (engine.options.loop) {
          for (const loopItem of engine.slideLooper.loopPoints) {
            const target = loopItem.target();
            if (slideIndex === loopItem.index && target !== 0) {
              const sign = Math.sign(target);
              if (sign === -1) diff = snap - (1 + progress);
              if (sign === 1) diff = snap + (1 - progress);
            }
          }
        }
        const opacity = Math.min(
          Math.max(1 - Math.abs(diff * tweenFactor.current), TWEEN_MIN_OPACITY),
          1,
        );
        const node = a.slideNodes()[slideIndex];
        if (node) node.style.opacity = opacity.toString();
      }
    });
  }, []);

  useEffect(() => {
    if (!api) return;
    setTweenFactor(api);
    setOpacity(api);
    api
      .on("reInit", setTweenFactor)
      .on("reInit", setOpacity)
      .on("scroll", setOpacity)
      .on("slideFocus", setOpacity)
      .on("slidesInView", setOpacity);
    return () => {
      api
        .off("reInit", setTweenFactor)
        .off("reInit", setOpacity)
        .off("scroll", setOpacity)
        .off("slideFocus", setOpacity)
        .off("slidesInView", setOpacity);
    };
  }, [api, setTweenFactor, setOpacity]);
}
