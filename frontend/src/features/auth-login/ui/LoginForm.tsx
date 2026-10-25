import { useEffect, useRef, useState, type FormEvent } from "react";
import { useLoginMutation } from "@/entities/session";
import { getErrorMessage } from "@/shared/api";
import { Alert, Button, Input, PasswordInput } from "@/shared/ui";
import { validateLogin, type LoginValues } from "../model/validateLogin";
import styles from "./LoginForm.module.css";

/**
 * Вход по email или логину и паролю. После успеха пользователь попадает в sessionSlice —
 * куда перейти дальше, решает страница.
 */
export function LoginForm() {
  const [login, { isLoading }] = useLoginMutation();
  const [values, setValues] = useState<LoginValues>({ identifier: "", password: "" });
  // Ошибки полей показываем после первой попытки отправить, дальше — по мере ввода
  const [attempt, setAttempt] = useState(0);
  const [submitError, setSubmitError] = useState<string>();
  const formRef = useRef<HTMLFormElement>(null);

  const errors = attempt > 0 ? validateLogin(values) : {};

  // Фокус на первое поле с ошибкой после неудачной попытки
  useEffect(() => {
    if (attempt > 0) formRef.current?.querySelector<HTMLElement>('[aria-invalid="true"]')?.focus();
  }, [attempt]);

  const change = (field: keyof LoginValues) => (e: { target: { value: string } }) => {
    setValues((v) => ({ ...v, [field]: e.target.value }));
    setSubmitError(undefined);
  };

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    setAttempt((n) => n + 1);
    if (Object.keys(validateLogin(values)).length > 0) return;
    try {
      await login({ identifier: values.identifier.trim(), password: values.password }).unwrap();
    } catch (error) {
      setSubmitError(
        getErrorMessage(error, {
          401: "Неверный логин или пароль",
          403: "Аккаунт заблокирован. Напишите в студсовет, чтобы разобраться.",
          429: "Слишком много попыток. Подождите минуту и попробуйте снова.",
        }),
      );
    }
  };

  return (
    <form ref={formRef} className={styles.form} onSubmit={submit} noValidate>
      <Input
        label="Email или логин"
        name="identifier"
        autoComplete="username"
        autoCapitalize="none"
        spellCheck={false}
        value={values.identifier}
        onChange={change("identifier")}
        error={errors.identifier}
      />
      <PasswordInput
        label="Пароль"
        name="password"
        autoComplete="current-password"
        value={values.password}
        onChange={change("password")}
        error={errors.password}
      />
      {submitError && <Alert>{submitError}</Alert>}
      <Button type="submit" fullWidth disabled={isLoading}>
        {isLoading ? "Входим…" : "Войти"}
      </Button>
    </form>
  );
}
