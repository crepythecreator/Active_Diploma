import type { Profile } from "@/entities/user";
import { useGetProfileQuery } from "@/entities/user";
import { toParticipationItem, useGetMyRegistrationsQuery } from "@/entities/registration";
import { ParticipationHistory } from "@/widgets/participation-history";
import { ORGANIZATION_NAME } from "@/shared/config";
import { academicYear, plural } from "@/shared/lib";
import { Button, PassCard, type PassCardProps } from "@/shared/ui";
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
    const { course, groupName, points } = profile.studentProfile;
    return {
      ...base,
      badge: `Активист · ${points} ${plural(points, ["балл", "балла", "баллов"])}`,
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

/** Главная страница: пропуск активиста и история участия */
export function PassPage() {
  const profile = useGetProfileQuery();
  const registrations = useGetMyRegistrationsQuery(undefined, { skip: !profile.data?.studentProfile });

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

  const items = (registrations.data ?? [])
    .map(toParticipationItem)
    .sort((a, b) => b.date.localeCompare(a.date));

  return (
    <div className={styles.page}>
      <PassCard {...toPassCard(profile.data)} />

      {profile.data.studentProfile && (
        <section className={styles.section}>
          <h2 className={styles.title}>История участия</h2>
          {registrations.isLoading ? <p className={styles.state}>Загрузка…</p> : <ParticipationHistory items={items} />}
        </section>
      )}
    </div>
  );
}
