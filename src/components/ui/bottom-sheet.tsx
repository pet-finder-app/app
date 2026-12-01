"use client";

import { X } from "lucide-react";
import {
  useEffect,
  useEffectEvent,
  useId,
  useImperativeHandle,
  useRef,
  type PointerEvent,
  type ReactNode,
  type Ref,
} from "react";
import styles from "./bottom-sheet.module.css";
import { cn } from "./cn";

export type BottomSheetHandle = { close: () => void };

type BottomSheetProps = {
  ref?: Ref<BottomSheetHandle>;
  title: string;
  children: ReactNode;
  footer?: ReactNode;
  /** Centers the title, for short confirmation or status sheets. */
  align?: "start" | "center";
  isBusy?: boolean;
  /**
   * Adds a history entry while open, so the browser's Back button closes the
   * sheet instead of leaving the page. Use it for sheets without links.
   */
  closeOnBack?: boolean;
  onClose: () => void;
};

/** History state key marking the entry a `closeOnBack` sheet added. */
const SHEET_HISTORY_KEY = "petfinderSheet";
const mountedHistorySheets = new Set<string>();
/** Open sheets, newest last; Escape closes only the topmost one. */
const openSheets: string[] = [];

function historySheetId(): unknown {
  const state: unknown = window.history.state;
  return typeof state === "object" &&
    state !== null &&
    SHEET_HISTORY_KEY in state
    ? state[SHEET_HISTORY_KEY]
    : undefined;
}

type SheetDrag = {
  pointerId: number;
  startY: number;
  startTime: number;
  height: number;
  offset: number;
};

