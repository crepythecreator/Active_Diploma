import { Link } from "react-router-dom";
import { useMediaQuery } from "@/shared/lib";
import { NavTab, NavTabs } from "@/shared/ui";
import { HeaderActions } from "./HeaderActions";
import type { NotificationsBellProps } from "./NotificationsBell";
import type { UserMenuProps } from "./UserMenu";
import styles from "./HeaderBar.module.css";

export interface HeaderTab {
  to: string;
  label: string;
}

export interface HeaderProps {
  /** Текущий пользователь; не передан - вместо колокольчика и профиля кнопка «Войти» */
  user?: UserMenuProps;
  notifications: NotificationsBellProps;
  /** Куда ведёт кнопка «Войти» */
  loginHref?: string;
  /** Пункты навигации; по умолчанию - «Мероприятия» и «Мои записи» (набор по ролям задаёт RootLayout) */
  tabs?: HeaderTab[];
  /** Куда ведёт логотип */
  homeHref?: string;
}

const DEFAULT_TABS: HeaderTab[] = [
  { to: "/events", label: "Мероприятия" },
  { to: "/registrations", label: "Мои записи" },
];

/**
 * Шапка приложения. ПК: логотип | вкладки по центру | колокольчик, профиль.
 * Планшет и телефон (≤1140px): логотип и действия в первой строке, вкладки на всю ширину во второй.
 * Телефон (≤640px): дополнительно скрываются имя и стрелка (см. HeaderActions).
 */
export function Header({
  tabs = DEFAULT_TABS,
  homeHref = "/",
  user,
  notifications,
  loginHref = "/login",
}: HeaderProps) {
  const compact = useMediaQuery("(max-width: 1140px)");
  const phone = useMediaQuery("(max-width: 640px)");

  return (
    <header className={styles.header}>
      <div className={styles.inner}>
        <Link to={homeHref} className={styles.logo} aria-label="РГУП / Актив - на главную">
          <span>РГУП</span>
          <span className={styles.slash} aria-hidden="true">
            /
          </span>
          <span>Актив</span>
        </Link>

        <NavTabs
          className={styles.nav}
          aria-label="Основная навигация"
          height={compact ? 48 : "100%"}
          stretch={compact && !phone}
          scrollable={phone}
          bordered={false}
          underlineExtend={compact ? 12 : 0}
        >
          {tabs.map((tab) => (
            <NavTab key={tab.to} to={tab.to}>
              {tab.label}
            </NavTab>
          ))}
        </NavTabs>

        <div className={styles.actions}>
          {user ? (
            <HeaderActions user={user} notifications={notifications} />
          ) : (
            <Link to={loginHref} className={styles.login}>
              Войти
            </Link>
          )}
        </div>
      </div>
    </header>
  );
}
