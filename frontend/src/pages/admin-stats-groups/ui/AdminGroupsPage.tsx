import { useState } from "react";
import { Link } from "react-router-dom";
import { attendanceRate, formatRate, useGetGroupStatsQuery } from "@/entities/stats";
import { AdminHeader, useStatsPeriod } from "@/widgets/admin-header";
import { adminGroupPath } from "@/shared/config";
import { Alert, Button, Input, SearchIcon, Skeleton } from "@/shared/ui";
import styles from "./AdminStats.module.css";

/**
 * Группы: студентов, сколько побывали хотя бы раз, записи, пришли, явка (за период) и баллы (всего).
 * Больше пришедших - выше; поиск по названию - на клиенте. Группа открывает список её студентов.
 */
export function AdminGroupsPage() {
  const { range, search } = useStatsPeriod();
  const { data = [], isLoading, isError, refetch, isFetching } = useGetGroupStatsQuery(range);
  const [query, setQuery] = useState("");
  const shown = data.filter((g) => g.groupName.toLowerCase().includes(query.trim().toLowerCase()));

  return (
    <div className={styles.page}>
      <AdminHeader title="Группы" description="Участие студентов по учебным группам. Баллы - накопленные за всё время." withPeriod />

      <Input
        type="search"
        icon={<SearchIcon />}
        placeholder="Найти группу"
        aria-label="Поиск группы"
        value={query}
        onChange={(e) => setQuery(e.target.value)}
        className={styles.search}
      />

      <div className={styles.card}>
        {isLoading ? (
          <div className={styles.state} aria-busy="true">
            {[0, 1, 2, 3].map((i) => (
              <Skeleton key={i} height={44} radius={8} />
            ))}
          </div>
        ) : isError ? (
          <div className={styles.state}>
            <Alert>
              Не удалось загрузить группы.{" "}
              <Button variant="text" onClick={() => refetch()}>
                Повторить
              </Button>
            </Alert>
          </div>
        ) : shown.length === 0 ? (
          <p className={styles.empty}>{data.length === 0 ? "Студентов пока нет." : "Такой группы нет."}</p>
        ) : (
          <div className={styles.scroll}>
            <table className={[styles.table, isFetching && styles.fetching].filter(Boolean).join(" ")}>
              <thead>
                <tr>
                  <th scope="col">Группа</th>
                  <th scope="col">Курс</th>
                  <th scope="col">Студентов</th>
                  <th scope="col">Побывали</th>
                  <th scope="col">Записей</th>
                  <th scope="col">Пришли</th>
                  <th scope="col">Явка</th>
                  <th scope="col">Баллы</th>
                </tr>
              </thead>
              <tbody>
                {shown.map((g) => (
                  <tr key={g.groupName}>
                    <th scope="row">
                      <Link to={{ pathname: adminGroupPath(g.groupName), search }} className={styles.link}>
                        {g.groupName}
                      </Link>
                    </th>
                    <td>{g.course}</td>
                    <td>{g.students}</td>
                    <td>
                      {g.activeStudents}
                      <span className={styles.sub}> · {Math.round((g.activeStudents / g.students) * 100)}%</span>
                    </td>
                    <td>{g.registered}</td>
                    <td>{g.attended}</td>
                    <td>{formatRate(attendanceRate(g))}</td>
                    <td>{g.points.toLocaleString("ru-RU")}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
