import { createBrowserRouter, Navigate } from "react-router-dom";
import { ROUTES } from "@/shared/config";
import { AuthLayout } from "../layouts/AuthLayout";
import { RootLayout } from "../layouts/RootLayout";
import { SessionRoot } from "../layouts/SessionRoot";
import { EventDetailsRoute, EventsSection } from "./EventsRoutes";
import { GuestRoute } from "./GuestRoute";
import { ProtectedRoute } from "./ProtectedRoute";
import { RoleRoute } from "./RoleRoute";

/**
 * Доступ задаётся вложенностью: GuestRoute — только гости, ProtectedRoute — только вошедшие,
 * внутри него RoleRoute — по ролям. Новую страницу кладём в нужную группу, отдельных проверок в страницах не нужно.
 * Макет — тоже по группе: гостям AuthLayout (без шапки и подвала), вошедшим RootLayout.
 * Страницы грузятся лениво — отдельными чанками при первом переходе.
 */
export const router = createBrowserRouter([
  {
    Component: SessionRoot,
    children: [
      // Только гости: вошедшего уводим дальше
      {
        Component: GuestRoute,
        children: [
          {
            Component: AuthLayout,
            children: [
              { path: ROUTES.login, lazy: () => import("@/pages/login").then((m) => ({ Component: m.LoginPage })) },
              { path: ROUTES.register, lazy: () => import("@/pages/register").then((m) => ({ Component: m.RegisterPage })) },
            ],
          },
        ],
      },

      // Всё остальное — только после входа
      {
        Component: ProtectedRoute,
        children: [
          {
            Component: RootLayout,
            children: [
              { index: true, element: <Navigate to={ROUTES.pass} replace /> },
              { path: ROUTES.pass, lazy: () => import("@/pages/pass").then((m) => ({ Component: m.PassPage })) },
              // Доска и событие (модалкой поверх доски или отдельной страницей) — см. EventsRoutes
              {
                path: ROUTES.events,
                Component: EventsSection,
                children: [{ path: ":id", Component: EventDetailsRoute }],
              },

              // Организаторы: свои мероприятия, редактор, статистика (organizer-events, event-editor, organizer-stats)
              { element: <RoleRoute roles={["ORGANIZER"]} />, children: [] },

              // Администратор: пользователи и роли, статистика (admin-users, admin-stats-*)
              { element: <RoleRoute roles={["ADMIN"]} />, children: [] },

              { path: "*", lazy: () => import("@/pages/not-found").then((m) => ({ Component: m.NotFoundPage })) },
            ],
          },
        ],
      },
    ],
  },
]);
