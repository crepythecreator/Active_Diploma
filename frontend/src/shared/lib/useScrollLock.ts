import { useEffect } from "react";

/** Сколько окон сейчас держат блокировку: модалка поверх шторки — снимаем, когда закроются все */
let locks = 0;
let saved: { scrollY: number; bodyStyle: string } | null = null;

/**
 * Запретить прокрутку страницы под окном. overflow: hidden на iOS Safari прокрутку пальцем не останавливает,
 * поэтому body фиксируем на текущей позиции (position: fixed; top: -scrollY), а при снятии возвращаем ту же
 * прокрутку — страница под модалкой не прыгает наверх. Отступ на ширину полосы прокрутки — чтобы на ПК
 * страница не сдвигалась вбок. Возвращает функцию снятия блокировки.
 */
function lockScroll(): () => void {
  if (locks++ === 0) {
    const { body, documentElement } = document;
    const scrollY = window.scrollY;
    const scrollbar = window.innerWidth - documentElement.clientWidth;
    saved = { scrollY, bodyStyle: body.style.cssText };
    Object.assign(body.style, {
      position: "fixed",
      top: `-${scrollY}px`,
      left: "0",
      right: "0",
      overflow: "hidden",
      paddingRight: scrollbar > 0 ? `${scrollbar}px` : body.style.paddingRight,
    });
  }

  let released = false;
  return () => {
    if (released) return;
    released = true;
    if (--locks > 0 || !saved) return;
    document.body.style.cssText = saved.bodyStyle;
    window.scrollTo({ top: saved.scrollY, behavior: "instant" });
    saved = null;
  };
}

/** Пока active — страница под окном не прокручивается (модалка, шторка на телефоне) */
export function useScrollLock(active: boolean) {
  useEffect(() => (active ? lockScroll() : undefined), [active]);
}
