import { useEffect, useState } from "react";
import {
  useAddEventEditorMutation,
  useGetEventEditorsQuery,
  useRemoveEventEditorMutation,
  useSearchOrganizersQuery,
  type OrganizerBrief,
} from "@/entities/user";
import { getErrorMessage } from "@/shared/api";
import { Alert, CloseIcon, Input, PlusIcon, SearchIcon, Skeleton } from "@/shared/ui";
import styles from "./EventEditorsCard.module.css";

export interface EventEditorsCardProps {
  eventId: string;
  owner: { id: string; firstName: string; lastName: string; department?: string | null; email?: string };
  isOwner: boolean;
  plain?: boolean;
}

const SEARCH_DELAY_MS = 300;
const MIN_QUERY = 2;

const meta = (organizer: Pick<OrganizerBrief, "department" | "email">) =>
  [organizer.department, organizer.email].filter(Boolean).join(" · ");

/** Владелец назначает других организаторов совместными редакторами; изменения сохраняются сразу. */
export function EventEditorsCard({ eventId, owner, isOwner, plain = false }: EventEditorsCardProps) {
  const editors = useGetEventEditorsQuery(eventId);
  const [add, adding] = useAddEventEditorMutation();
  const [remove, removing] = useRemoveEventEditorMutation();
  const [query, setQuery] = useState("");
  const [search, setSearch] = useState("");

  useEffect(() => {
    const timer = setTimeout(() => setSearch(query.trim()), SEARCH_DELAY_MS);
    return () => clearTimeout(timer);
  }, [query]);

  const searching = isOwner && search.length >= MIN_QUERY && query.trim().length >= MIN_QUERY;
  const found = useSearchOrganizersQuery(search, { skip: !searching });
  const members = editors.data ?? [];
  const memberIds = new Set([owner.id, ...members.map((member) => member.userId)]);
  const error = adding.error ?? removing.error;

  const addEditor = async (organizer: OrganizerBrief) => {
    try {
      await add({ eventId, userId: organizer.userId }).unwrap();
      setQuery("");
      setSearch("");
    } catch {
      // Ошибка показана общей плашкой ниже.
    }
  };

  return (
    <section className={[styles.card, plain && styles.plain].filter(Boolean).join(" ")} aria-labelledby={`editors-${eventId}`}>
      <div className={styles.head}>
        <h2 id={`editors-${eventId}`} className={styles.title}>Редакторы</h2>
        <span className={styles.caption}>{members.length + 1} в команде</span>
      </div>
      <p className={styles.note}>
        {isOwner
          ? "Добавленные организаторы смогут редактировать и вести мероприятие."
          : "Владелец мероприятия управляет доступом к редактированию."}
      </p>

      {isOwner && (
        <>
          <Input
            type="search"
            icon={<SearchIcon />}
            placeholder="Имя, логин или почта организатора"
            aria-label="Найти организатора"
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            onKeyDown={(event) => event.key === "Enter" && event.preventDefault()}
          />
          {searching && (
            <div className={styles.results} aria-live="polite">
              {found.isFetching && !found.data ? (
                <Skeleton height={44} />
              ) : found.isError ? (
                <p className={styles.resultNote}>Не удалось выполнить поиск.</p>
              ) : found.data?.filter((organizer) => !memberIds.has(organizer.userId)).length === 0 ? (
                <p className={styles.resultNote}>Подходящих организаторов не найдено.</p>
              ) : (
                <ul className={styles.list}>
                  {found.data
                    ?.filter((organizer) => !memberIds.has(organizer.userId))
                    .map((organizer) => (
                      <li key={organizer.userId} className={styles.row}>
                        <span className={styles.person}>
                          <span className={styles.name}>{organizer.lastName} {organizer.firstName}</span>
                          <span className={styles.meta}>{meta(organizer)}</span>
                        </span>
                        <button
                          type="button"
                          className={styles.addButton}
                          onClick={() => void addEditor(organizer)}
                          disabled={adding.isLoading}
                        >
                          <PlusIcon /> Добавить
                        </button>
                      </li>
                    ))}
                </ul>
              )}
            </div>
          )}
        </>
      )}

      {error && <Alert>{getErrorMessage(error, {}, "Не удалось изменить права редактора.")}</Alert>}

      {editors.isLoading ? (
        <Skeleton height={52} />
      ) : editors.isError ? (
        <p className={styles.note}>Не удалось загрузить список редакторов.</p>
      ) : (
        <ul className={[styles.list, styles.team].join(" ")} aria-label="Редакторы мероприятия">
          <li className={styles.row}>
            <span className={styles.person}>
              <span className={styles.name}>{owner.lastName} {owner.firstName}</span>
              <span className={styles.meta}>{[owner.department, owner.email].filter(Boolean).join(" · ")}</span>
            </span>
            <span className={styles.owner}>Владелец</span>
          </li>
          {members.map((organizer) => (
            <li key={organizer.userId} className={styles.row}>
              <span className={styles.person}>
                <span className={styles.name}>{organizer.lastName} {organizer.firstName}</span>
                <span className={styles.meta}>{meta(organizer)}</span>
              </span>
              {isOwner && (
                <button
                  type="button"
                  className={styles.removeButton}
                  onClick={() => remove({ eventId, userId: organizer.userId })}
                  disabled={removing.isLoading}
                  aria-label={`Закрыть доступ для ${organizer.lastName} ${organizer.firstName}`}
                  title="Закрыть доступ"
                >
                  <CloseIcon />
                </button>
              )}
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
