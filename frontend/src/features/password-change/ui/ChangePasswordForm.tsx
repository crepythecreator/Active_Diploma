import { useState, type FormEvent } from "react";
import { useChangePasswordMutation } from "@/entities/user";
import { getErrorMessage, getFieldErrors } from "@/shared/api";
import { Alert, Button, CheckCircleIcon, PasswordInput } from "@/shared/ui";
import { PASSWORD_MIN, validatePassword, type PasswordErrors, type PasswordValues } from "../model/validatePassword";
import styles from "./ChangePasswordForm.module.css";

const EMPTY: PasswordValues = { currentPassword: "", newPassword: "", newPasswordConfirm: "" };

/** Смена пароля: нужен текущий; после успеха поля очищаются, сессия остаётся */
export function ChangePasswordForm() {
  const [changePassword, { isLoading }] = useChangePasswordMutation();
  const [values, setValues] = useState<PasswordValues>(EMPTY);
  const [attempted, setAttempted] = useState(false);
  const [serverErrors, setServerErrors] = useState<PasswordErrors>({});
  const [submitError, setSubmitError] = useState<string>();
  const [changed, setChanged] = useState(false);

  const errors: PasswordErrors = { ...serverErrors, ...(attempted ? validatePassword(values) : {}) };

  const change = (field: keyof PasswordValues) => (e: { target: { value: string } }) => {
    setValues((v) => ({ ...v, [field]: e.target.value }));
    setServerErrors(({ [field]: _, ...rest }) => rest);
    setSubmitError(undefined);
    setChanged(false);
  };

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    setAttempted(true);
    if (Object.keys(validatePassword(values)).length > 0) return;
    try {
      await changePassword({ currentPassword: values.currentPassword, newPassword: values.newPassword }).unwrap();
      setValues(EMPTY);
      setAttempted(false);
      setChanged(true);
    } catch (error) {
      const fields = getFieldErrors(error) as PasswordErrors;
      setServerErrors(fields);
      if (Object.keys(fields).length === 0) {
        setSubmitError(getErrorMessage(error, {}, "Не удалось сменить пароль. Попробуйте ещё раз."));
      }
    }
  };

  return (
    <form className={styles.form} noValidate onSubmit={submit}>
      <PasswordInput
        label="Текущий пароль"
        required
        autoComplete="current-password"
        value={values.currentPassword}
        onChange={change("currentPassword")}
        error={errors.currentPassword}
      />
      <div className={styles.row}>
        <PasswordInput
          label="Новый пароль"
          required
          autoComplete="new-password"
          hint={`Не меньше ${PASSWORD_MIN} символов`}
          value={values.newPassword}
          onChange={change("newPassword")}
          error={errors.newPassword}
        />
        <PasswordInput
          label="Повторите новый пароль"
          required
          autoComplete="new-password"
          value={values.newPasswordConfirm}
          onChange={change("newPasswordConfirm")}
          error={errors.newPasswordConfirm}
        />
      </div>

      {submitError && <Alert>{submitError}</Alert>}

      <div className={styles.actions}>
        <Button type="submit" variant="outline" disabled={isLoading}>
          {isLoading ? "Меняем…" : "Сменить пароль"}
        </Button>
        {changed && (
          <span className={styles.done} role="status">
            <CheckCircleIcon width={18} height={18} />
            Пароль изменён
          </span>
        )}
      </div>
    </form>
  );
}
