import { useState } from "react";
import { ROLE_LABEL, useUpdateAdminUserMutation, type AdminUser, type AdminUserUpdate, type Role } from "@/entities/user";
import { getErrorMessage, getFieldErrors } from "@/shared/api";
import { Alert, Avatar, Button, Input, Modal, Switch } from "@/shared/ui";
import styles from "./EditUserDialog.module.css";

const ROLES: { role: Role; description: string }[] = [
  { role: "STUDENT", description: "Записывается на мероприятия и копит баллы" },
  { role: "ORGANIZER", description: "Создаёт мероприятия, отмечает посещение, видит итоги" },
  { role: "ADMIN", description: "Выдаёт права и смотрит статистику университета" },
];

export interface EditUserDialogProps {
  /** null - окно закрыто */
  user: AdminUser | null;
  /** id текущего администратора: себе нельзя снять права администратора и заблокировать себя */
  currentUserId: string | undefined;
  onClose: () => void;
}

/**
 * Права пользователя: роли переключателями, подразделение организатора, блокировка.
 * Отправляется только изменённое; пользователь получит уведомление о новых правах.
 */
export function EditUserDialog({ user, currentUserId, onClose }: EditUserDialogProps) {
  return (
    <Modal open={user !== null} onClose={onClose} label="Права пользователя" width={520}>
      {(close) => user && <EditUserForm key={user.id} user={user} self={user.id === currentUserId} onDone={close} />}
    </Modal>
  );
}

function EditUserForm({ user, self, onDone }: { user: AdminUser; self: boolean; onDone: () => void }) {
  const [update, { isLoading }] = useUpdateAdminUserMutation();
  const [roles, setRoles] = useState<Role[]>(user.roles);
  const [department, setDepartment] = useState(user.organizerProfile?.department ?? "");
  const [blocked, setBlocked] = useState(user.isBlocked);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [error, setError] = useState<string>();

  const has = (role: Role) => roles.includes(role);
  const toggle = (role: Role, on: boolean) => {
    setRoles((current) => (on ? [...current, role] : current.filter((r) => r !== role)));
    setErrors({});
    setError(undefined);
  };

  // Роль студента - только с профилем студента (курс и группа появляются при регистрации)
  const studentLocked = !user.studentProfile && !user.roles.includes("STUDENT");
  const departmentChanged = has("ORGANIZER") && department.trim() !== (user.organizerProfile?.department ?? "");

  const change: AdminUserUpdate = {
    ...(JSON.stringify([...roles].sort()) !== JSON.stringify([...user.roles].sort()) && { roles }),
    ...(blocked !== user.isBlocked && { isBlocked: blocked }),
    ...(departmentChanged && department.trim() && { department: department.trim() }),
  };
  const dirty = Object.keys(change).length > 0;

  const save = async () => {
    if (roles.length === 0) return setError("Оставьте хотя бы одну роль");
    try {
      await update({ id: user.id, ...change }).unwrap();
      onDone();
    } catch (e) {
      setErrors(getFieldErrors(e));
      setError(getErrorMessage(e, {}, "Не удалось сохранить. Попробуйте ещё раз."));
    }
  };

  const meta = [
    user.studentProfile && `${user.studentProfile.groupName} · ${user.studentProfile.course} курс`,
    user.email,
  ].filter(Boolean);

  return (
    <form
      className={styles.body}
      noValidate
      onSubmit={(e) => {
        e.preventDefault();
        void save();
      }}
    >
      <div className={styles.person}>
        <Avatar firstName={user.firstName} lastName={user.lastName} photoUrl={user.avatarUrl} size={48} />
        <div className={styles.personText}>
          <h2 className={styles.name}>
            {user.firstName} {user.lastName}
          </h2>
          <span className={styles.meta}>{meta.join(" · ")}</span>
        </div>
      </div>

      <fieldset className={styles.group}>
        <legend className={styles.legend}>Роли</legend>
        {ROLES.map(({ role, description }) => (
          <Switch
            key={role}
            label={ROLE_LABEL[role]}
            description={
              role === "STUDENT" && studentLocked
                ? "Нет профиля студента - курс и группа указываются при регистрации"
                : role === "ADMIN" && self
                  ? "Свои права администратора снять нельзя"
                  : description
            }
            checked={has(role)}
            disabled={(role === "STUDENT" && studentLocked) || (role === "ADMIN" && self)}
            onChange={(on) => toggle(role, on)}
          />
        ))}
      </fieldset>

      {has("ORGANIZER") && (
        <Input
          label="Подразделение"
          hint={
            user.organizerProfile
              ? "Показывается на страницах мероприятий организатора"
              : "Можно оставить пустым - организатор укажет его сам в настройках"
          }
          value={department}
          onChange={(e) => setDepartment(e.target.value)}
          error={errors.department}
        />
      )}

      <div className={styles.group}>
        <Switch
          label="Заблокирован"
          description={self ? "Себя заблокировать нельзя" : "Не сможет войти; записи и мероприятия сохранятся"}
          checked={blocked}
          disabled={self}
          onChange={setBlocked}
        />
      </div>

      {error && <Alert>{errors.roles ?? error}</Alert>}

      <div className={styles.actions}>
        <Button type="button" variant="outline" onClick={onDone}>
          Отмена
        </Button>
        <Button type="submit" disabled={!dirty || isLoading}>
          {isLoading ? "Сохраняем…" : "Сохранить"}
        </Button>
      </div>
    </form>
  );
}
