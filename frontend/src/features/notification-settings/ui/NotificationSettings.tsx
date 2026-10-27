import { useState } from "react";
import { NOTIFICATION_GROUPS } from "@/entities/notification";
import { useUpdateProfileMutation, type NotificationTopic, type Profile } from "@/entities/user";
import { getErrorMessage } from "@/shared/api";
import { Alert, Switch } from "@/shared/ui";
import styles from "./NotificationSettings.module.css";

/** Пояснения к разделам; названия - как фильтры на странице «Уведомления» */
const TOPIC_DESCRIPTION: Record<NotificationTopic, string> = {
  messages: "Напоминания и новости от организаторов мероприятий, на которые вы записаны",
  registrations: "Подтверждение записи и отметка посещения с начисленными баллами",
  events: "Перенос, смена места или программы мероприятий, на которые вы записаны",
};

const labelOf = (value: string) => NOTIFICATION_GROUPS.find((g) => g.value === value)?.label ?? value;

export interface NotificationSettingsProps {
  profile: Profile;
}

/**
 * Разделы уведомлений на сайте: переключатель сохраняется сразу (до ответа сервера показывает новое
 * положение, при ошибке - возвращает). Отключённые уведомления сервер не создаёт. Уведомления об аккаунте - всегда.
 */
export function NotificationSettings({ profile }: NotificationSettingsProps) {
  const [update] = useUpdateProfileMutation();
  // Положения, ещё не подтверждённые сервером
  const [pending, setPending] = useState<Partial<Record<NotificationTopic, boolean>>>({});
  const [error, setError] = useState<string>();

  const toggle = async (topic: NotificationTopic, enabled: boolean) => {
    setPending((p) => ({ ...p, [topic]: enabled }));
    setError(undefined);
    try {
      await update({ notificationSettings: { [topic]: enabled } }).unwrap();
    } catch (e) {
      setError(getErrorMessage(e, {}, "Не удалось сохранить настройку. Попробуйте ещё раз."));
    } finally {
      setPending(({ [topic]: _, ...rest }) => rest);
    }
  };

  const topics = Object.keys(TOPIC_DESCRIPTION) as NotificationTopic[];

  return (
    <div className={styles.root}>
      <ul className={styles.list}>
        {topics.map((topic) => (
          <li key={topic} className={styles.item}>
            <Switch
              label={labelOf(topic)}
              description={TOPIC_DESCRIPTION[topic]}
              checked={pending[topic] ?? profile.notificationSettings[topic]}
              onChange={(enabled) => void toggle(topic, enabled)}
            />
          </li>
        ))}
        <li className={styles.item}>
          <Switch label={labelOf("account")} description="Выдача и снятие прав - приходят всегда" checked disabled onChange={() => {}} />
        </li>
      </ul>
      {error && <Alert>{error}</Alert>}
      <p className={styles.note}>Уведомления приходят только на сайте - в колокольчик в шапке.</p>
    </div>
  );
}
