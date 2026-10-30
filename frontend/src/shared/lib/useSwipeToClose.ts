import { useEffect, useRef, type RefObject } from "react";

export interface UseSwipeToCloseOptions {
  /** Включено (например, только пока открыто и только шторкой на телефоне) */
  enabled: boolean;
  onClose: () => void;
  /**
   * Самому доехать шторкой вниз перед onClose (у Popover своей анимации закрытия нет).
   * false - onClose запускает свою анимацию (Modal), она продолжится с того места, где отпустили
   */
  animateOut?: boolean;
}

/** Протянули дальше - закрываем; меньше - шторка возвращается */
const DISTANCE = 100;
/** Или смахнули быстро, px/мс (≈450 px/с - как у листов iOS) */
const VELOCITY = 0.45;
/** Сдвиг пальца, после которого это свайп, а не нажатие */
const SLOP = 6;
/** Скорость - по последним движениям: смахивание обычно начинается медленно и резко ускоряется */
const VELOCITY_WINDOW_MS = 100;

/** Касание внутри содержимого, прокрученного не до верха: свайп вниз сначала прокручивает его, а не закрывает */
function insideScrolledContent(target: EventTarget | null, root: HTMLElement): boolean {
  for (let el = target instanceof HTMLElement ? target : null; el; el = el.parentElement) {
    if (el.scrollTop > 0 && el.scrollHeight > el.clientHeight) return true;
    if (el === root) break;
  }
  return false;
}

/**
 * Закрытие шторки свайпом вниз (телефон): шторка едет за пальцем, протянули больше 100px или смахнули -
 * закрывается, иначе возвращается. Вверх - обычная прокрутка содержимого. touchmove - не passive, чтобы
 * во время свайпа не прокручивалась и не «тянулась» страница.
 */
export function useSwipeToClose<T extends HTMLElement>(ref: RefObject<T | null>, options: UseSwipeToCloseOptions) {
  const latest = useRef(options);
  latest.current = options;
  const { enabled } = options;

  useEffect(() => {
    const el = ref.current;
    if (!enabled || !el) return;

    let tracking = false;
    let dragging = false;
    let startY = 0;
    let delta = 0;
    let samples: { y: number; t: number }[] = [];

    const reset = () => {
      el.style.transition = "transform 0.2s ease-out";
      el.style.transform = "";
    };

    const onStart = (e: TouchEvent) => {
      // [data-no-swipe] - своё перетаскивание внутри (например, кадрирование фото): шторку не тянем
      const ownGesture = e.target instanceof Element && e.target.closest("[data-no-swipe]") !== null;
      tracking = e.touches.length === 1 && !ownGesture && !insideScrolledContent(e.target, el);
      dragging = false;
      delta = 0;
      if (!tracking) return;
      startY = e.touches[0].clientY;
      samples = [{ y: startY, t: e.timeStamp }];
    };

    const onMove = (e: TouchEvent) => {
      if (!tracking) return;
      const dy = e.touches[0].clientY - startY;
      if (!dragging) {
        if (dy < -SLOP) tracking = false; // вверх - прокрутка содержимого
        if (dy < SLOP) return;
        dragging = true;
        el.style.transition = "none";
      }
      e.preventDefault();
      delta = Math.max(0, dy);
      samples.push({ y: e.touches[0].clientY, t: e.timeStamp });
      samples = samples.filter((s) => e.timeStamp - s.t <= VELOCITY_WINDOW_MS);
      el.style.transform = `translateY(${delta}px)`;
    };

    const onEnd = (e: TouchEvent) => {
      if (!tracking) return;
      tracking = false;
      if (!dragging) return;
      const first = samples[0];
      const last = samples.at(-1);
      const velocity = first && last && last.t > first.t ? (last.y - first.y) / (last.t - first.t) : 0;
      if (delta < DISTANCE && velocity < VELOCITY) return reset();
      if (latest.current.animateOut) {
        el.style.transition = "transform 0.2s ease-in";
        el.style.transform = "translateY(100%)";
        setTimeout(() => latest.current.onClose(), 200);
      } else {
        el.style.transition = "";
        latest.current.onClose();
      }
    };

    const onCancel = () => {
      if (dragging) reset();
      tracking = false;
    };

    el.addEventListener("touchstart", onStart, { passive: true });
    el.addEventListener("touchmove", onMove, { passive: false });
    el.addEventListener("touchend", onEnd);
    el.addEventListener("touchcancel", onCancel);
    return () => {
      el.removeEventListener("touchstart", onStart);
      el.removeEventListener("touchmove", onMove);
      el.removeEventListener("touchend", onEnd);
      el.removeEventListener("touchcancel", onCancel);
      // Следующее открытие - с исходного положения
      el.style.transform = "";
      el.style.transition = "";
    };
  }, [enabled, ref]);
}
