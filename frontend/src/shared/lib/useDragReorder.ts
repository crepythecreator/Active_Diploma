import { useEffect, useRef, useState, type KeyboardEvent, type PointerEvent as ReactPointerEvent } from "react";

export interface UseDragReorderOptions {
  count: number;
  /** Переставить элемент from на место to */
  onMove: (from: number, to: number) => void;
}

/**
 * Перестановка элементов списка за «ручку»: мышью и пальцем (pointer events - работает и на телефоне,
 * в отличие от HTML5 drag and drop) и с клавиатуры (стрелки вверх/вниз на ручке).
 * itemRef(i) вешается на элемент списка - по середине соседей определяется, куда тянут.
 * Движение слушаем на window: React переставляет узлы списка, и захват указателя на ручке при этом теряется.
 */
export function useDragReorder<T extends HTMLElement = HTMLElement>({ count, onMove }: UseDragReorderOptions) {
  const items = useRef<(T | null)[]>([]);
  const current = useRef<number | null>(null);
  const [dragging, setDragging] = useState<number | null>(null);
  // Свежие count и onMove для обработчиков на window
  const latest = useRef({ count, onMove });
  latest.current = { count, onMove };
  const stopListening = useRef<() => void>(() => {});

  const moveTo = (to: number) => {
    const from = current.current;
    if (from === null || to === from || to < 0 || to >= latest.current.count) return;
    latest.current.onMove(from, to);
    current.current = to;
    setDragging(to);
  };

  const onWindowMove = (e: PointerEvent) => {
    const from = current.current;
    if (from === null) return;
    // Перешли за середину соседа - меняемся с ним местами
    const above = items.current[from - 1]?.getBoundingClientRect();
    const below = items.current[from + 1]?.getBoundingClientRect();
    if (above && e.clientY < above.top + above.height / 2) moveTo(from - 1);
    else if (below && e.clientY > below.top + below.height / 2) moveTo(from + 1);
  };

  const stop = () => {
    stopListening.current();
    current.current = null;
    setDragging(null);
  };

  // Ушли со страницы посреди перетаскивания - снимаем слушатели
  useEffect(() => () => stopListening.current(), []);

  const handleProps = (index: number) => ({
    onPointerDown: (e: ReactPointerEvent<HTMLElement>) => {
      if (e.button !== 0) return;
      e.preventDefault();
      current.current = index;
      setDragging(index);
      window.addEventListener("pointermove", onWindowMove);
      window.addEventListener("pointerup", stop);
      window.addEventListener("pointercancel", stop);
      stopListening.current = () => {
        window.removeEventListener("pointermove", onWindowMove);
        window.removeEventListener("pointerup", stop);
        window.removeEventListener("pointercancel", stop);
      };
    },
    onKeyDown: (e: KeyboardEvent<HTMLElement>) => {
      if (e.key !== "ArrowUp" && e.key !== "ArrowDown") return;
      e.preventDefault();
      current.current = index;
      moveTo(index + (e.key === "ArrowUp" ? -1 : 1));
      current.current = null;
      setDragging(null);
    },
  });

  const itemRef = (index: number) => (el: T | null) => {
    items.current[index] = el;
  };

  return { dragging, handleProps, itemRef };
}
