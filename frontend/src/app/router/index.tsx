import { createBrowserRouter, Navigate } from "react-router-dom";
import { ROUTES } from "@/shared/config";
import { RootLayout } from "../layouts/RootLayout";
import { EventDetailsRoute, EventsSection } from "./EventsRoutes";

/** Страницы грузятся лениво — отдельными чанками при первом переходе */
export const router = createBrowserRouter([
  {
    element: <RootLayout />,
    children: [
      { index: true, element: <Navigate to={ROUTES.pass} replace /> },
      { path: ROUTES.pass, lazy: () => import("@/pages/pass").then((m) => ({ Component: m.PassPage })) },
      // Доска и событие (модалкой поверх доски или отдельной страницей) — см. EventsRoutes
      {
        path: ROUTES.events,
        Component: EventsSection,
        children: [{ path: ":id", Component: EventDetailsRoute }],
      },
      { path: ROUTES.login, lazy: () => import("@/pages/login").then((m) => ({ Component: m.LoginPage })) },
      { path: ROUTES.register, lazy: () => import("@/pages/register").then((m) => ({ Component: m.RegisterPage })) },
      { path: "*", lazy: () => import("@/pages/not-found").then((m) => ({ Component: m.NotFoundPage })) },
    ],
  },
]);
