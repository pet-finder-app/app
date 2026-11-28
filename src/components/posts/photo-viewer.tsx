"use client";

import {
  ChevronLeft,
  ChevronRight,
  Minus,
  Plus,
  RotateCcw,
  X,
} from "lucide-react";
import Image from "next/image";
import { useEffect, useRef, useState, type PointerEvent } from "react";
import { flushSync } from "react-dom";
import {
  clampTransform,
  scaleTransformAroundPoint,
} from "./photo-viewer-gestures";
import styles from "./photo-viewer.module.css";

type PhotoViewerProps = {
  photos: { url: string; alt: string }[];
  initialIndex: number;
  /** Screen rectangle of the thumbnail that opened the viewer; the photo zooms out of it. */
  originRect?: DOMRect;
  onClose: () => void;
};

const OPEN_DURATION = 280;
const OPEN_EASING = "cubic-bezier(0.2, 0, 0, 1)";
/** Longest wait for the photo before the opening animation starts anyway. */
const OPEN_MAX_WAIT = 400;

/** Duration of the slide between neighboring photos. */
const SLIDE_DURATION = 260;
/** Space between neighboring photos on the track, in pixels. */
const SLIDE_GAP = 16;
/** Fraction of the drag applied past the first or last photo. */
const EDGE_RESISTANCE = 0.3;

type Size = { width: number; height: number };
type Opening = { start: (image: Size) => void; cancel: () => void };

function prefersReducedMotion(): boolean {
  return window.matchMedia("(prefers-reduced-motion: reduce)").matches;
}

/** Rectangle the photo occupies inside the surface with object-fit: contain. */
function containedRect(surface: DOMRect, image: Size): DOMRect {
  if (!image.width || !image.height) return surface;
  const fit = Math.min(
    surface.width / image.width,
    surface.height / image.height,
  );
  const width = image.width * fit;
  const height = image.height * fit;
  return new DOMRect(
    surface.left + (surface.width - width) / 2,
    surface.top + (surface.height - height) / 2,
    width,
    height,
  );
}

/**
 * Holds the viewer at its first frame until the photo has loaded, then fades
 * the black scrim and controls in while the photo zooms from its thumbnail to
 * fit the screen (or in from slightly smaller without a thumbnail).
 */
function prepareOpening(
  dialog: HTMLDialogElement,
  surface: HTMLElement,
  originRect: DOMRect | undefined,
): Opening | null {
  if (prefersReducedMotion()) return null;
  const timing: KeyframeAnimationOptions = {
    duration: OPEN_DURATION,
    easing: OPEN_EASING,
  };
  const fades = Array.from(dialog.children)
    .filter((child) => child !== surface)
    .map((child) => child.animate([{ opacity: 0 }, { opacity: 1 }], timing));
  const animations = [...fades];
  for (const fade of fades) fade.pause();
  surface.style.visibility = "hidden";
  let isStarted = false;
  return {
    start(image) {
      if (isStarted) return;
      isStarted = true;
      surface.style.visibility = "";
      const target = containedRect(surface.getBoundingClientRect(), image);
      let from = "scale(0.85)";
      if (originRect && target.width && target.height) {
        // The thumbnail crops the photo (object-fit: cover), so cover it.
        const scale = Math.max(
          originRect.width / target.width,
          originRect.height / target.height,
        );
        const x =
          originRect.left +
          originRect.width / 2 -
          (target.left + target.width / 2);
        const y =
          originRect.top +
          originRect.height / 2 -
          (target.top + target.height / 2);
        from = `translate(${x}px, ${y}px) scale(${scale})`;
      }
      animations.push(
        surface.animate([{ transform: from }, { transform: "none" }], timing),
      );
      for (const fade of fades) fade.play();
    },
    cancel() {
      isStarted = true;
      surface.style.visibility = "";
      for (const animation of animations) animation.cancel();
    },
  };
}

type Point = { x: number; y: number };
type Transform = Point & { scale: number };
type Gesture = {
  origin: Point;
  transform: Transform;
  distance: number;
  isPinching: boolean;
};
const INITIAL_TRANSFORM: Transform = { scale: 1, x: 0, y: 0 };

