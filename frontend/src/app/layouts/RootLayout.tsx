import { Outlet, useNavigate } from "react-router-dom";
import {
  NOTIFICATIONS_POLLING_MS,
  useGetNotificationsQuery,
  useMarkAllNotificationsReadMutation,
  useMarkNotificationReadMutation,
} from "@/entities/notification";
import { selectSessionStatus, selectSessionUser, useLogoutMutation, type Role } from "@/entities/session";
import { useGetReviewAccessQuery } from "@/entities/event";
import { ReportProblemButton } from "@/features/report-problem";
import { Footer } from "@/widgets/footer";
import { Header, type HeaderTab } from "@/widgets/header";
import { eventPath, ROUTES } from "@/shared/config";
import { useAppSelector } from "@/shared/lib";
import styles from "./RootLayout.module.css";
import { usePageFadeIn } from "./usePageFadeIn";

const ROLE_LABEL = { STUDENT: "Студент", ORGANIZER: "Организатор", ADMIN: "Администратор" } as const;

/**
 * Вкладки шапки по ролям: доска - всем, «Мои записи» - студентам, «Мои события» - организаторам,
 * «Ответственный» - только ответственным за направления, «Администрирование» - администраторам.
 * Пропуск и итоги - в профиле (меню у аватара).
 */
function navTabs(roles: Role[], canReview: boolean): HeaderTab[] {
  const tabs: HeaderTab[] = [{ to: ROUTES.events, label: "Мероприятия" }];
  if (roles.includes("STUDENT")) tabs.push({ to: ROUTES.registrations, label: "Мои записи" });
  if (roles.includes("ORGANIZER")) tabs.push({ to: ROUTES.organizerEvents, label: "Мои события" });
  if (roles.includes("ORGANIZER") && canReview) tabs.push({ to: ROUTES.organizerReviews, label: "Ответственный" });
  if (roles.includes("ADMIN")) tabs.push({ to: ROUTES.admin, label: "Админ" });
  return tabs;
}

/**
 * Каркас приложения для вошедших (стоит внутри ProtectedRoute): шапка (данные из store),
 * содержимое текущего маршрута, подвал. Вход и регистрация - в AuthLayout, без шапки и подвала.
 */
export function RootLayout() {
  const navigate = useNavigate();
  const mainRef = usePageFadeIn<HTMLElement>();

  const user = useAppSelector(selectSessionUser);
  const authenticated = useAppSelector(selectSessionStatus) === "authenticated";
  const organizer = Boolean(user?.roles.includes("ORGANIZER"));
  const reviewAccess = useGetReviewAccessQuery(undefined, { skip: !authenticated || !organizer, refetchOnFocus: true });

  const { data: notifications = [] } = useGetNotificationsQuery(undefined, {
    skip: !authenticated,
    pollingInterval: NOTIFICATIONS_POLLING_MS,
  });
  const [markRead] = useMarkNotificationReadMutation();
  const [markAllRead] = useMarkAllNotificationsReadMutation();
  const [logout] = useLogoutMutation();

  return (
    <div className={styles.layout}>
      <Header
        homeHref={ROUTES.home}
        loginHref={ROUTES.login}
        tabs={navTabs(user?.roles ?? [], reviewAccess.data?.canReview ?? false)}
        user={
          user
            ? {
                firstName: user.firstName,
                lastName: user.lastName,
                photoUrl: user.avatarUrl,
                subtitle: user.roles.map((r) => ROLE_LABEL[r]).join(" · "),
                onLogout: async () => {
                  await logout();
                  // Явный выход - без state.from: следующий вход начнётся с главной
                  navigate(ROUTES.login, { replace: true });
                },
              }
            : undefined
        }
        notifications={{
          notifications,
          allHref: ROUTES.notifications,
          onItemClick: (n) => {
            if (!n.isRead) markRead(n.id);
            if (n.eventId) navigate(eventPath(n.eventId));
          },
          onReadAll: () => markAllRead(),
        }}
      />
      <main ref={mainRef} className={styles.main}>
        <Outlet />
      </main>
      <Footer reportAction={<ReportProblemButton />} />
    </div>
  );
}