/** Mount to open a modal sheet; unmount after onClose to restore the trigger's focus. */
export function BottomSheet({
  ref,
  title,
  children,
  footer,
  align = "start",
  isBusy = false,
  closeOnBack = false,
  onClose,
}: BottomSheetProps) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const dragRef = useRef<SheetDrag | null>(null);
  const isClosingRef = useRef(false);
  const closeTimerRef = useRef<number | null>(null);
  const suppressHandleClickRef = useRef(false);
  const id = useId();

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    dialog.dataset.state = "entering";
    dialog.showModal();
    // showModal focuses the drag handle, whose focus ring looked like a
    // stray outline; start on the dialog and let Tab reach the controls.
    dialog.focus();
    return () => {
      if (closeTimerRef.current !== null)
        window.clearTimeout(closeTimerRef.current);
      dialog.close();
      document.body.style.overflow = previousOverflow;
    };
  }, []);

  function finishClose() {
    if (!isClosingRef.current) return;
    if (closeTimerRef.current !== null)
      window.clearTimeout(closeTimerRef.current);
    closeTimerRef.current = null;
    dialogRef.current?.close();
    isClosingRef.current = false;
  }

  function handleClose(force = false) {
    const dialog = dialogRef.current;
    if (!dialog?.open || isClosingRef.current || (isBusy && !force)) return;
    isClosingRef.current = true;
    dragRef.current = null;
    dialog.dataset.dragging = "false";
    dialog.dataset.state = "closing";
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      finishClose();
    } else {
      // Keep the modal and scroll lock until its exit animation finishes.
      closeTimerRef.current = window.setTimeout(finishClose, 260);
    }
  }

  useImperativeHandle(ref, () => ({ close: () => handleClose(true) }));

  // Listen on the document: when the focused control disappears or becomes
  // disabled (e.g. after an action inside the sheet), focus falls back to
  // the body and the dialog's own key events and `cancel` never arrive.
  const handleEscape = useEffectEvent((event: KeyboardEvent) => {
    if (event.key !== "Escape" || event.defaultPrevented) return;
    if (openSheets.at(-1) !== id) return;
    event.preventDefault();
    handleClose();
  });
  useEffect(() => {
    openSheets.push(id);
    document.addEventListener("keydown", handleEscape);
    return () => {
      document.removeEventListener("keydown", handleEscape);
      const index = openSheets.lastIndexOf(id);
      if (index !== -1) openSheets.splice(index, 1);
    };
  }, [id]);

  const handleBack = useEffectEvent(() => handleClose(true));
  useEffect(() => {
    if (!closeOnBack) return;
    mountedHistorySheets.add(id);
    if (historySheetId() !== id) {
      // Keep Next.js's own history fields so its router restores the page.
      const state: unknown = window.history.state;
      window.history.pushState(
        {
          ...(typeof state === "object" && state !== null ? state : {}),
          [SHEET_HISTORY_KEY]: id,
        },
        "",
      );
    }
    function handlePopState() {
      if (historySheetId() !== id) handleBack();
    }
    window.addEventListener("popstate", handlePopState);
    return () => {
      window.removeEventListener("popstate", handlePopState);
      mountedHistorySheets.delete(id);
      // Deferred so a development remount keeps its entry. Closing with the
      // X or Escape removes the entry the sheet added.
      window.setTimeout(() => {
        if (!mountedHistorySheets.has(id) && historySheetId() === id)
          window.history.back();
      }, 0);
    };
  }, [closeOnBack, id]);

  function handleDragStart(event: PointerEvent<HTMLButtonElement>) {
    const dialog = dialogRef.current;
    if (
      !dialog ||
      isBusy ||
      isClosingRef.current ||
      !event.isPrimary ||
      event.button !== 0
    )
      return;
    suppressHandleClickRef.current = false;
    dialog.dataset.state = "open";
    dragRef.current = {
      pointerId: event.pointerId,
      startY: event.clientY,
      startTime: event.timeStamp,
      height: dialog.getBoundingClientRect().height,
      offset: 0,
    };
    dialog.dataset.dragging = "true";
    event.currentTarget.setPointerCapture(event.pointerId);
  }

  function handleDragMove(event: PointerEvent<HTMLButtonElement>) {
    const drag = dragRef.current;
    const dialog = dialogRef.current;
    if (!drag || !dialog || drag.pointerId !== event.pointerId) return;
    const distance = event.clientY - drag.startY;
    if (Math.abs(distance) > 3) suppressHandleClickRef.current = true;
    // Upward pulls stretch the sheet gently while its bottom stays anchored.
    drag.offset =
      distance < 0
        ? -Math.min(32, -distance * 0.2)
        : Math.min(distance, drag.height);
    dialog.style.setProperty("--sheet-offset", `${drag.offset}px`);
  }

  function handleDragCancel() {
    if (!dragRef.current) return;
    dragRef.current = null;
    const dialog = dialogRef.current;
    if (!dialog) return;
    dialog.dataset.dragging = "false";
    dialog.style.setProperty("--sheet-offset", "0px");
  }

  function handleDragEnd(event: PointerEvent<HTMLButtonElement>) {
    const drag = dragRef.current;
    if (!drag || drag.pointerId !== event.pointerId) return;
    handleDragMove(event);
    const distance = event.clientY - drag.startY;
    const velocity = distance / Math.max(1, event.timeStamp - drag.startTime);
    if (
      distance > Math.min(96, drag.height * 0.28) ||
      (distance > 24 && velocity > 0.65)
    ) {
      handleClose();
    } else {
      handleDragCancel();
    }
  }

  return (
    <dialog
      ref={dialogRef}
      tabIndex={-1}
      className={styles.sheet}
      aria-labelledby={`${id}-title`}
      onClose={(event) => {
        if (!event.currentTarget.open) onClose();
      }}
      onAnimationEnd={(event) => {
        if (event.target !== event.currentTarget) return;
        if (isClosingRef.current) finishClose();
        else if (event.currentTarget.dataset.state === "entering")
          event.currentTarget.dataset.state = "open";
      }}
      onClick={(event) => {
        if (event.target !== event.currentTarget) return;
        const bounds = event.currentTarget.getBoundingClientRect();
        if (
          event.clientX < bounds.left ||
          event.clientX > bounds.right ||
          event.clientY < bounds.top ||
          event.clientY > bounds.bottom
        )
          handleClose();
      }}
      onCancel={(event) => {
        event.preventDefault();
        handleClose();
      }}
    >
      <button
        type="button"
        className={styles.dragHandle}
        aria-label="Arrastar ou fechar formulário"
        disabled={isBusy}
        onPointerDown={handleDragStart}
        onPointerMove={handleDragMove}
        onPointerUp={handleDragEnd}
        onPointerCancel={handleDragCancel}
        onLostPointerCapture={handleDragCancel}
        onClick={(event) => {
          if (event.detail > 0 && suppressHandleClickRef.current) {
            suppressHandleClickRef.current = false;
            return;
          }
          handleClose();
        }}
      >
        <span aria-hidden="true" />
      </button>
      <div className="mb-3 flex items-center justify-between gap-3">
        {align === "center" ? (
          <span className="size-11 shrink-0" aria-hidden="true" />
        ) : null}
        <h2
          id={`${id}-title`}
          className={cn(
            "text-lg font-bold",
            align === "center" && "flex-1 text-center",
          )}
        >
          {title}
        </h2>
        <button
          type="button"
          aria-label="Fechar formulário"
          disabled={isBusy}
          onClick={() => handleClose()}
          className="flex size-11 shrink-0 items-center justify-center rounded-full hover:bg-secondary focus-visible:outline-2 focus-visible:outline-accent-tertiary"
        >
          <X className="size-5" aria-hidden="true" />
        </button>
      </div>
      <div className={styles.content}>{children}</div>
      {footer ? <div className={styles.footer}>{footer}</div> : null}
    </dialog>
  );
}
