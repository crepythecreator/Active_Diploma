import { Link } from "react-router-dom";
import type { Profile } from "@/entities/user";
import { useGetProfileQuery } from "@/entities/user";
import { toParticipationItem, useGetMyRegistrationsQuery, type RegistrationDto } from "@/entities/registration";
import { AchievementsCard } from "@/widgets/achievements";
import { ActivitySummary } from "@/widgets/activity-summary";
import { ParticipationOverview, PortfolioNote } from "@/widgets/participation-history";
import { UpcomingEventCard, type UpcomingEvent } from "@/widgets/upcoming-event";
import { ORGANIZATION_NAME, ROUTES, SUPPORT_URL } from "@/shared/config";
import { academicYear, seasonOf } from "@/shared/lib";
import { Button, PageTitle, PassCard, SlidersIcon, type PassCardProps } from "@/shared/ui";
import styles from "./PassPage.module.css";

/** Номер пропуска из id пользователя: «024 081». Временное решение — отдельного поля в модели нет */
const passNumber = (id: string) => {
  const n = parseInt(id.replace(/[^0-9a-f]/gi, "").slice(0, 8), 16) % 1_000_000;
  return String(n).padStart(6, "0").replace(/(\d{3})(\d{3})/, "$1 $2");
};

/** Данные профиля → карточка-пропуск. Студенческий пропуск в приоритете, если ролей две */
function toPassCard(profile: Profile): PassCardProps {
  const base = { organization: ORGANIZATION_NAME, firstName: profile.firstName, lastName: profile.lastName };
  const year = academicYear();

  if (profile.studentProfile) {
    const { course, groupName, level } = profile.studentProfile;
    return {
      ...base,
      badge: `${level.name} · уровень ${level.number}`,
      details: profile.organizerProfile ? [`Организатор · ${profile.organizerProfile.department}`] : [],
      stats: [
        { label: "Группа", value: groupName },
        { label: "Курс", value: `${course} курс` },
      ],
      passLabel: `Пропуск активиста / ${year}`,
      passValue: `${ORGANIZATION_NAME} · ${passNumber(profile.id)}`,
    };
  }

  return {
    ...base,
    badge: "Организатор событий",
    details: [profile.organizerProfile?.department ?? "", profile.email].filter(Boolean),
    passLabel: `Организатор / ${year}`,
    passValue: "Полномочия подтверждены",
    verified: true,
    code: profile.id,
  };
}

/** Ближайшее мероприятие, на которое студент записан и которое ещё не началось */
function nextRegistration(registrations: RegistrationDto[], now: Date): UpcomingEvent | null {
  const upcoming = registrations
    .filter((r) => r.status === "REGISTERED" && new Date(r.event.startsAt) > now)
    .sort((a, b) => a.event.startsAt.localeCompare(b.event.startsAt))[0];
  return upcoming ? upcoming.event : null;
}

/**
 * Пропуск активиста. ПК (>1280px): слева пропуск, история и портфолио; справа итоги, ближайшее мероприятие,
 * достижения и подсказка. Уже — одна колонка в порядке макета для телефона.
 */
export function PassPage() {
  const profile = useGetProfileQuery();
  const student = profile.data?.studentProfile;
  const registrations = useGetMyRegistrationsQuery(undefined, { skip: !student });
  const season = seasonOf();

  const header = (
    <PageTitle
      eyebrow={`Личный кабинет / ${season.name} ${season.year}`}
      title="Карта / пропуск активиста"
      description="Твой вклад в жизнь университета — в одном месте."
      actions={
        <Link to={ROUTES.settings} className={styles.settings}>
          <SlidersIcon />
          Настройки профиля
        </Link>
      }
    />
  );

  if (profile.isLoading) return <p className={styles.state}>Загрузка…</p>;

  if (profile.isError || !profile.data) {
    return (
      <div className={styles.state}>
        <p>Не удалось загрузить профиль.</p>
        <Button variant="outline" onClick={() => profile.refetch()}>
          Повторить
        </Button>
      </div>
    );
  }

  const passCard = <PassCard className={styles.pass} {...toPassCard(profile.data)} />;

  // Организатор без профиля студента — только пропуск
  if (!student) {
    return (
      <div className={styles.page}>
        {header}
        {passCard}
      </div>
    );
  }

  const now = new Date();
  const all = registrations.data ?? [];
  // «Здесь ты уже был» — только начавшиеся; будущие записи — в «Ты в списке»
  const past = all
    .filter((r) => new Date(r.event.startsAt) <= now)
    .map(toParticipationItem)
    .sort((a, b) => b.date.localeCompare(a.date));

  return (
    <div className={styles.page}>
      {header}

      <div className={styles.grid}>
        {passCard}
        <ActivitySummary
          className={styles.summary}
          firstName={profile.data.firstName}
          eventsCount={student.eventsCount}
          helpHours={student.helpHours}
          points={student.points}
          nextLevel={student.nextLevel}
        />

        {registrations.isLoading ? (
          <p className={[styles.state, styles.history].join(" ")}>Загрузка истории…</p>
        ) : (
          <>
            <UpcomingEventCard className={styles.next} event={nextRegistration(all, now)} />
            <ParticipationOverview className={styles.history} items={past} now={now} />
          </>
        )}

        <PortfolioNote className={styles.portfolio} />
        {/* Логики достижений пока нет — список пуст, карточка показывает «Достижений ещё нет» */}
        <AchievementsCard className={styles.achievements} items={[]} />
        <p className={styles.support}>
          Не хватает события в истории? <a href={SUPPORT_URL}>Напиши в студсовет</a> — поможем подтвердить участие.
        </p>
      </div>
    </div>
  );
}
