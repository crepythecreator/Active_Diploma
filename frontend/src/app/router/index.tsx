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
 * Доступ задаётся вложенностью: GuestRoute - только гости, ProtectedRoute - только вошедшие,
 * внутри него RoleRoute - по ролям. Новую страницу кладём в нужную группу, отдельных проверок в страницах не нужно.
 * Макет - тоже по группе: гостям AuthLayout (без шапки и подвала), вошедшим RootLayout.
 * Страницы грузятся лениво - отдельными чанками при первом переходе.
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

      // Документы доступны до регистрации и после входа.
      {
        Component: AuthLayout,
        children: [
          { path: `${ROUTES.documents}/:slug`, lazy: () => import("@/pages/document").then((m) => ({ Component: m.DocumentPage })) },
        ],
      },

      // Остальные разделы доступны после входа
      {
        Component: ProtectedRoute,
        children: [
          {
            Component: RootLayout,
            children: [
              // Главная - доска мероприятий; старый адрес пропуска ведёт в профиль
              { index: true, element: <Navigate to={ROUTES.events} replace /> },
              { path: ROUTES.pass, element: <Navigate to={ROUTES.profile} replace /> },
              { path: ROUTES.profile, lazy: () => import("@/pages/profile").then((m) => ({ Component: m.ProfilePage })) },
              { path: ROUTES.about, lazy: () => import("@/pages/about").then((m) => ({ Component: m.AboutPage })) },
              {
                path: ROUTES.settings,
                lazy: () => import("@/pages/settings").then((m) => ({ Component: m.SettingsPage })),
              },
              {
                path: ROUTES.notifications,
                lazy: () => import("@/pages/notifications").then((m) => ({ Component: m.NotificationsPage })),
              },
              // Доска и событие (модалкой поверх доски или отдельной страницей) - см. EventsRoutes
              {
                path: ROUTES.events,
                Component: EventsSection,
                children: [{ path: ":id", Component: EventDetailsRoute }],
              },

              // Студенты: свои записи и история участия
              {
                element: <RoleRoute roles={["STUDENT"]} />,
                children: [
                  {
                    path: ROUTES.achievements,
                    lazy: () => import("@/pages/achievements").then((m) => ({ Component: m.AchievementsPage })),
                  },
                  {
                    path: ROUTES.registrations,
                    lazy: () => import("@/pages/my-registrations").then((m) => ({ Component: m.MyRegistrationsPage })),
                  },
                ],
              },

              // Организаторы: свои мероприятия и редактор (новое и сохранённое - одна страница,
              // после первого сохранения адрес меняется, редактор остаётся); дальше - organizer-stats
              {
                element: <RoleRoute roles={["ORGANIZER"]} />,
                children: [
                  {
                    path: ROUTES.organizerEvents,
                    lazy: () => import("@/pages/organizer-events").then((m) => ({ Component: m.OrganizerEventsPage })),
                  },
                  {
                    path: ROUTES.eventNew,
                    lazy: () => import("@/pages/event-editor").then((m) => ({ Component: m.EventEditorPage })),
                  },
                  {
                    path: `${ROUTES.organizerEvents}/:id/edit`,
                    lazy: () => import("@/pages/event-editor").then((m) => ({ Component: m.EventEditorPage })),
                  },
                  {
                    path: ROUTES.organizerReviews,
                    lazy: () => import("@/pages/event-reviews").then((m) => ({ Component: m.EventReviewsPage })),
                  },
                ],
              },

              // Администратор: обзор мероприятий, группы → студенты → карточка студента, пользователи и права
              {
                element: <RoleRoute roles={["ADMIN"]} />,
                children: [
                  {
                    path: ROUTES.admin,
                    lazy: () => import("@/pages/admin-overview").then((m) => ({ Component: m.AdminOverviewPage })),
                  },
                  {
                    path: ROUTES.adminGroups,
                    lazy: () => import("@/pages/admin-stats-groups").then((m) => ({ Component: m.AdminGroupsPage })),
                  },
                  {
                    path: `${ROUTES.adminGroups}/:group`,
                    lazy: () => import("@/pages/admin-stats-groups").then((m) => ({ Component: m.AdminGroupPage })),
                  },
                  {
                    path: `${ROUTES.admin}/students/:id`,
                    lazy: () => import("@/pages/admin-stats-students").then((m) => ({ Component: m.AdminStudentPage })),
                  },
                  {
                    path: ROUTES.adminUsers,
                    lazy: () => import("@/pages/admin-users").then((m) => ({ Component: m.AdminUsersPage })),
                  },
                  {
                    path: ROUTES.adminCategories,
                    lazy: () => import("@/pages/admin-categories").then((m) => ({ Component: m.AdminCategoriesPage })),
                  },
                ],
              },

              { path: "*", lazy: () => import("@/pages/not-found").then((m) => ({ Component: m.NotFoundPage })) },
            ],
          },
        ],
      },
    ],
  },
]);
