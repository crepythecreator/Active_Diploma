import type { RouterNavigateOptions, To } from "react-router-dom";
import { isOpenedAsModal } from "@/shared/config";
import type { router as appRouter } from "./index";

type AppRouter = typeof appRouter;

/** Куда ведёт переход - только путь (без ?query и #hash); относительный считается от текущего адреса */
function targetPathname(to: To | null): string {
  if (to === null) return window.location.pathname;
  if (typeof to === "string") return new URL(to, window.location.href).pathname;
  return to.pathname ? new URL(to.pathname, window.location.href).pathname : window.location.pathname;
}

/**
 * Плавная смена страниц (View Transitions): переход на другую страницу - старая гаснет, новая проявляется
 * (анимация - ::view-transition-* в app/styles/globals.css). React Router умеет это по флагу viewTransition
 * у каждой ссылки, а здесь флаг ставится сразу всем навигациям, кроме тех, где анимация мешает:
 * - тот же путь (меняются только ?параметры: шаг редактора, вкладка, период, фильтры) - страница та же;
 * - replace (подмена адреса: редактор после первого сохранения, редиректы) - пользователь никуда не уходил;
 * - открытие модалкой (событие поверх доски) - у модалки своя анимация;
 * - назад/вперёд числом (закрытие модалки). Кнопки браузера «назад» React Router анимирует сам,
 *   если туда пришли с анимацией.
 * Явный viewTransition у ссылки или navigate() важнее. Браузеры без View Transitions просто меняют страницу.
 */
export function enablePageTransitions(router: AppRouter): void {
  const navigate = router.navigate.bind(router);

  router.navigate = ((to: number | To | null, opts?: RouterNavigateOptions) => {
    if (typeof to === "number") return navigate(to);
    const animate =
      !opts?.replace && !isOpenedAsModal(opts?.state) && targetPathname(to) !== window.location.pathname;
    return navigate(to, { ...opts, viewTransition: opts?.viewTransition ?? animate });
  }) as AppRouter["navigate"];
}
