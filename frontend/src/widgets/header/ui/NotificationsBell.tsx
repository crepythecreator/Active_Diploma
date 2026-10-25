import { useState } from "react";
import { Link } from "react-router-dom";
import { NotificationItem, type AppNotification } from "@/entities/notification";
import { BellIcon, Popover } from "@/shared/ui";
import styles from "./Header.module.css";

export interface NotificationsBellProps {
  notifications: AppNotification[];
  /** Клик по уведомлению (отметить прочитанным, перейти к мероприятию) */
  onItemClick?: (notification: AppNotification) => void;
  onReadAll?: () => void;
  /** Страница со всеми уведомлениями */
  allHref?: string;
}

/** Колокольчик со счётчиком непрочитанных; по нажатию — панель со списком уведомлений */
export function NotificationsBell({
  notifications,
  onItemClick,
  onReadAll,
  allHref = "/notifications",
}: NotificationsBellProps) {
  const [open, setOpen] = useState(false);
  const unread = notifications.filter((n) => !n.isRead).length;

  return (
    <Popover
      open={open}
      onOpenChange={setOpen}
      label="Уведомления"
      width={380}
      trigger={(props) => (
        <button
          type="button"
          className={styles.iconButton}
          aria-label={unread > 0 ? `Уведомления, непрочитанных: ${unread}` : "Уведомления"}
          {...props}
        >
          <BellIcon />
          {unread > 0 && <span className={styles.badge}>{unread > 9 ? "9+" : unread}</span>}
        </button>
      )}
    >
      <div className={styles.panelHead}>
        <span className={styles.panelTitle}>Уведомления</span>
        {unread > 0 && onReadAll && (
          <button type="button" className={styles.linkButton} onClick={onReadAll}>
            Прочитать все
          </button>
        )}
      </div>

      {notifications.length === 0 ? (
        <div className={styles.emptyNotice}>Новых уведомлений нет</div>
      ) : (
        <ul className={styles.notifications}>
          {notifications.map((n) => (
            <li key={n.id}>
              <NotificationItem
                notification={n}
                onClick={(item) => {
                  onItemClick?.(item);
                  // Уведомление о мероприятии ведёт на его страницу — панель больше не нужна
                  if (item.eventId) setOpen(false);
                }}
              />
            </li>
          ))}
        </ul>
      )}

      <Link to={allHref} className={styles.panelFooter} onClick={() => setOpen(false)}>
        Все уведомления
      </Link>
    </Popover>
  );
}
