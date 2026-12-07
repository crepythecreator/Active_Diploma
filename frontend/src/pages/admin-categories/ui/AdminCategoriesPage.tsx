import { useEffect, useState } from "react";
import {
  useGetAdminCategoriesQuery,
  useSearchResponsibleOrganizersQuery,
  useUpdateCategoryResponsibleMutation,
} from "@/entities/category";
import { AdminHeader } from "@/widgets/admin-header";
import { getErrorMessage } from "@/shared/api";
import { Alert, Button, CloseIcon, Input, SearchIcon, Skeleton } from "@/shared/ui";
import styles from "./AdminCategoriesPage.module.css";

const MIN_QUERY = 2;

/** Назначение организатора, который проверяет события выбранного направления перед публикацией. */
export function AdminCategoriesPage() {
  const categories = useGetAdminCategoriesQuery();
  const [update, updating] = useUpdateCategoryResponsibleMutation();
  const [activeId, setActiveId] = useState<string | null>(null);
  const [query, setQuery] = useState("");
  const [search, setSearch] = useState("");
  const [error, setError] = useState<unknown>();

  useEffect(() => {
    const timer = setTimeout(() => setSearch(query.trim()), 300);
    return () => clearTimeout(timer);
  }, [query]);

  const candidates = useSearchResponsibleOrganizersQuery(search, {
    skip: !activeId || search.length < MIN_QUERY,
  });

  const assign = async (categoryId: string, responsibleId: string | null) => {
    setError(undefined);
    try {
      await update({ categoryId, responsibleId }).unwrap();
      setActiveId(null);
      setQuery("");
      setSearch("");
    } catch (reason) {
      setError(reason);
    }
  };

  return (
    <div className={styles.page}>
      <AdminHeader
        title="Направления"
        description="Ответственный может публиковать свои мероприятия в этом направлении сразу. Мероприятия других организаторов он проверяет перед публикацией."
      />

      {Boolean(error) && <Alert>{getErrorMessage(error, {}, "Не удалось изменить ответственного.")}</Alert>}

      {categories.isLoading ? (
        <div className={styles.list}>{[0, 1, 2].map((item) => <Skeleton key={item} height={112} radius={16} />)}</div>
      ) : categories.isError ? (
        <Alert>
          Не удалось загрузить направления. <Button variant="text" onClick={() => categories.refetch()}>Повторить</Button>
        </Alert>
      ) : (
        <div className={styles.list}>
          {categories.data?.map((category) => {
            const active = activeId === category.id;
            const responsible = category.responsible;
            return (
              <section key={category.id} className={styles.card} aria-labelledby={`category-${category.id}`}>
                <div className={styles.top}>
                  <div>
                    <h2 id={`category-${category.id}`} className={styles.title}>{category.name}</h2>
                    {responsible ? (
                      <p className={styles.current}>
                        {responsible.lastName} {responsible.firstName}
                        <span>{[responsible.department, responsible.email].filter(Boolean).join(" · ")}</span>
                      </p>
                    ) : (
                      <p className={styles.missing}>
                        {category.canPublishWithoutReview
                          ? "Без ответственного мероприятия публикуются без проверки."
                          : "Назначьте ответственного, чтобы открыть публикацию по направлению."}
                      </p>
                    )}
                  </div>
                  <div className={styles.actions}>
                    <Button variant="outline" onClick={() => {
                      setActiveId(active ? null : category.id);
                      setQuery("");
                      setSearch("");
                    }}>
                      {responsible ? "Изменить" : "Назначить"}
                    </Button>
                    {responsible && (
                      <button
                        type="button"
                        className={styles.clear}
                        onClick={() => void assign(category.id, null)}
                        disabled={updating.isLoading}
                        aria-label={`Снять ответственного с направления ${category.name}`}
                        title="Снять назначение"
                      >
                        <CloseIcon />
                      </button>
                    )}
                  </div>
                </div>

                {active && (
                  <div className={styles.picker}>
                    <Input
                      type="search"
                      icon={<SearchIcon />}
                      value={query}
                      onChange={(event) => setQuery(event.target.value)}
                      placeholder="Имя, логин или почта организатора"
                      aria-label={`Найти ответственного для направления ${category.name}`}
                    />
                    {search.length >= MIN_QUERY && (
                      <div className={styles.results}>
                        {candidates.isFetching && !candidates.data ? (
                          <Skeleton height={44} />
                        ) : candidates.data?.length === 0 ? (
                          <p className={styles.empty}>Организаторы не найдены.</p>
                        ) : (
                          candidates.data?.map((candidate) => (
                            <button
                              type="button"
                              key={candidate.userId}
                              className={styles.candidate}
                              onClick={() => void assign(category.id, candidate.userId)}
                              disabled={updating.isLoading}
                            >
                              <strong>{candidate.lastName} {candidate.firstName}</strong>
                              <span>{[candidate.department, candidate.email].filter(Boolean).join(" · ")}</span>
                            </button>
                          ))
                        )}
                      </div>
                    )}
                  </div>
                )}
              </section>
            );
          })}
        </div>
      )}
    </div>
  );
}
