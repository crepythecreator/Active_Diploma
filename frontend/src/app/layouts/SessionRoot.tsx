import { Outlet, ScrollRestoration, type Location } from "react-router-dom";
import { isOpenedAsModal, ROUTES } from "@/shared/config";
import { useMeQuery } from "@/entities/session";

/**
 * Прокрутка запоминается по пути: новая страница открывается сверху, «назад» возвращает туда, где был.
 * Смена ?параметров (шаг, вкладка, фильтры) прокрутку не трогает - путь тот же. Событие модалкой - ключ доски:
 * доска под модалкой остаётся на месте.
 */
function scrollKey(location: Location): string {
  return isOpenedAsModal(location.state) ? ROUTES.events : location.pathname;
}

/** Корень всех маршрутов: проверяем сессию при старте (результат - в sessionSlice), дальше - нужный макет */
export function SessionRoot() {
  useMeQuery();
  return (
    <>
      <Outlet />
      <ScrollRestoration getKey={scrollKey} />
    </>
  );
}
