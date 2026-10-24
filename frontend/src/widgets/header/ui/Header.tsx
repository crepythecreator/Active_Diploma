import { Link } from "react-router-dom";
import { useMediaQuery } from "@/shared/lib";
import { NavTab, NavTabs } from "@/shared/ui";
import { HeaderActions, type HeaderActionsProps } from "./HeaderActions";
import styles from "./HeaderBar.module.css";

export interface HeaderTab {
  to: string;
  label: string;
}

export interface HeaderProps extends HeaderActionsProps {
  /** Пункты навигации; по умолчанию — «Пропуск активиста» и «Мероприятия» */
  tabs?: HeaderTab[];
  /** Куда ведёт логотип */
  homeHref?: string;
}

const DEFAULT_TABS: HeaderTab[] = [
  { to: "/pass", label: "Пропуск активиста" },
  { to: "/events", label: "Мероприятия" },
];

/**
 * Шапка приложения. ПК: логотип | вкладки по центру | колокольчик, профиль.
 * Планшет и телефон (≤1024px): логотип и действия в первой строке, вкладки на всю ширину во второй.
 * Телефон (≤640px): дополнительно скрываются имя и стрелка (см. HeaderActions).
 */
export function Header({ tabs = DEFAULT_TABS, homeHref = "/", user, notifications }: HeaderProps) {
  const compact = useMediaQuery("(max-width: 1024px)");

  return (
    <header className={styles.header}>
      <div className={styles.inner}>
        <Link to={homeHref} className={styles.logo} aria-label="РГУП / Актив — на главную">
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
          stretch={compact}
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
          <HeaderActions user={user} notifications={notifications} />
        </div>
      </div>
    </header>
  );
}
