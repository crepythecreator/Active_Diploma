import { Link, useParams } from "react-router-dom";
import { ParticipationRow, toParticipationItem } from "@/entities/registration";
import { useGetStudentStatsQuery } from "@/entities/stats";
import { AdminHeader, useStatsPeriod } from "@/widgets/admin-header";
import { KpiTiles } from "@/widgets/stats-charts";
import { adminGroupPath } from "@/shared/config";
import { Alert, ArrowLeftIcon, Button, Skeleton } from "@/shared/ui";
import styles from "./AdminStudentPage.module.css";

/** Карточка студента: уровень, баллы, посещения и часы, вся история участия (новые сверху) */
export function AdminStudentPage() {
  const { id = "" } = useParams();
  const { search } = useStatsPeriod();
  const { data, isLoading, isError, error, refetch } = useGetStudentStatsQuery(id);
  const notFound = typeof error === "object" && error !== null && "status" in error && error.status === 404;

  if (isLoading) {
    return (
      <div className={styles.page} aria-busy="true" aria-label="Загружаем студента">
        <Skeleton height={140} radius={16} />
        <Skeleton height={320} radius={16} />
      </div>
    );
  }

  if (isError || !data) {
    return (
      <div className={styles.page}>
        <Alert>
          {notFound ? "Студент не найден." : "Не удалось загрузить студента."}{" "}
          {!notFound && (
            <Button variant="text" onClick={() => refetch()}>
              Повторить
            </Button>
          )}
        </Alert>
      </div>
    );
  }

  const { profile, history } = data;
  const student = profile.studentProfile!;
  const items = history.map(toParticipationItem);
  const missed = history.filter((r) => r.status === "MISSED").length;

  return (
    <div className={styles.page}>
      <AdminHeader
        title={`${profile.firstName} ${profile.lastName}`}
        description={`${student.groupName} · ${student.course} курс · ${profile.email}`}
        back={
          <Link to={{ pathname: adminGroupPath(student.groupName), search }} className={styles.back}>
            <ArrowLeftIcon /> Группа {student.groupName}
          </Link>
        }
      />

      <KpiTiles
        label="Итоги студента"
        items={[
          { label: "Уровень", value: String(student.level.number), note: student.level.name },
          {
            label: "Баллы",
            value: student.points.toLocaleString("ru-RU"),
            note: student.nextLevel ? `до «${student.nextLevel.name}» — ${student.nextLevel.minPoints - student.points}` : "максимальный уровень",
          },
          { label: "Посещений", value: String(student.eventsCount), note: "отмечены организаторами" },
          { label: "Не пришли", value: String(missed), note: "по отметкам организаторов" },
          { label: "Часов участия", value: student.helpHours.toLocaleString("ru-RU"), note: "не больше 8 ч в день" },
          { label: "Записей всего", value: String(history.length), note: "без отменённых" },
        ]}
      />

      <section className={styles.card} aria-labelledby="history-title">
        <h2 id="history-title" className={styles.cardTitle}>
          История участия
        </h2>
        {items.length === 0 ? (
          <p className={styles.empty}>Студент ещё ни разу не записывался.</p>
        ) : (
          <ul className={styles.list}>
            {items.map((item) => (
              <li key={item.id}>
                <ParticipationRow item={item} />
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}
