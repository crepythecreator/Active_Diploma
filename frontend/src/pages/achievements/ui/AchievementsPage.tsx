import { useState } from "react";
import { AchievementBadge, useGetMyAchievementsQuery, type Achievement } from "@/entities/achievement";
import { plural } from "@/shared/lib";
import { Alert, Button, ChipGroup, PageTitle, ProgressBar, Skeleton } from "@/shared/ui";
import styles from "./AchievementsPage.module.css";

type Filter = "all" | "unlocked" | "locked";

/** Ближе всего к получению: не полученные и не секретные, с начатым прогрессом */
function nextUp(items: Achievement[]): Achievement[] {
  return items
    .filter((a) => !a.unlocked && a.icon !== "secret" && a.progress > 0)
    .sort((a, b) => b.progress / b.target - a.progress / a.target)
    .slice(0, 2);
}

/**
 * «Достижения»: сколько открыто, что ближе всего к получению и все награды - полученные с датой,
 * остальные с прогрессом, секретные с замком (условие откроется вместе с наградой). Условия - на сервере.
 */
export function AchievementsPage() {
  // Отметки ставит организатор - при каждом открытии страницы список свежий
  const { data, isLoading, isError, refetch } = useGetMyAchievementsQuery(undefined, { refetchOnMountOrArgChange: true });
  const [filter, setFilter] = useState<Filter>("all");

  const items = data?.items ?? [];
  const shown = items.filter((a) => (filter === "unlocked" ? a.unlocked : filter === "locked" ? !a.unlocked : true));
  const next = nextUp(items);
  const secrets = items.filter((a) => a.hidden && !a.unlocked).length;

  return (
    <div className={styles.page}>
      <PageTitle
        eyebrow="Личный кабинет"
        title="Достижения"
        description="Награды за участие в жизни университета. Некоторые спрятаны - их условие откроется вместе с наградой."
      />

      {isLoading ? (
        <div className={styles.grid} aria-busy="true" aria-label="Загружаем достижения">
          {[0, 1, 2, 3, 4, 5].map((i) => (
            <Skeleton key={i} height={220} radius={18} />
          ))}
        </div>
      ) : isError || !data ? (
        <Alert>
          Не удалось загрузить достижения.{" "}
          <Button variant="text" onClick={() => refetch()}>
            Повторить
          </Button>
        </Alert>
      ) : (
        <>
          <section className={styles.summary} aria-label="Прогресс">
            <div className={styles.summaryMain}>
              <span className={styles.summaryValue}>
                {data.unlocked}
                <span className={styles.summaryTotal}> из {data.total}</span>
              </span>
              <span className={styles.summaryLabel}>
                {plural(data.unlocked, ["достижение открыто", "достижения открыто", "достижений открыто"])}
                {secrets > 0 && ` · ${secrets} ${plural(secrets, ["секретное ждёт", "секретных ждут", "секретных ждут"])}`}
              </span>
              <ProgressBar value={(data.unlocked / data.total) * 100} aria-label="Открыто достижений" className={styles.summaryBar} />
            </div>

            {next.length > 0 && (
              <div className={styles.next}>
                <span className={styles.nextLabel}>Ближе всего</span>
                {next.map((a) => (
                  <div key={a.id} className={styles.nextItem}>
                    <span className={styles.nextTitle}>{a.title}</span>
                    <span className={styles.nextHint}>
                      {a.description} · ещё {a.target - a.progress}
                    </span>
                  </div>
                ))}
              </div>
            )}
          </section>

          <ChipGroup
            label="Показать"
            value={filter}
            onChange={setFilter}
            options={[
              { value: "all", label: `Все · ${data.total}` },
              { value: "unlocked", label: `Открытые · ${data.unlocked}` },
              { value: "locked", label: `Ещё не открыты · ${data.total - data.unlocked}` },
            ]}
          />

          {shown.length === 0 ? (
            <p className={styles.empty}>
              {filter === "unlocked" ? "Пока ничего не открыто - приходи на мероприятия, первые награды не заставят ждать." : "Всё открыто - вот это да!"}
            </p>
          ) : (
            <ul className={styles.grid}>
              {shown.map((a) => (
                <li key={a.id}>
                  <AchievementBadge achievement={a} className={styles.badge} />
                </li>
              ))}
            </ul>
          )}
        </>
      )}
    </div>
  );
}