/** Mount to open a modal photo gallery with bounded zoom and touch gestures. */
export function PhotoViewer({
  photos,
  initialIndex,
  originRect,
  onClose,
}: PhotoViewerProps) {
  const [index, setIndex] = useState(() =>
    Math.max(0, Math.min(photos.length - 1, initialIndex)),
  );
  const [transform, setTransform] = useState(INITIAL_TRANSFORM);
  const transformRef = useRef(INITIAL_TRANSFORM);
  const dialogRef = useRef<HTMLDialogElement>(null);
  // Only the opening animation reads it; later changes must not reopen the dialog.
  const originRectRef = useRef(originRect);
  const surfaceRef = useRef<HTMLDivElement>(null);
  const openingRef = useRef<Opening | null>(null);
  const slideRef = useRef<HTMLDivElement>(null);
  const dragXRef = useRef(0);
  const isSlidingRef = useRef(false);
  const loadedSizesRef = useRef(new Map<string, Size>());
  const imageSizeRef = useRef({ width: 0, height: 0 });
  const pointersRef = useRef(new Map<number, Point>());
  const gestureRef = useRef<Gesture | null>(null);
  const photo = photos[index];

  function applyTransform(next: Transform) {
    const surface = surfaceRef.current;
    if (!surface) return;
    const bounded = clampTransform(next, imageSizeRef.current, {
      width: surface.clientWidth,
      height: surface.clientHeight,
    });
    transformRef.current = bounded;
    setTransform(bounded);
  }

  useEffect(() => {
    const dialog = dialogRef.current;
    const surface = surfaceRef.current;
    if (!dialog || !surface) return;
    const previousFocus = document.activeElement;
    const previousOverflow = document.body.style.overflow;
    const previousRootOverflow = document.documentElement.style.overflow;
    document.body.style.overflow = "hidden";
    document.documentElement.style.overflow = "hidden";
    dialog.showModal();
    const opening = prepareOpening(dialog, surface, originRectRef.current);
    openingRef.current = opening;
    // The photo may already be decoded (cached thumbnail) before this runs.
    if (imageSizeRef.current.width) opening?.start(imageSizeRef.current);
    const openingTimer = window.setTimeout(
      () => opening?.start(imageSizeRef.current),
      OPEN_MAX_WAIT,
    );
    const observer = new ResizeObserver(() => {
      applyTransform(transformRef.current);
    });
    observer.observe(surface);
    return () => {
      window.clearTimeout(openingTimer);
      opening?.cancel();
      openingRef.current = null;
      observer.disconnect();
      dialog.close();
      document.body.style.overflow = previousOverflow;
      document.documentElement.style.overflow = previousRootOverflow;
      if (previousFocus instanceof HTMLElement && previousFocus.isConnected)
        previousFocus.focus({ preventScroll: true });
    };
  }, []);

  function navigate(offset: number) {
    const next = Math.max(0, Math.min(photos.length - 1, index + offset));
    if (next === index) return;
    pointersRef.current.clear();
    gestureRef.current = null;
    const nextUrl = photos[next]?.url;
    imageSizeRef.current = (nextUrl && loadedSizesRef.current.get(nextUrl)) || {
      width: 0,
      height: 0,
    };
    applyTransform(INITIAL_TRANSFORM);
    setIndex(next);
  }

  function handleImageLoad(url: string, size: Size) {
    loadedSizesRef.current.set(url, size);
    if (url !== photos[index]?.url) return;
    imageSizeRef.current = size;
    applyTransform(transformRef.current);
    openingRef.current?.start(size);
  }

  function setDragX(x: number) {
    dragXRef.current = x;
    const slide = slideRef.current;
    if (slide) slide.style.transform = x ? `translateX(${x}px)` : "";
  }

  /** Eases the dragged photo back into place after a swipe that fell short. */
  function settleDrag() {
    const slide = slideRef.current;
    const from = dragXRef.current;
    setDragX(0);
    if (!slide || !from || prefersReducedMotion()) return;
    slide.animate(
      [{ transform: `translateX(${from}px)` }, { transform: "none" }],
      { duration: SLIDE_DURATION, easing: OPEN_EASING },
    );
  }

  /** Slides the current photo out and its neighbor in, starting from a drag. */
  function slideTo(offset: number) {
    const slide = slideRef.current;
    const surface = surfaceRef.current;
    const next = index + offset;
    if (isSlidingRef.current) return;
    if (next < 0 || next >= photos.length) {
      settleDrag();
      return;
    }
    if (!slide || !surface || prefersReducedMotion()) {
      setDragX(0);
      navigate(offset);
      return;
    }
    isSlidingRef.current = true;
    const distance = surface.clientWidth + SLIDE_GAP;
    const from = dragXRef.current;
    setDragX(0);
    const animation = slide.animate(
      [
        { transform: `translateX(${from}px)` },
        { transform: `translateX(${-offset * distance}px)` },
      ],
      { duration: SLIDE_DURATION, easing: OPEN_EASING, fill: "forwards" },
    );
    void animation.finished
      .then(() => {
        // The neighbor becomes the centered photo in the same frame.
        flushSync(() => navigate(offset));
        animation.cancel();
      })
      // Closing the viewer mid-slide cancels the animation.
      .catch(() => undefined)
      .finally(() => {
        isSlidingRef.current = false;
      });
  }

  function zoom(scale: number) {
    const current = transformRef.current;
    const boundedScale = Math.max(1, Math.min(5, scale));
    applyTransform({
      scale: boundedScale,
      x: (current.x * boundedScale) / current.scale,
      y: (current.y * boundedScale) / current.scale,
    });
  }

  function startGesture() {
    const points = Array.from(pointersRef.current.values());
    const first = points[0];
    if (!first) {
      gestureRef.current = null;
      return;
    }
    const second = points[1];
    gestureRef.current = {
      origin: second
        ? { x: (first.x + second.x) / 2, y: (first.y + second.y) / 2 }
        : first,
      distance: second ? Math.hypot(second.x - first.x, second.y - first.y) : 0,
      transform: { ...transformRef.current },
      isPinching: Boolean(second),
    };
  }

  function handlePointerDown(event: PointerEvent<HTMLDivElement>) {
    if (event.button !== 0) return;
    event.currentTarget.setPointerCapture(event.pointerId);
    pointersRef.current.set(event.pointerId, {
      x: event.clientX,
      y: event.clientY,
    });
    startGesture();
  }

  function handlePointerMove(event: PointerEvent<HTMLDivElement>) {
    if (!pointersRef.current.has(event.pointerId)) return;
    pointersRef.current.set(event.pointerId, {
      x: event.clientX,
      y: event.clientY,
    });
    const gesture = gestureRef.current;
    if (!gesture) return;
    const points = Array.from(pointersRef.current.values());
    const first = points[0];
    if (!first) return;
    const second = points[1];
    const origin = second
      ? { x: (first.x + second.x) / 2, y: (first.y + second.y) / 2 }
      : first;
    let scale = gesture.transform.scale;
    if (second && gesture.distance > 0)
      scale = Math.max(
        1,
        Math.min(
          5,
          (scale * Math.hypot(second.x - first.x, second.y - first.y)) /
            gesture.distance,
        ),
      );
    if (
      !second &&
      !gesture.isPinching &&
      gesture.transform.scale === 1 &&
      !isSlidingRef.current
    ) {
      const dx = first.x - gesture.origin.x;
      const dy = first.y - gesture.origin.y;
      const hasNeighbor = dx < 0 ? index < photos.length - 1 : index > 0;
      setDragX(
        Math.abs(dx) > Math.abs(dy)
          ? hasNeighbor
            ? dx
            : dx * EDGE_RESISTANCE
          : 0,
      );
      return;
    }
    const rect = event.currentTarget.getBoundingClientRect();
    applyTransform(
      scaleTransformAroundPoint(
        gesture.transform,
        gesture.origin,
        origin,
        { x: rect.left + rect.width / 2, y: rect.top + rect.height / 2 },
        scale,
      ),
    );
  }

  function handlePointerEnd(
    event: PointerEvent<HTMLDivElement>,
    isCanceled = false,
  ) {
    const gesture = gestureRef.current;
    if (!pointersRef.current.has(event.pointerId)) return;
    pointersRef.current.delete(event.pointerId);
    if (
      !isCanceled &&
      gesture &&
      !gesture.isPinching &&
      pointersRef.current.size === 0 &&
      gesture.transform.scale === 1 &&
      transformRef.current.scale === 1
    ) {
      const dx = event.clientX - gesture.origin.x;
      const dy = event.clientY - gesture.origin.y;
      if (Math.abs(dx) > 60 && Math.abs(dx) > Math.abs(dy) * 1.5)
        slideTo(dx < 0 ? 1 : -1);
      else settleDrag();
    } else if (dragXRef.current && pointersRef.current.size === 0) {
      settleDrag();
    }
    // Remaining fingers can pan after pinching, but cannot trigger a swipe.
    const wasPinching = gesture?.isPinching ?? false;
    startGesture();
    if (wasPinching && gestureRef.current) gestureRef.current.isPinching = true;
  }

  return (
    <dialog
      ref={dialogRef}
      className={styles.dialog}
      aria-label="Visualizador de fotos"
      onClose={(event) => {
        if (!event.currentTarget.open) onClose();
      }}
      onKeyDown={(event) => {
        if (event.key === "ArrowLeft" || event.key === "ArrowRight") {
          event.preventDefault();
          slideTo(event.key === "ArrowLeft" ? -1 : 1);
        }
      }}
    >
      <div className={styles.scrim} aria-hidden="true" />
      <header className={styles.header}>
        <p role="status" aria-live="polite">
          Foto {index + 1} de {photos.length}
        </p>
        <button
          type="button"
          className={styles.control}
          aria-label="Fechar fotos"
          onClick={() => dialogRef.current?.close()}
        >
          <X aria-hidden="true" />
        </button>
      </header>
      <div
        ref={surfaceRef}
        className={styles.surface}
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={(event) => handlePointerEnd(event)}
        onPointerCancel={(event) => handlePointerEnd(event, true)}
        onLostPointerCapture={(event) => handlePointerEnd(event, true)}
      >
        {photo ? (
          <div ref={slideRef} className={styles.slide}>
            {[-1, 0, 1].map((offset) => {
              const slidePhoto = photos[index + offset];
              if (!slidePhoto) return null;
              const isCurrent = offset === 0;
              return (
                // Keyed by URL so a neighbor keeps its decoded image when it
                // becomes the centered photo.
                <div
                  key={slidePhoto.url}
                  className={styles.image}
                  aria-hidden={isCurrent ? undefined : true}
                  style={{
                    transform: isCurrent
                      ? `translate(${transform.x}px, ${transform.y}px) scale(${transform.scale})`
                      : `translateX(calc(${offset * 100}% + ${offset * SLIDE_GAP}px))`,
                  }}
                >
                  <Image
                    src={slidePhoto.url}
                    alt={isCurrent ? slidePhoto.alt : ""}
                    fill
                    unoptimized
                    draggable={false}
                    sizes="100vw"
                    className="object-contain"
                    onLoad={(event) =>
                      handleImageLoad(slidePhoto.url, {
                        width: event.currentTarget.naturalWidth,
                        height: event.currentTarget.naturalHeight,
                      })
                    }
                  />
                </div>
              );
            })}
          </div>
        ) : null}
      </div>
      <footer className={styles.footer}>
        <button
          type="button"
          className={styles.control}
          disabled={index <= 0}
          aria-label="Foto anterior"
          onClick={() => slideTo(-1)}
        >
          <ChevronLeft aria-hidden="true" />
        </button>
        <div className={styles.zoom}>
          <button
            type="button"
            className={styles.control}
            disabled={transform.scale <= 1}
            aria-label="Diminuir zoom"
            onClick={() => zoom(transform.scale - 0.5)}
          >
            <Minus aria-hidden="true" />
          </button>
          <span className={styles.scale}>
            {Math.round(transform.scale * 100)}%
          </span>
          <button
            type="button"
            className={styles.control}
            disabled={transform.scale >= 5}
            aria-label="Aumentar zoom"
            onClick={() => zoom(transform.scale + 0.5)}
          >
            <Plus aria-hidden="true" />
          </button>
          <button
            type="button"
            className={styles.control}
            disabled={transform.scale === 1}
            aria-label="Restaurar zoom"
            onClick={() => applyTransform(INITIAL_TRANSFORM)}
          >
            <RotateCcw aria-hidden="true" />
          </button>
        </div>
        <button
          type="button"
          className={styles.control}
          disabled={index >= photos.length - 1}
          aria-label="Próxima foto"
          onClick={() => slideTo(1)}
        >
          <ChevronRight aria-hidden="true" />
        </button>
      </footer>
    </dialog>
  );
}
