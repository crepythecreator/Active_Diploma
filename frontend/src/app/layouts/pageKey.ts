import type { Location } from "react-router-dom";
import { isOpenedAsModal, ROUTES } from "@/shared/config";

/**
 * «Какая это страница»: путь без ?параметров. Смена параметров (шаг редактора, вкладка, период, фильтры) -
 * та же страница. Событие, открытое модалкой поверх доски, - тоже доска.
 * По ключу запоминается прокрутка (SessionRoot) и проигрывается появление новой страницы (RootLayout).
 */
export function pageKey(location: Location): string {
  return isOpenedAsModal(location.state) ? ROUTES.events : location.pathname;
}
