import { lazy, Suspense, useEffect } from "react";
import { Outlet, useLocation, useMatch } from "react-router-dom";
import { isOpenedAsModal, ROUTES } from "@/shared/config";

const loadEventDetails = () => import("@/pages/event-details");

const EventsBoardPage = lazy(() => import("@/pages/events-board").then((m) => ({ default: m.EventsBoardPage })));
const EventDetailsPage = lazy(() => loadEventDetails().then((m) => ({ default: m.EventDetailsPage })));
const EventDetailsModal = lazy(() => loadEventDetails().then((m) => ({ default: m.EventDetailsModal })));

/**
 * /events и /events/:id. «Подробнее» на доске ведёт на /events/:id со state OPEN_AS_MODAL -
 * доска остаётся под модалкой (не перемонтируется, прокрутка и фильтры на месте).
 * По прямой ссылке state нет - событие открывается отдельной страницей, без доски.
 */
export function EventsSection() {
  const location = useLocation();
  const details = useMatch(`${ROUTES.events}/:id`);
  const asPage = details && !isOpenedAsModal(location.state);

  // Код модалки грузим заранее, пока пользователь смотрит доску, - по «Подробнее» она откроется без задержки
  useEffect(() => {
    void loadEventDetails();
  }, []);

  // Отдельные Suspense: пока грузится чанк модалки, доска под ней не пропадает
  return (
    <>
      <Suspense fallback={null}>{asPage ? <Outlet /> : <EventsBoardPage />}</Suspense>
      <Suspense fallback={null}>{!asPage && details && <Outlet />}</Suspense>
    </>
  );
}

/** /events/:id - модалка или страница в зависимости от того, как открыли */
export function EventDetailsRoute() {
  const { state } = useLocation();
  return isOpenedAsModal(state) ? <EventDetailsModal /> : <EventDetailsPage />;
}
