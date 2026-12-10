import { useEffect, useRef, useState } from "react";
import { Move3d, RotateCcw } from "lucide-react";

/** Lightweight drag-to-pan 360° panorama viewer (no external deps). */
export function PanoViewer({
  src,
  alt,
  className = "",
}: {
  src: string;
  alt: string;
  className?: string;
}) {
  const ref = useRef<HTMLDivElement>(null);
  const [offset, setOffset] = useState(0);
  const [dragging, setDragging] = useState(false);
  const [auto, setAuto] = useState(true);
  const drag = useRef<{ x: number; start: number } | null>(null);

  useEffect(() => {
    if (!auto || dragging) return;
    const id = window.setInterval(() => setOffset((o) => (o + 0.05) % 100), 40);
    return () => window.clearInterval(id);
  }, [auto, dragging]);

  function pointerDown(e: React.PointerEvent) {
    (e.target as Element).setPointerCapture?.(e.pointerId);
    drag.current = { x: e.clientX, start: offset };
    setDragging(true);
    setAuto(false);
  }

  function pointerMove(e: React.PointerEvent) {
    if (!drag.current || !ref.current) return;
    const w = ref.current.clientWidth || 1;
    const delta = ((drag.current.x - e.clientX) / w) * 40;
    setOffset(((drag.current.start + delta) % 100 + 100) % 100);
  }

  function pointerUp() {
    drag.current = null;
    setDragging(false);
  }

  return (
    <div
      ref={ref}
      role="img"
      aria-label={alt}
      onPointerDown={pointerDown}
      onPointerMove={pointerMove}
      onPointerUp={pointerUp}
      onPointerCancel={pointerUp}
      className={`relative touch-none overflow-hidden rounded-2xl border border-border select-none ${dragging ? "cursor-grabbing" : "cursor-grab"} ${className}`}
      style={{
        backgroundImage: `url(${src})`,
        backgroundSize: "auto 100%",
        backgroundRepeat: "repeat-x",
        backgroundPosition: `${-offset * 8}% center`,
      }}
    >
      <div className="pointer-events-none absolute inset-x-0 bottom-0 flex items-center justify-between gap-3 bg-gradient-to-t from-black/55 to-transparent p-4">
        <span className="inline-flex items-center gap-2 rounded-full bg-background/85 px-3 py-1.5 text-xs font-medium text-foreground">
          <Move3d className="size-4" aria-hidden />
          Drag to look around
        </span>
        <button
          type="button"
          onClick={() => setAuto((a) => !a)}
          className="pointer-events-auto inline-flex min-h-9 items-center gap-2 rounded-full bg-background/85 px-3 text-xs font-medium text-foreground"
        >
          <RotateCcw className="size-4" aria-hidden />
          {auto ? "Pause tour" : "Auto rotate"}
        </button>
      </div>
    </div>
  );
}
