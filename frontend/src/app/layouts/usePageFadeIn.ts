import { useLayoutEffect, useRef, type RefObject } from "react";
import { useLocation, useNavigationType } from "react-router-dom";
import { pageKey } from "./pageKey";

const FADE_MS = 220;

/**
 * Плавная смена страниц: при переходе на другую страницу (pageKey) содержимое проявляется из прозрачного.
 * Только opacity и Web Animations API на уже отрисованном элементе: без перемонтирования (состояние страниц
 * не теряется), без transform (fixed-элементы внутри не сдвигаются) и без View Transitions - в iOS Safari
 * они ломали прокрутку наверх и мигали закреплённой шапкой. Подмена адреса (replace: редактор после первого
 * сохранения, редиректы) и «уменьшение движения» в системе - без анимации.
 */
export function usePageFadeIn<T extends HTMLElement>(): RefObject<T | null> {
  const ref = useRef<T>(null);
  const location = useLocation();
  const navigationType = useNavigationType();
  const key = pageKey(location);
  const prevKey = useRef(key);

  useLayoutEffect(() => {
    if (prevKey.current === key) return;
    prevKey.current = key;
    const el = ref.current;
    if (!el || navigationType === "REPLACE" || typeof el.animate !== "function") return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    el.animate([{ opacity: 0 }, { opacity: 1 }], { duration: FADE_MS, easing: "ease-out" });
  }, [key, navigationType]);

  return ref;
}
