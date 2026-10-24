import { Outlet, useNavigate } from "react-router-dom";
import {
  NOTIFICATIONS_POLLING_MS,
  useGetNotificationsQuery,
  useMarkAllNotificationsReadMutation,
  useMarkNotificationReadMutation,
} from "@/entities/notification";
import { selectSessionStatus, selectSessionUser, useLogoutMutation, useMeQuery } from "@/entities/session";
import { Footer } from "@/widgets/footer";
import { Header } from "@/widgets/header";
import { ROUTES } from "@/shared/config";
import { useAppSelector } from "@/shared/lib";
import styles from "./RootLayout.module.css";

const ROLE_LABEL = { STUDENT: "Студент", ORGANIZER: "Организатор", ADMIN: "Администратор" } as const;

/** Общий каркас страниц: шапка (данные из store), содержимое текущего маршрута, подвал */
export function RootLayout() {
  const navigate = useNavigate();

  // Проверяем сессию при старте; результат попадает в sessionSlice
  useMeQuery();
  const user = useAppSelector(selectSessionUser);
  const authenticated = useAppSelector(selectSessionStatus) === "authenticated";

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
        user={
          user
            ? {
                firstName: user.firstName,
                lastName: user.lastName,
                subtitle: user.roles.map((r) => ROLE_LABEL[r]).join(" · "),
                onLogout: async () => {
                  await logout();
                  navigate(ROUTES.login);
                },
              }
            : undefined
        }
        notifications={{
          notifications,
          allHref: ROUTES.notifications,
          onItemClick: (n) => !n.isRead && markRead(n.id),
          onReadAll: () => markAllRead(),
        }}
      />
      <main className={styles.main}>
        <Outlet />
      </main>
      <Footer />
    </div>
  );
}
