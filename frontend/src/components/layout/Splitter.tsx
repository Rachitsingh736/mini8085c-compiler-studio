import { useCallback, useRef } from "react";

export function Splitter({
  onDrag,
  vertical,
}: {
  onDrag: (delta: number) => void;
  vertical?: boolean;
}) {
  const last = useRef(0);
  const move = useCallback(
    (e: PointerEvent) => {
      const pos = vertical ? e.clientY : e.clientX;
      onDrag(pos - last.current);
      last.current = pos;
    },
    [onDrag, vertical],
  );
  return (
    <div
      role="separator"
      aria-orientation={vertical ? "horizontal" : "vertical"}
      className={vertical ? "splitter splitter-row h-1.5 w-full" : "splitter w-1.5 shrink-0"}
      onPointerDown={(e) => {
        last.current = vertical ? e.clientY : e.clientX;
        (e.target as HTMLElement).setPointerCapture(e.pointerId);
      }}
      onPointerMove={(e) => {
        if (e.buttons === 1) move(e.nativeEvent);
      }}
    />
  );
}
