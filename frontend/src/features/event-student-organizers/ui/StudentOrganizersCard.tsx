import { useEffect, useState } from "react";
import {
  useAddStudentOrganizerMutation,
  useGetStudentOrganizersQuery,
  useRemoveStudentOrganizerMutation,
  useSearchStudentsQuery,
  type StudentBrief,
} from "@/entities/user";
import { getErrorMessage } from "@/shared/api";
import { plural } from "@/shared/lib";
import { Alert, CloseIcon, Input, PlusIcon, SearchIcon, Skeleton } from "@/shared/ui";
import styles from "./StudentOrganizersCard.module.css";

export interface StudentOrganizersCardProps {
  eventId: string;
  /** Без рамки - внутри другой карточки (шаг «Участие» в редакторе) */
  plain?: boolean;
}

/** Поиск уходит на сервер, когда ввод замер на 300 мс и в нём от 2 символов */
const SEARCH_DELAY_MS = 300;
const MIN_QUERY = 2;

const studentMeta = (s: StudentBrief) =>
  [s.groupName, s.course && `${s.course} курс`].filter(Boolean).join(" · ");

/**
 * «Организаторы-студенты»: кто помогал готовить мероприятие. Поиск по всем студентам (имя, группа, логин),
 * добавление и удаление сохраняются сразу; команда попадает в отчёт по мероприятию.
 */
export function StudentOrganizersCard({ eventId, plain = false }: StudentOrganizersCardProps) {
  const team = useGetStudentOrganizersQuery(eventId);
  const [add, adding] = useAddStudentOrganizerMutation();
  const [remove, removing] = useRemoveStudentOrganizerMutation();

  const [query, setQuery] = useState("");
  const [search, setSearch] = useState("");
  useEffect(() => {
    const timer = setTimeout(() => setSearch(query.trim()), SEARCH_DELAY_MS);
    return () => clearTimeout(timer);
  }, [query]);
  const searching = search.length >= MIN_QUERY && query.trim().length >= MIN_QUERY;
  const found = useSearchStudentsQuery(search, { skip: !searching });

  const members = team.data ?? [];
  const inTeam = new Set(members.map((m) => m.userId));
  const error = adding.error ?? removing.error;

  return (
    <section className={[styles.card, plain && styles.plain].filter(Boolean).join(" ")} aria-labelledby={`team-${eventId}`}>
      <div className={styles.head}>
        <h2 id={`team-${eventId}`} className={styles.title}>
          Организаторы-студенты
        </h2>
        {members.length > 0 && (
          <span className={styles.caption}>
            {members.length} {plural(members.length, ["человек", "человека", "человек"])}
          </span>
        )}
      </div>
      <p className={styles.note}>Студенты, которые помогали готовить мероприятие. Попадут в отчёт.</p>

      <Input
        type="search"
        icon={<SearchIcon />}
        placeholder="Имя, группа или логин студента"
        aria-label="Найти студента"
        value={query}
        onChange={(e) => setQuery(e.target.value)}
        // Карточка бывает внутри формы шага редактора - Enter здесь не должен её отправлять
        onKeyDown={(e) => e.key === "Enter" && e.preventDefault()}
      />

      {searching && (
        <div className={styles.results} aria-live="polite">
          {found.isFetching && !found.data ? (
            <Skeleton height={44} />
          ) : found.isError ? (
            <p className={styles.note}>Не удалось найти. Попробуйте ещё раз.</p>
          ) : found.data?.length === 0 ? (
            <p className={styles.note}>Никого не нашли.</p>
          ) : (
            <ul className={styles.list}>
              {found.data?.map((s) => (
                <li key={s.userId} className={styles.row}>
                  <span className={styles.person}>
                    <span className={styles.name}>
                      {s.lastName} {s.firstName}
                    </span>
                    <span className={styles.meta}>{studentMeta(s)}</span>
                  </span>
                  {inTeam.has(s.userId) ? (
                    <span className={styles.added}>В команде</span>
                  ) : (
                    <button
                      type="button"
                      className={styles.addButton}
                      onClick={() => add({ eventId, userId: s.userId })}
                      disabled={adding.isLoading}
                      aria-label={`Добавить ${s.lastName} ${s.firstName}`}
                    >
                      <PlusIcon /> Добавить
                    </button>
                  )}
                </li>
              ))}
            </ul>
          )}
        </div>
      )}

      {error && <Alert>{getErrorMessage(error)}</Alert>}

      {team.isLoading ? (
        <Skeleton height={44} />
      ) : team.isError ? (
        <p className={styles.note}>Не удалось загрузить команду.</p>
      ) : members.length === 0 ? (
        <p className={styles.empty}>Пока никого. Найдите студентов через поиск выше.</p>
      ) : (
        <ul className={[styles.list, styles.team].join(" ")} aria-label="Команда">
          {members.map((s) => (
            <li key={s.userId} className={styles.row}>
              <span className={styles.person}>
                <span className={styles.name}>
                  {s.lastName} {s.firstName}
                </span>
                <span className={styles.meta}>{studentMeta(s)}</span>
              </span>
              <button
                type="button"
                className={styles.removeButton}
                onClick={() => remove({ eventId, userId: s.userId })}
                aria-label={`Убрать ${s.lastName} ${s.firstName} из команды`}
                title="Убрать из команды"
              >
                <CloseIcon />
              </button>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
