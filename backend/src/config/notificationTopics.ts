import { NotificationType } from "../models/Notification";

/**
 * Разделы уведомлений, которые пользователь может отключить в настройках (на фронте - те же разделы,
 * что фильтры на странице «Уведомления»). Уведомления об аккаунте (смена роли) отключить нельзя.
 */
export const NOTIFICATION_TOPICS = ["messages", "registrations", "events"] as const;
export type NotificationTopic = (typeof NOTIFICATION_TOPICS)[number];

/** Хранится в User.notificationSettings; нет ключа - раздел включён */
export type NotificationSettings = Partial<Record<NotificationTopic, boolean>>;

const TOPIC_OF: Partial<Record<NotificationType, NotificationTopic>> = {
  [NotificationType.ORGANIZER_MESSAGE]: "messages",
  [NotificationType.REGISTRATION_CONFIRMED]: "registrations",
  [NotificationType.ATTENDANCE_MARKED]: "registrations",
  [NotificationType.PRIZE_AWARDED]: "registrations",
  [NotificationType.EVENT_UPDATED]: "events",
  [NotificationType.EVENT_CANCELED]: "events",
  [NotificationType.EVENT_COMPLETED]: "events",
};

/** Раздел типа; null - отключить нельзя */
export const topicOf = (type: NotificationType): NotificationTopic | null => TOPIC_OF[type] ?? null;

/** Все разделы с учётом умолчаний: { messages: true, registrations: false, events: true } */
export const resolveNotificationSettings = (settings: NotificationSettings): Record<NotificationTopic, boolean> =>
  Object.fromEntries(NOTIFICATION_TOPICS.map((t) => [t, settings[t] ?? true])) as Record<NotificationTopic, boolean>;
