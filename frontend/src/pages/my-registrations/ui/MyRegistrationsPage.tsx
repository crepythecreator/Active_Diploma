import { toParticipationItem, useGetMyRegistrationsQuery, type RegistrationDto } from "@/entities/registration";
import { useCancelRegistration } from "@/features/event-cancel-registration";
import { UpcomingRegistrations, type UpcomingRegistration } from "@/widgets/my-registrations";
import { ParticipationOverview } from "@/widgets/participation-history";
import { SUPPORT_URL } from "@/shared/config";
import { seasonOf } from "@/shared/lib";
import { Button, PageTitle } from "@/shared/ui";
import styles from "./MyRegistrationsPage.module.css";

/** Записи на ещё не начавшиеся мероприятия, ближайшие первыми */
const upcomingOf = (registrations: RegistrationDto[], now: Date): UpcomingRegistration[] =>
  registrations
    .filter((r) => r.status === "REGISTERED" && new Date(r.event.startsAt) > now)
    .sort((a, b) => a.event.startsAt.localeCompare(b.event.startsAt))
    .map((r) => r.event);

/**
 * «Мои записи»: предстоящие мероприятия с отменой и история участия по семестрам.
 * ПК (>1280px): история слева, «Ты в списке» справа; уже - сначала записи, потом история.
 */
export function MyRegistrationsPage() {
  const registrations = useGetMyRegistrationsQuery();
  const { cancel, pendingEventId, errorEventId, errorMessage } = useCancelRegistration();
  const season = seasonOf();

  const header = (
    <PageTitle
      eyebrow={`Личный кабинет / ${season.name} ${season.year}`}
      title="Мои записи"
      description="Предстоящие мероприятия и история участия - подтверждённое попадает в пропуск."
    />
  );

  if (registrations.isLoading) {
    return (
      <div className={styles.page}>
        {header}
        <p className={styles.state}>Загрузка…</p>
      </div>
    );
  }

  if (registrations.isError) {
    return (
      <div className={styles.page}>
        {header}
        <div className={styles.state}>
          <p>Не удалось загрузить записи.</p>
          <Button variant="outline" onClick={() => registrations.refetch()}>
            Повторить
          </Button>
        </div>
      </div>
    );
  }

  const now = new Date();
  const all = registrations.data ?? [];
  // История - только начавшиеся; будущие записи - в «Ты в списке»
  const past = all
    .filter((r) => new Date(r.event.startsAt) <= now)
    .map(toParticipationItem)
    .sort((a, b) => b.date.localeCompare(a.date));

  return (
    <div className={styles.page}>
      {header}

      <div className={styles.grid}>
        <UpcomingRegistrations
          className={styles.upcoming}
          items={upcomingOf(all, now)}
          onCancel={cancel}
          cancellingId={pendingEventId}
          error={errorEventId && errorMessage ? { eventId: errorEventId, message: errorMessage } : undefined}
        />
        <ParticipationOverview className={styles.history} items={past} now={now} />
        <p className={styles.support}>
          Не хватает события в истории?{" "}
          {SUPPORT_URL ? <a href={SUPPORT_URL}>Напиши в студсовет</a> : "Обратись к организатору мероприятия"}.
        </p>
      </div>
    </div>
  );
}
