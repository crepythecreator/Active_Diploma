import { useEffect, useState } from "react";
import {
  useAssignCategoryOrganizerMutation,
  useGetCategoryOrganizersQuery,
  useSearchCategoryOrganizerCandidatesQuery,
  type Category,
  type CategoryOrganizer,
} from "@/entities/category";
import { getErrorMessage } from "@/shared/api";
import { Alert, Button, Input, SearchIcon, Select, Skeleton } from "@/shared/ui";
import styles from "./EventReviewsPage.module.css";

const fullName = ({ firstName, lastName }: CategoryOrganizer) => `${lastName} ${firstName}`;

function OrganizerIdentity({ user }: { user: CategoryOrganizer }) {
  return (
    <div className={styles.identity}>
      <strong>{fullName(user)}</strong>
      <span>{user.login} · {user.email}</span>
    </div>
  );
}

function CategoryOrganizers({ category }: { category: Category }) {
  const assigned = useGetCategoryOrganizersQuery(category.id, { refetchOnMountOrArgChange: true, refetchOnFocus: true });
  const [assign, assignment] = useAssignCategoryOrganizerMutation();
  const [query, setQuery] = useState("");
  const [search, setSearch] = useState("");
  const [success, setSuccess] = useState<string>();
  const trimmedQuery = query.trim();
  const searching = trimmedQuery.length >= 2;

  useEffect(() => {
    const timer = window.setTimeout(() => setSearch(trimmedQuery), 250);
    return () => window.clearTimeout(timer);
  }, [trimmedQuery]);

  const candidates = useSearchCategoryOrganizerCandidatesQuery(
    { categoryId: category.id, q: search },
    { skip: !searching || trimmedQuery !== search },
  );

  const appoint = async (user: CategoryOrganizer) => {
    setSuccess(undefined);
    try {
      await assign({ categoryId: category.id, userId: user.id }).unwrap();
      setQuery("");
      setSearch("");
      setSuccess(`Права организатора выданы. ${fullName(user)} получит уведомление.`);
    } catch {
      // Ошибка отображается под полем поиска.
    }
  };

  return (
    <div className={styles.organizerContent}>
      <Input
        type="search"
        label="Найти пользователя"
        placeholder="Имя, логин или электронная почта"
        icon={<SearchIcon />}
        value={query}
        disabled={assignment.isLoading}
        onChange={(event) => {
          setQuery(event.target.value);
          setSuccess(undefined);
          assignment.reset();
        }}
      />

      {success && <Alert variant="info">{success}</Alert>}
      {assignment.error && <Alert>{getErrorMessage(assignment.error, {}, "Не удалось назначить организатора.")}</Alert>}

      {searching && (trimmedQuery !== search || candidates.isFetching ? (
        <div role="status" className={styles.note}>Ищем пользователей…</div>
      ) : candidates.isError ? (
        <Alert>Не удалось найти пользователей. <Button variant="text" onClick={() => candidates.refetch()}>Повторить</Button></Alert>
      ) : candidates.currentData?.length ? (
        <ul className={styles.people} aria-label="Результаты поиска">
          {candidates.currentData.map((user) => (
            <li className={styles.person} key={user.id}>
              <OrganizerIdentity user={user} />
              <Button
                variant="outline"
                aria-label={`Назначить организатором: ${fullName(user)}`}
                disabled={assignment.isLoading}
                onClick={() => void appoint(user)}
              >
                {assignment.isLoading && assignment.originalArgs?.userId === user.id ? "Назначаем…" : "Назначить"}
              </Button>
            </li>
          ))}
        </ul>
      ) : (
        <p className={styles.note} role="status">Пользователи для назначения не найдены.</p>
      ))}

      <div className={styles.assigned}>
        <h3 className={styles.listTitle}>Назначенные организаторы</h3>
        {assigned.isLoading ? (
          <Skeleton height={48} />
        ) : assigned.isError ? (
          <Alert>Не удалось загрузить список. <Button variant="text" onClick={() => assigned.refetch()}>Повторить</Button></Alert>
        ) : assigned.currentData?.length ? (
          <ul className={styles.people}>
            {assigned.currentData.map((user) => (
              <li className={styles.person} key={user.id}><OrganizerIdentity user={user} /></li>
            ))}
          </ul>
        ) : (
          <p className={styles.note}>Назначений пока нет.</p>
        )}
      </div>
    </div>
  );
}

export function CategoryOrganizersPanel({ categories }: { categories: Category[] }) {
  const [selectedId, setSelectedId] = useState("");
  const category = categories.find((item) => item.id === selectedId) ?? categories[0];
  if (!category) return null;

  return (
    <section className={styles.panel} aria-labelledby="category-organizers-title">
      <div className={styles.sectionIntro}>
        <h2 id="category-organizers-title" className={styles.sectionTitle}>Организаторы</h2>
        <p className={styles.note}>Назначенные пользователи смогут публиковать мероприятия по этому направлению после одобрения.</p>
      </div>
      {categories.length > 1 ? (
        <Select
          label="Направление"
          value={category.id}
          onChange={(event) => setSelectedId(event.target.value)}
          options={categories.map((item) => ({ value: item.id, label: item.name }))}
        />
      ) : (
        <p className={styles.direction}>{category.name}</p>
      )}
      <CategoryOrganizers key={category.id} category={category} />
    </section>
  );
}
