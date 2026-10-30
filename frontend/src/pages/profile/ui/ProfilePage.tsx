import { Link } from "react-router-dom";
import type { Profile } from "@/entities/user";
import { useGetProfileQuery } from "@/entities/user";
import { useGetMyAchievementsQuery } from "@/entities/achievement";
import { toParticipationItem, useGetMyRegistrationsQuery } from "@/entities/registration";
import { AchievementsCard } from "@/widgets/achievements";
import { ActivitySummary } from "@/widgets/activity-summary";
import { ParticipationOverview, PortfolioNote } from "@/widgets/participation-history";
import { OrganizedEvents } from "@/widgets/profile-organizer";
import { ORGANIZATION_NAME, ROUTES } from "@/shared/config";
import { academicYear, seasonOf } from "@/shared/lib";
import { Button, PageTitle, PassCard, SlidersIcon, type PassCardProps } from "@/shared/ui";
import styles from "./ProfilePage.module.css";

/** Номер пропуска из id пользователя: «024 081». Временное решение - отдельного поля в модели нет */
const passNumber = (id: string) => {
  const n = parseInt(id.replace(/[^0-9a-f]/gi, "").slice(0, 8), 16) % 1_000_000;
  return String(n).padStart(6, "0").replace(/(\d{3})(\d{3})/, "$1 $2");
};

/** Данные профиля → карточка-пропуск. Студенческий пропуск в приоритете, если ролей две */
function toPassCard(profile: Profile): PassCardProps {
  const base = {
    organization: ORGANIZATION_NAME,
    firstName: profile.firstName,
    lastName: profile.lastName,
    photoUrl: profile.avatarUrl,
  };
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

/**
 * Профиль: пропуск активиста, итоги активности, история участия, достижения и портфолио;
 * организатору - ещё «Проведено тобой» с кнопками «Отчёт».
 * Предстоящие записи с отменой - на странице «Мои записи» (история есть и там).
 * ПК (>1280px): пропуск | итоги, ниже история | достижения, под историей портфолио; уже - одна колонка.
 */
export function ProfilePage() {
  const profile = useGetProfileQuery();
  const registrations = useGetMyRegistrationsQuery(undefined, { skip: !profile.data?.studentProfile });
  const achievements = useGetMyAchievementsQuery(undefined, { skip: !profile.data?.studentProfile });
  const season = seasonOf();

  const header = (
    <PageTitle
      eyebrow={`Личный кабинет / ${season.name} ${season.year}`}
      title="Пропуск активиста"
      description="Твой вклад в жизнь университета - в одном месте."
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

  const student = profile.data.studentProfile;
  const passCard = <PassCard className={styles.pass} {...toPassCard(profile.data)} />;
  // Организатору - проведённые мероприятия с отчётами
  const organized = profile.data.roles.includes("ORGANIZER") && <OrganizedEvents className={styles.organized} />;

  // Организатор без профиля студента - пропуск и проведённые мероприятия
  if (!student) {
    return (
      <div className={styles.page}>
        {header}
        {passCard}
        {organized}
      </div>
    );
  }

  // История - только начавшиеся мероприятия (будущие записи - в «Моих записях»)
  const now = new Date();
  const past = (registrations.data ?? [])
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
          <ParticipationOverview className={styles.history} items={past} now={now} />
        )}
        {organized}
        <AchievementsCard
          className={styles.achievements}
          items={achievements.data?.items.filter((a) => a.unlocked) ?? []}
          total={achievements.data?.total}
          moreHref={ROUTES.achievements}
        />
        <PortfolioNote className={styles.portfolio} />
      </div>
    </div>
  );
}
