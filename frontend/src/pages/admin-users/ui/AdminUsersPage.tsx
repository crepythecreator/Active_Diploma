import { AdminHeader } from "@/widgets/admin-header";
import { AdminUsersTable } from "@/widgets/admin-users-table";
import styles from "./AdminUsersPage.module.css";

/** Пользователи и права: поиск, фильтр по роли, выдача ролей и блокировка */
export function AdminUsersPage() {
  return (
    <div className={styles.page}>
      <AdminHeader
        title="Пользователи и права"
        description="Выдавайте права организатора и администратора. Пользователь получит уведомление об изменении."
      />
      <AdminUsersTable />
    </div>
  );
}
