import { Link, useParams } from "react-router-dom";
import { attendanceRate, formatRate, useGetGroupStudentsQuery } from "@/entities/stats";
import { AdminHeader, useStatsPeriod } from "@/widgets/admin-header";
import { KpiTiles } from "@/widgets/stats-charts";
import { adminStudentPath, ROUTES } from "@/shared/config";
import { plural } from "@/shared/lib";
import { Alert, ArrowLeftIcon, Avatar, Button, Skeleton } from "@/shared/ui";
import styles from "./AdminStats.module.css";

/** Студенты одной группы: записи, пришли, не пришли, явка (за период), баллы (всего); студент - карточка */
export function AdminGroupPage() {
  const { group = "" } = useParams();
  const { range, search } = useStatsPeriod();
  const { data = [], isLoading, isError, refetch, isFetching } = useGetGroupStudentsQuery({ group, ...range });

  const sum = (pick: (s: (typeof data)[number]) => number) => data.reduce((total, s) => total + pick(s), 0);
  const totals = {
    registered: sum((s) => s.registered),
    attended: sum((s) => s.attended),
    missed: sum((s) => s.missed),
    completedRegistered: sum((s) => s.completedRegistered),
  };
  const active = data.filter((s) => s.attended > 0).length;

  return (
    <div className={styles.page}>
      <AdminHeader
        title={`Группа ${group}`}
        description={`${data.length} ${plural(data.length, ["студент", "студента", "студентов"])}. Больше пришедших - выше.`}
        withPeriod
        back={
          <Link to={{ pathname: ROUTES.adminGroups, search }} className={styles.back}>
            <ArrowLeftIcon /> Все группы
          </Link>
        }
      />

      {isLoading ? (
        <div className={styles.state} aria-busy="true">
          <Skeleton height={112} radius={14} />
          <Skeleton height={240} radius={16} />
        </div>
      ) : isError ? (
        <Alert>
          Не удалось загрузить группу.{" "}
          <Button variant="text" onClick={() => refetch()}>
            Повторить
          </Button>
        </Alert>
      ) : data.length === 0 ? (
        <p className={styles.empty}>В этой группе нет студентов.</p>
      ) : (
        <>
          <KpiTiles
            label="Итоги группы"
            items={[
              { label: "Студентов", value: String(data.length) },
              { label: "Побывали", value: String(active), note: `${Math.round((active / data.length) * 100)}% группы` },
              { label: "Записей", value: String(totals.registered) },
              { label: "Пришли", value: String(totals.attended), note: totals.missed > 0 ? `${totals.missed} не пришли` : undefined },
              { label: "Явка", value: formatRate(attendanceRate(totals)), note: "по прошедшим" },
              { label: "Баллы", value: sum((s) => s.points).toLocaleString("ru-RU"), note: "всего у группы" },
            ]}
          />
          <div className={styles.card}>
            <div className={styles.scroll}>
              <table className={[styles.table, isFetching && styles.fetching].filter(Boolean).join(" ")}>
                <thead>
                  <tr>
                    <th scope="col">Студент</th>
                    <th scope="col">Курс</th>
                    <th scope="col">Записей</th>
                    <th scope="col">Пришли</th>
                    <th scope="col">Не пришли</th>
                    <th scope="col">Явка</th>
                    <th scope="col">Баллы</th>
                  </tr>
                </thead>
                <tbody>
                  {data.map((s) => (
                    <tr key={s.id}>
                      <th scope="row">
                        <Link to={{ pathname: adminStudentPath(s.id), search }} className={styles.person}>
                          <Avatar firstName={s.firstName} lastName={s.lastName} photoUrl={s.avatarUrl} size={32} />
                          <span className={styles.link}>
                            {s.lastName} {s.firstName}
                          </span>
                          {s.isBlocked && <span className={styles.blocked}>заблокирован</span>}
                        </Link>
                      </th>
                      <td>{s.course}</td>
                      <td>{s.registered}</td>
                      <td>{s.attended}</td>
                      <td>{s.missed}</td>
                      <td>{formatRate(attendanceRate(s))}</td>
                      <td>{s.points.toLocaleString("ru-RU")}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </>
      )}
    </div>
  );
}
