import { formatRelative } from "@/shared/lib";
import type { AppNotification } from "../../model/types";
import styles from "./NotificationItem.module.css";

export interface NotificationItemProps {
  notification: AppNotification;
  /** Клик по уведомлению: отметить прочитанным / перейти к мероприятию */
  onClick?: (notification: AppNotification) => void;
}

/** Строка уведомления: заголовок, текст, время; непрочитанное — с синей точкой и фоном */
export function NotificationItem({ notification, onClick }: NotificationItemProps) {
  const { title, body, createdAt, isRead } = notification;
  return (
    <button
      type="button"
      className={[styles.item, !isRead && styles.unread].filter(Boolean).join(" ")}
      onClick={() => onClick?.(notification)}
    >
      <span className={styles.dot} aria-hidden="true" />
      <span className={styles.content}>
        <span className={styles.title}>{title}</span>
        {body && <span className={styles.body}>{body}</span>}
        <time className={styles.time} dateTime={createdAt}>
          {formatRelative(createdAt)}
        </time>
      </span>
      {!isRead && <span className="visually-hidden">Не прочитано</span>}
    </button>
  );
}
