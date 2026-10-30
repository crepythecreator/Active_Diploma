import { useEffect, useState } from "react";
import { useSearchParams } from "react-router-dom";
import { selectSessionUser } from "@/entities/session";
import { ROLE_LABEL, useGetAdminUsersQuery, type AdminUser, type Role } from "@/entities/user";
import { EditUserDialog } from "@/features/user-roles-manage";
import { useAppSelector } from "@/shared/lib";
import { Alert, Avatar, Button, ChipGroup, Input, SearchIcon, Skeleton, Tag } from "@/shared/ui";
import styles from "./AdminUsersTable.module.css";

type RoleFilter = Role | "all";

const ROLE_FILTERS: { value: RoleFilter; label: string }[] = [
  { value: "all", label: "Все" },
  { value: "STUDENT", label: "Студенты" },
  { value: "ORGANIZER", label: "Организаторы" },
  { value: "ADMIN", label: "Администраторы" },
];

const isRoleFilter = (v: string | null): v is RoleFilter => ROLE_FILTERS.some((f) => f.value === v);

/** Поиск уходит на сервер не на каждую букву, а после паузы */
function useDebounced<T>(value: T, ms = 300): T {
  const [debounced, setDebounced] = useState(value);
  useEffect(() => {
    const timer = setTimeout(() => setDebounced(value), ms);
    return () => clearTimeout(timer);
  }, [value, ms]);
  return debounced;
}

/** «ЮР-101 · 2 курс», «Медиацентр» */
const details = (u: AdminUser) =>
  [u.studentProfile && `${u.studentProfile.groupName} · ${u.studentProfile.course} курс`, u.organizerProfile?.department]
    .filter(Boolean)
    .join(" · ");

/**
 * Пользователи для администратора: поиск по имени, логину, почте и группе (на сервере), фильтр по роли,
 * страницы по 30. Поиск, роль и страница - в адресе. «Изменить» - окно прав (роли, подразделение, блокировка).
 */
export function AdminUsersTable() {
  const me = useAppSelector(selectSessionUser);
  const [params, setParams] = useSearchParams();
  const [query, setQuery] = useState(params.get("q") ?? "");
  const q = useDebounced(query.trim());
  const rawRole = params.get("role");
  const role: RoleFilter = isRoleFilter(rawRole) ? rawRole : "all";
  const page = Math.max(1, Number(params.get("page")) || 1);
  const [editing, setEditing] = useState<AdminUser | null>(null);

  const update = (next: Record<string, string | undefined>) =>
    setParams(
      (current) => {
        const copy = new URLSearchParams(current);
        for (const [key, value] of Object.entries(next)) {
          if (value) copy.set(key, value);
          else copy.delete(key);
        }
        return copy;
      },
      { replace: true },
    );

  // Новый поиск - с первой страницы
  useEffect(() => {
    if (q !== (params.get("q") ?? "")) update({ q: q || undefined, page: undefined });
  }, [q]);

  const { data, isLoading, isFetching, isError, refetch } = useGetAdminUsersQuery({
    q: q || undefined,
    role: role === "all" ? undefined : role,
    page,
  });
  const pages = data ? Math.max(1, Math.ceil(data.total / data.pageSize)) : 1;
  const firstShown = data && data.total > 0 ? (data.page - 1) * data.pageSize + 1 : 0;
  const lastShown = data ? firstShown + data.items.length - (data.items.length > 0 ? 1 : 0) : 0;

  return (
    <section className={styles.root} aria-label="Пользователи">
      <div className={styles.toolbar}>
        <Input
          type="search"
          icon={<SearchIcon />}
          placeholder="Имя, логин, почта или группа"
          aria-label="Поиск пользователей"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          className={styles.search}
        />
        <ChipGroup
          label="Роль"
          value={role}
          onChange={(next) => update({ role: next === "all" ? undefined : next, page: undefined })}
          options={ROLE_FILTERS}
        />
      </div>

      <div className={styles.card} aria-busy={isFetching}>
        {isLoading ? (
          <div className={styles.state}>
            {[0, 1, 2, 3, 4].map((i) => (
              <Skeleton key={i} height={56} radius={10} />
            ))}
          </div>
        ) : isError || !data ? (
          <div className={styles.state}>
            <Alert>
              Не удалось загрузить пользователей.{" "}
              <Button variant="text" onClick={() => refetch()}>
                Повторить
              </Button>
            </Alert>
          </div>
        ) : data.items.length === 0 ? (
          <p className={styles.empty}>Никого не нашли - проверьте запрос или фильтр.</p>
        ) : (
          <table className={styles.table}>
            <thead>
              <tr>
                <th scope="col">Пользователь</th>
                <th scope="col">Группа, подразделение</th>
                <th scope="col">Роли</th>
                <th scope="col">
                  <span className="visually-hidden">Действия</span>
                </th>
              </tr>
            </thead>
            <tbody className={isFetching ? styles.fetching : undefined}>
              {data.items.map((u) => (
                <tr key={u.id}>
                  <td className={styles.userCell}>
                    <Avatar firstName={u.firstName} lastName={u.lastName} photoUrl={u.avatarUrl} size={36} />
                    <span className={styles.userText}>
                      <span className={styles.userName}>
                        {u.lastName} {u.firstName}
                        {u.id === me?.id && <span className={styles.you}> · вы</span>}
                      </span>
                      <span className={styles.userMeta}>
                        {u.login} · {u.email}
                      </span>
                    </span>
                  </td>
                  <td className={styles.detailsCell}>{details(u) || "-"}</td>
                  <td className={styles.rolesCell}>
                    {u.roles.map((r) => (
                      <Tag key={r} variant={r === "STUDENT" ? "muted" : "accent"}>
                        {ROLE_LABEL[r]}
                      </Tag>
                    ))}
                    {u.isBlocked && <span className={styles.blocked}>Заблокирован</span>}
                  </td>
                  <td className={styles.actionCell}>
                    <button type="button" className={styles.edit} onClick={() => setEditing(u)}>
                      Изменить
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}

        {data && data.total > 0 && (
          <div className={styles.footer}>
            <span className={styles.count}>
              {firstShown}–{lastShown} из {data.total}
            </span>
            {pages > 1 && (
              <div className={styles.pager}>
                <Button variant="outline" disabled={page <= 1} onClick={() => update({ page: page > 2 ? String(page - 1) : undefined })}>
                  Назад
                </Button>
                <span className={styles.count}>
                  {page} / {pages}
                </span>
                <Button variant="outline" disabled={page >= pages} onClick={() => update({ page: String(page + 1) })}>
                  Дальше
                </Button>
              </div>
            )}
          </div>
        )}
      </div>

      <EditUserDialog user={editing} currentUserId={me?.id} onClose={() => setEditing(null)} />
    </section>
  );
}
