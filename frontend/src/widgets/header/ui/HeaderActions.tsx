import { NotificationsBell, type NotificationsBellProps } from "./NotificationsBell";
import { UserMenu, type UserMenuProps } from "./UserMenu";
import styles from "./Header.module.css";

export interface HeaderActionsProps {
  user: UserMenuProps;
  notifications: NotificationsBellProps;
}

/** Правая часть шапки: колокольчик | аватар, имя, стрелка (на телефоне - колокольчик и аватар) */
export function HeaderActions({ user, notifications }: HeaderActionsProps) {
  return (
    <div className={styles.actions}>
      <NotificationsBell {...notifications} />
      <span className={styles.separator} aria-hidden="true" />
      <UserMenu {...user} />
    </div>
  );
}
