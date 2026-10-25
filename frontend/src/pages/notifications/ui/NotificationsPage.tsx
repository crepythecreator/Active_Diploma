import { useState } from "react";
import {
  NOTIFICATION_GROUPS,
  NotificationCard,
  notificationGroupOf,
  useGetNotificationsQuery,
  useMarkAllNotificationsReadMutation,
  useMarkNotificationReadMutation,
  type AppNotification,
  type NotificationGroup,
} from "@/entities/notification";
import { eventPath } from "@/shared/config";
import { formatDayMonthLong } from "@/shared/lib";
import { Alert, Button, Chip, ChipGroup, PageTitle, Skeleton } from "@/shared/ui";
import styles from "./NotificationsPage.module.css";

const ALL = "all";
type Filter = NotificationGroup | typeof ALL;

/** «Сегодня», «Вчера», «24 октября» (в прошлом году — с годом) */
function dayLabel(date: Date, now = new Date()): string {
  const day = (d: Date) => new Date(d.getFullYear(), d.getMonth(), d.getDate()).getTime();
  const diff = Math.round((day(now) - day(date)) / 86_400_000);
  if (diff === 0) return "Сегодня";
  if (diff === 1) return "Вчера";
  const label = formatDayMonthLong(date);
  return date.getFullYear() === now.getFullYear() ? label : `${label} ${date.getFullYear()}`;
}

/** Подряд идущие уведомления одного дня — в одну группу (список уже отсортирован, новые сверху) */
function byDay(list: AppNotification[]): { label: string; items: AppNotification[] }[] {
  const groups: { label: string; items: AppNotification[] }[] = [];
  for (const n of list) {
    const label = dayLabel(new Date(n.createdAt));
    const last = groups.at(-1);
    if (last?.label === label) last.items.push(n);
    else groups.push({ label, items: [n] });
  }
  return groups;
}

/**
 * «Уведомления»: все уведомления (те же, что в колокольчике — один запрос), фильтры по разделу и «Только
 * непрочитанные» — на клиенте, список по дням. Ссылка на мероприятие отмечает уведомление прочитанным.
 */
export function NotificationsPage() {
  const { data: notifications = [], isLoading, isError, refetch } = useGetNotificationsQuery();
  const [markRead] = useMarkNotificationReadMutation();
  const [markAllRead, markingAll] = useMarkAllNotificationsReadMutation();
  const [filter, setFilter] = useState<Filter>(ALL);
  const [unreadOnly, setUnreadOnly] = useState(false);

  const unread = notifications.filter((n) => !n.isRead).length;
  const countOf = (group: NotificationGroup) => notifications.filter((n) => notificationGroupOf(n.type) === group).length;
  // Пустые разделы не показываем, выбранный — всегда (чтобы его можно было снять)
  const groups = NOTIFICATION_GROUPS.filter((g) => g.value === filter || countOf(g.value) > 0);

  const shown = notifications.filter(
    (n) => (filter === ALL || notificationGroupOf(n.type) === filter) && (!unreadOnly || !n.isRead),
  );
  const read = (n: AppNotification) => markRead(n.id);

  return (
    <div className={styles.page}>
      <PageTitle
        eyebrow="Личный кабинет"
        title="Уведомления"
        description="Подтверждения записи, отметки посещения и сообщения организаторов."
        actions={
          unread > 0 && (
            <Button variant="white" onClick={() => markAllRead()} disabled={markingAll.isLoading}>
              Прочитать все · {unread}
            </Button>
          )
        }
      />

      {notifications.length > 0 && (
        <div className={styles.filters}>
          <ChipGroup
            label="Раздел"
            value={filter}
            onChange={setFilter}
            options={[
              { value: ALL, label: `Все · ${notifications.length}` },
              ...groups.map((g) => ({ value: g.value, label: `${g.label} · ${countOf(g.value)}` })),
            ]}
          />
          <Chip selected={unreadOnly} onClick={() => setUnreadOnly((v) => !v)}>
            Только непрочитанные · {unread}
          </Chip>
        </div>
      )}

      {isLoading ? (
        <div className={styles.list} aria-busy="true" aria-label="Загружаем уведомления">
          {[0, 1, 2].map((i) => (
            <Skeleton key={i} height={92} radius={14} />
          ))}
        </div>
      ) : isError ? (
        <Alert>
          Не удалось загрузить уведомления.{" "}
          <button type="button" className={styles.retry} onClick={() => refetch()}>
            Повторить
          </button>
        </Alert>
      ) : notifications.length === 0 ? (
        <p className={styles.empty}>
          Уведомлений пока нет. Здесь появятся подтверждения записи, отметки посещения и сообщения организаторов.
        </p>
      ) : shown.length === 0 ? (
        <div className={styles.empty}>
          <p>{unreadOnly ? "Непрочитанных здесь нет — всё прочитано." : "В этом разделе пока пусто."}</p>
          <Button
            variant="outline"
            onClick={() => {
              setFilter(ALL);
              setUnreadOnly(false);
            }}
          >
            Показать все
          </Button>
        </div>
      ) : (
        byDay(shown).map((day) => (
          <section key={day.label} className={styles.day} aria-label={day.label}>
            <h2 className={styles.dayTitle}>{day.label}</h2>
            <ul className={styles.list}>
              {day.items.map((n) => (
                <li key={n.id}>
                  <NotificationCard
                    notification={n}
                    eventHref={n.eventId ? eventPath(n.eventId) : undefined}
                    onRead={read}
                  />
                </li>
              ))}
            </ul>
          </section>
        ))
      )}
    </div>
  );
}
