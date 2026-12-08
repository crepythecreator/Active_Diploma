import type { ReactNode } from "react";
import { Link } from "react-router-dom";
import { formatRelative } from "@/shared/lib";
import { ArrowUpRightIcon, CalendarIcon, CheckCircleIcon, SettingsIcon, UserIcon, XCircleIcon, TrophyIcon } from "@/shared/ui";
import type { AppNotification, NotificationType } from "../../model/types";
import styles from "./NotificationCard.module.css";

const ICON: Record<NotificationType, ReactNode> = {
  ORGANIZER_MESSAGE: <UserIcon />,
  REGISTRATION_CONFIRMED: <CheckCircleIcon />,
  ATTENDANCE_MARKED: <CheckCircleIcon />,
  PRIZE_AWARDED: <TrophyIcon />,
  EVENT_UPDATED: <CalendarIcon />,
  EVENT_COMPLETED: <CalendarIcon />,
  EVENT_CANCELED: <XCircleIcon />,
  ROLE_CHANGED: <SettingsIcon />,
  REVIEW_REQUESTED: <CalendarIcon />,
  REVIEW_APPROVED: <CheckCircleIcon />,
  REVIEW_REJECTED: <XCircleIcon />,
  PROBLEM_REPORTED: <SettingsIcon />,
};

export interface NotificationCardProps {
  notification: AppNotification;
  /** Ссылка на мероприятие (если уведомление о нём) */
  eventHref?: string;
  /** Отметить прочитанным: кнопкой «Прочитано» и при переходе к мероприятию */
  onRead?: (notification: AppNotification) => void;
}

/**
 * Уведомление на странице «Уведомления»: значок по типу, заголовок, полный текст (с переносами), время,
 * ссылка на мероприятие. Непрочитанное - с синим фоном и кнопкой «Прочитано».
 */
export function NotificationCard({ notification: n, eventHref, onRead }: NotificationCardProps) {
  const created = new Date(n.createdAt);
  return (
    <article className={[styles.card, !n.isRead && styles.unread].filter(Boolean).join(" ")}>
      <span className={styles.icon} aria-hidden="true">
        {ICON[n.type]}
      </span>
      <div className={styles.body}>
        <h3 className={styles.title}>
          {!n.isRead && <span className="visually-hidden">Не прочитано: </span>}
          {n.title}
        </h3>
        {n.body && <p className={styles.text}>{n.body}</p>}
        <div className={styles.meta}>
          <time dateTime={n.createdAt} title={created.toLocaleString("ru-RU")}>
            {formatRelative(n.createdAt)}
          </time>
          {eventHref && (
            <Link to={eventHref} className={styles.link} onClick={() => !n.isRead && onRead?.(n)}>
              Открыть мероприятие <ArrowUpRightIcon />
            </Link>
          )}
          {!n.isRead && onRead && (
            <button type="button" className={styles.read} onClick={() => onRead(n)}>
              Прочитано
            </button>
          )}
        </div>
      </div>
    </article>
  );
}
