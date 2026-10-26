import { useState, type FormEvent } from "react";
import { useUpdateProfileMutation, type Profile } from "@/entities/user";
import { getErrorMessage, getFieldErrors } from "@/shared/api";
import { Alert, Button, CheckCircleIcon, Input, Select } from "@/shared/ui";
import {
  profileValues,
  toProfileUpdate,
  validateProfile,
  type ProfileErrors,
  type ProfileValues,
} from "../model/validateProfile";
import styles from "./SettingsForm.module.css";

const COURSES = [1, 2, 3, 4, 5, 6].map((n) => ({ value: String(n), label: `${n} курс` }));

export interface ProfileFormProps {
  profile: Profile;
}

/**
 * Личные данные: имя и фамилия; студенту — курс и группа, организатору — подразделение.
 * Email и логин только показываются — их не меняют. «Сохранить» активна, когда есть изменения.
 */
export function ProfileForm({ profile }: ProfileFormProps) {
  const [update, { isLoading }] = useUpdateProfileMutation();
  const [values, setValues] = useState<ProfileValues>(() => profileValues(profile));
  const [attempted, setAttempted] = useState(false);
  const [serverErrors, setServerErrors] = useState<ProfileErrors>({});
  const [submitError, setSubmitError] = useState<string>();
  const [saved, setSaved] = useState(false);

  const isOrganizer = profile.roles.includes("ORGANIZER");
  const errors: ProfileErrors = { ...serverErrors, ...(attempted ? validateProfile(values, profile) : {}) };
  const dirty = JSON.stringify(values) !== JSON.stringify(profileValues(profile));

  const change =
    (field: keyof ProfileValues, errorKey: keyof ProfileErrors) => (e: { target: { value: string } }) => {
      setValues((v) => ({ ...v, [field]: e.target.value }));
      setServerErrors(({ [errorKey]: _, ...rest }) => rest);
      setSubmitError(undefined);
      setSaved(false);
    };

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    setAttempted(true);
    if (Object.keys(validateProfile(values, profile)).length > 0) return;
    try {
      const next = await update(toProfileUpdate(values, profile)).unwrap();
      // Сервер мог обрезать пробелы — показываем сохранённое
      setValues(profileValues(next));
      setAttempted(false);
      setSaved(true);
    } catch (error) {
      setServerErrors(getFieldErrors(error) as ProfileErrors);
      setSubmitError(getErrorMessage(error, {}, "Не удалось сохранить. Попробуйте ещё раз."));
    }
  };

  return (
    <form className={styles.form} noValidate onSubmit={submit}>
      <div className={styles.row}>
        <Input
          label="Имя"
          required
          autoComplete="given-name"
          value={values.firstName}
          onChange={change("firstName", "firstName")}
          error={errors.firstName}
        />
        <Input
          label="Фамилия"
          required
          autoComplete="family-name"
          value={values.lastName}
          onChange={change("lastName", "lastName")}
          error={errors.lastName}
        />
      </div>

      {profile.studentProfile && (
        <div className={styles.row}>
          <Select
            label="Курс"
            required
            options={COURSES}
            value={values.course}
            onChange={change("course", "studentProfile.course")}
            error={errors["studentProfile.course"]}
          />
          <Input
            label="Группа"
            required
            value={values.groupName}
            onChange={change("groupName", "studentProfile.groupName")}
            error={errors["studentProfile.groupName"]}
          />
        </div>
      )}

      {isOrganizer && (
        <Input
          label="Подразделение"
          required
          hint="Показывается на страницах ваших мероприятий"
          value={values.department}
          onChange={change("department", "organizerProfile.department")}
          error={errors["organizerProfile.department"]}
        />
      )}

      <div className={styles.row}>
        <Input label="Email" value={profile.email} disabled hint="Не меняется" />
        <Input label="Логин" value={profile.login} disabled hint="Не меняется" />
      </div>

      {submitError && <Alert>{submitError}</Alert>}

      <div className={styles.actions}>
        <Button type="submit" disabled={!dirty || isLoading}>
          {isLoading ? "Сохраняем…" : "Сохранить"}
        </Button>
        {saved && !dirty && (
          <span className={styles.done} role="status">
            <CheckCircleIcon width={18} height={18} />
            Сохранено
          </span>
        )}
      </div>
    </form>
  );
}
