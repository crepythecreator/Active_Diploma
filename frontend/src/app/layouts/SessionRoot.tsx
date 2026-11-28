import { Outlet, ScrollRestoration } from "react-router-dom";
import { useMeQuery } from "@/entities/session";
import { pageKey } from "./pageKey";

/**
 * Корень всех маршрутов: проверяем сессию при старте (результат - в sessionSlice), дальше - нужный макет.
 * Прокрутка - по странице (pageKey): новая открывается сверху, «назад» возвращает туда, где был;
 * смена ?параметров и модалка события прокрутку не трогают.
 */
export function SessionRoot() {
  useMeQuery(undefined, { refetchOnFocus: true });
  return (
    <>
      <Outlet />
      <ScrollRestoration getKey={pageKey} />
    </>
  );
}
