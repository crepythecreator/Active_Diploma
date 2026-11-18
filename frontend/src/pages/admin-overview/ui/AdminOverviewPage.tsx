import { Link } from "react-router-dom";
import { attendanceRate, formatRate, useGetStatsOverviewQuery, type StatsOverview } from "@/entities/stats";
import { AdminHeader, useStatsPeriod } from "@/widgets/admin-header";
import { AdminStatsReportButton } from "@/features/admin-stats-report";
import { CategoryBars, KpiTiles, MonthlyChart, type KpiTile } from "@/widgets/stats-charts";
import { eventPath } from "@/shared/config";
import { formatDayMonth, plural } from "@/shared/lib";
import { Alert, Button, Skeleton } from "@/shared/ui";
import styles from "./AdminOverviewPage.module.css";

function tiles({ totals: t }: StatsOverview): KpiTile[] {
  return [
    { label: "Мероприятий", value: String(t.events), note: `${t.completed} прошли · ${t.active} впереди` },
    { label: "Записались", value: String(t.registered), note: `ещё ${t.canceled} отменили запись` },
    { label: "Пришли", value: String(t.attended), note: t.missed > 0 ? `${t.missed} не пришли` : "по отметкам организаторов" },
    { label: "Явка", value: formatRate(attendanceRate(t)), note: "по прошедшим мероприятиям" },
    {
      label: "Охват студентов",
      value: t.students > 0 ? `${Math.round((t.activeStudents / t.students) * 100)}%` : "-",
      note: `${t.activeStudents} из ${t.students} побывали хотя бы раз`,
    },
    { label: "Начислено баллов", value: t.pointsAwarded.toLocaleString("ru-RU"), note: "за посещения" },
  ];
}

/**
 * Обзор для администратора: цифры за период, мероприятия по месяцам и направлениям,
 * мероприятия с наибольшей явкой и самые активные организаторы.
 */
export function AdminOverviewPage() {
  const { range } = useStatsPeriod();
  const { data, isLoading, isError, refetch, isFetching } = useGetStatsOverviewQuery(range);

  return (
    <div className={styles.page}>
      <AdminHeader
        title="Обзор"
        description="Мероприятия университета и участие студентов за период."
        withPeriod
        actions={<AdminStatsReportButton range={range} />}
      />

      {isLoading ? (
        <div className={styles.loading} aria-busy="true" aria-label="Загружаем статистику">
          <Skeleton height={112} radius={14} />
          <Skeleton height={320} radius={16} />
        </div>
      ) : isError || !data ? (
        <Alert>
          Не удалось загрузить статистику.{" "}
          <Button variant="text" onClick={() => refetch()}>
            Повторить
          </Button>
        </Alert>
      ) : (
        <div className={[styles.content, isFetching && styles.fetching].filter(Boolean).join(" ")}>
          <KpiTiles label="Итоги за период" items={tiles(data)} />
          <div className={styles.grid}>
            <div className={styles.wide}>
              <MonthlyChart rows={data.byMonth} />
            </div>
            <div className={styles.wide}>
              <CategoryBars rows={data.byCategory} />
            </div>

            <section className={styles.card} aria-labelledby="top-events-title">
              <h2 id="top-events-title" className={styles.cardTitle}>
                Больше всего пришли
              </h2>
              {data.topEvents.length === 0 ? (
                <p className={styles.empty}>За этот период мероприятий нет.</p>
              ) : (
                <ol className={styles.list}>
                  {data.topEvents.map((e) => (
                    <li key={e.id} className={styles.row}>
                      <span className={styles.rowMain}>
                        <Link to={eventPath(e.id)} className={styles.rowTitle}>
                          {e.title}
                        </Link>
                        <span className={styles.rowMeta}>
                          {formatDayMonth(e.startsAt)} · {e.organizer}
                        </span>
                      </span>
                      <span className={styles.rowValue}>
                        {e.attended} из {e.registered}
                        <span className={styles.rowSub}>явка {formatRate(attendanceRate(e))}</span>
                      </span>
                    </li>
                  ))}
                </ol>
              )}
            </section>

            <section className={styles.card} aria-labelledby="top-organizers-title">
              <h2 id="top-organizers-title" className={styles.cardTitle}>
                Активные организаторы
              </h2>
              {data.topOrganizers.length === 0 ? (
                <p className={styles.empty}>За этот период мероприятий нет.</p>
              ) : (
                <ol className={styles.list}>
                  {data.topOrganizers.map((o) => (
                    <li key={o.id} className={styles.row}>
                      <span className={styles.rowMain}>
                        <span className={styles.rowTitle}>{o.name}</span>
                        <span className={styles.rowMeta}>
                          {[o.department, `${o.events} ${plural(o.events, ["мероприятие", "мероприятия", "мероприятий"])}`]
                            .filter(Boolean)
                            .join(" · ")}
                        </span>
                      </span>
                      <span className={styles.rowValue}>
                        {o.attended}
                        <span className={styles.rowSub}>пришли</span>
                      </span>
                    </li>
                  ))}
                </ol>
              )}
            </section>
          </div>
        </div>
      )}
    </div>
  );
}
