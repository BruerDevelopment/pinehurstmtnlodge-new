"use client";

import { useRef, type KeyboardEvent, type PointerEvent } from "react";

const STEP = 24; // px per arrow key press

// A draggable divider between the map and the info panel. Desktop only: the parent hides it on small screens.
// Dragging left widens the panel. Double-click resets it to the default width.
export default function PanelResizeHandle({
  label,
  getValue,
  getRange,
  onChange,
  onReset,
}: {
  label: string;
  getValue: () => number;
  getRange: () => [number, number];
  onChange: (px: number) => void;
  onReset: () => void;
}) {
  // Where the drag started and the width at that moment. A ref, so it survives re-renders during the drag.
  const drag = useRef<{ start: number; startValue: number } | null>(null);

  const clamp = (px: number) => {
    const [min, max] = getRange();
    return Math.min(max, Math.max(min, px));
  };

  function onPointerDown(e: PointerEvent<HTMLDivElement>) {
    drag.current = { start: e.clientX, startValue: getValue() };
    e.currentTarget.setPointerCapture(e.pointerId);
  }

  function onPointerMove(e: PointerEvent<HTMLDivElement>) {
    const d = drag.current;
    if (!d) return;
    // Moving left increases the width.
    onChange(clamp(d.startValue - (e.clientX - d.start)));
  }

  function endDrag() {
    drag.current = null;
  }

  function onKeyDown(e: KeyboardEvent<HTMLDivElement>) {
    if (e.key !== "ArrowLeft" && e.key !== "ArrowRight") return;
    e.preventDefault();
    const delta = e.key === "ArrowLeft" ? STEP : -STEP;
    onChange(clamp(getValue() + delta));
  }

  return (
    <div
      role="separator"
      aria-orientation="vertical"
      aria-label={label}
      tabIndex={0}
      title="Drag to resize. Double-click to reset."
      onPointerDown={onPointerDown}
      onPointerMove={onPointerMove}
      onPointerUp={endDrag}
      onPointerCancel={endDrag}
      onDoubleClick={onReset}
      onKeyDown={onKeyDown}
      // touch-none stops a drag from selecting text or scrolling while the divider is moved.
      className="group flex w-2 touch-none select-none items-center justify-center self-stretch bg-line hover:bg-accent focus-visible:bg-accent focus-visible:outline-none cursor-col-resize"
    >
      <span
        aria-hidden="true"
        className="h-8 w-0.5 rounded-full bg-muted/60 group-hover:bg-white group-focus-visible:bg-white"
      />
    </div>
  );
}
