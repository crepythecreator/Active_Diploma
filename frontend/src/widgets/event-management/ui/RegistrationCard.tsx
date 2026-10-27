import { useState } from "react";
import {
  CapacityMeter,
  registrationClosesAt,
  useCloseRegistrationMutation,
  useReopenRegistrationMutation,
  type EventDto,
} from "@/entities/event";
import { getErrorMessage } from "@/shared/api";
import { formatDayMonthTime } from "@/shared/lib";
import { Alert, Button } from "@/shared/ui";
import styles from "./EventManagement.module.css";

export interface RegistrationCardProps {
  event: Pick<EventDto, "id" | "status" | "startsAt" | "registrationDeadline" | "registeredCount" | "capacity">;
}

/**
 * «Регистрация»: открыта или закрыта, заполненность, до какого срока запись.
 * Закрыть можно досрочно (уже записавшиеся остаются), открыть снова - до начала события.
 */
export function RegistrationCard({ event }: RegistrationCardProps) {
  const [close, closing] = useCloseRegistrationMutation();
  const [reopen, reopening] = useReopenRegistrationMutation();
  const [error, setError] = useState<string>();

  const now = new Date();
  const started = new Date(event.startsAt) <= now;
  const closesAt = registrationClosesAt(event);
  const open = event.status === "ACTIVE" && new Date(closesAt) > now;
  const busy = closing.isLoading || reopening.isLoading;

  const run = async (action: () => Promise<unknown>) => {
    setError(undefined);
    try {
      await action();
    } catch (e) {
      setError(getErrorMessage(e, {}, "Не удалось изменить регистрацию"));
    }
  };

  const note = open
    ? `Запись до ${formatDayMonthTime(closesAt)}. Затем регистрация закроется автоматически.`
    : started
      ? "Событие началось - запись закрыта."
      : "Регистрация закрыта досрочно. Её можно открыть снова до начала события.";

  return (
    <section className={styles.card} aria-labelledby="registration-title">
      <div className={styles.cardHead}>
        <h2 id="registration-title" className={styles.cardTitleLarge}>
          Регистрация
        </h2>
        <span className={[styles.badge, open ? styles.badgeOpen : styles.badgeClosed].join(" ")}>
          {open ? "Открыта" : "Закрыта"}
        </span>
      </div>
      <CapacityMeter registered={event.registeredCount} capacity={event.capacity} />
      <p className={styles.note}>{note}</p>
      {open && (
        <Button variant="outline" fullWidth disabled={busy} onClick={() => run(() => close(event.id).unwrap())}>
          {closing.isLoading ? "Закрываем…" : "Закрыть регистрацию"}
        </Button>
      )}
      {!open && !started && event.status === "ACTIVE" && (
        <Button variant="outline" fullWidth disabled={busy} onClick={() => run(() => reopen(event.id).unwrap())}>
          {reopening.isLoading ? "Открываем…" : "Открыть регистрацию"}
        </Button>
      )}
      {error && <Alert>{error}</Alert>}
      {open && <p className={styles.caption}>Уже записавшиеся останутся в списке.</p>}
    </section>
  );
}
