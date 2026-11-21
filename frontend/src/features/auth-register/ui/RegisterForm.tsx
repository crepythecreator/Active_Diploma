import { useEffect, useRef, useState, type FormEvent } from "react";
import { useRegisterMutation } from "@/entities/session";
import { getErrorMessage, getFieldErrors } from "@/shared/api";
import { documentPath } from "@/shared/config";
import { Alert, Button, Checkbox, Input, PasswordInput, Select } from "@/shared/ui";
import { PASSWORD_MIN, validateRegister, type RegisterErrors, type RegisterValues } from "../model/validateRegister";
import styles from "./RegisterForm.module.css";

const EMPTY: RegisterValues = {
  firstName: "",
  lastName: "",
  email: "",
  login: "",
  course: "",
  groupName: "",
  password: "",
  passwordConfirm: "",
  personalDataConsent: false,
};

const COURSES = [1, 2, 3, 4, 5, 6].map((n) => ({ value: String(n), label: `${n} курс` }));

/**
 * Регистрация студента. Сервер создаёт аккаунт с ролью STUDENT и сразу входит -
 * пользователь попадает в sessionSlice, куда перейти дальше, решает страница.
 */
export function RegisterForm() {
  const [register, { isLoading }] = useRegisterMutation();
  const [values, setValues] = useState<RegisterValues>(EMPTY);
  // Ошибки полей показываем после первой попытки отправить, дальше - по мере ввода
  const [attempt, setAttempt] = useState(0);
  // Ошибки от сервера (например, «email уже занят») - пока поле не изменят
  const [serverErrors, setServerErrors] = useState<RegisterErrors>({});
  const [submitError, setSubmitError] = useState<string>();
  // Растёт после каждой отправки с ошибками (своими или сервера) - тогда переводим фокус, но не при вводе
  const [focusRequest, setFocusRequest] = useState(0);
  const formRef = useRef<HTMLFormElement>(null);

  const errors: RegisterErrors = { ...serverErrors, ...(attempt > 0 ? validateRegister(values) : {}) };

  // Фокус на первое поле с ошибкой после неудачной попытки
  useEffect(() => {
    if (focusRequest > 0) formRef.current?.querySelector<HTMLElement>('[aria-invalid="true"]')?.focus();
  }, [focusRequest]);

  const change = (field: keyof RegisterValues) => (e: { target: { value: string } }) => {
    setValues((v) => ({ ...v, [field]: e.target.value }));
    setServerErrors(({ [field]: _, ...rest }) => rest);
    setSubmitError(undefined);
  };

  const changeConsent = (checked: boolean) => {
    setValues((v) => ({ ...v, personalDataConsent: checked }));
    setServerErrors(({ personalDataConsent: _, ...rest }) => rest);
    setSubmitError(undefined);
  };

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    setAttempt((n) => n + 1);
    if (Object.keys(validateRegister(values)).length > 0) {
      setFocusRequest((n) => n + 1);
      return;
    }
    try {
      await register({
        firstName: values.firstName.trim(),
        lastName: values.lastName.trim(),
        email: values.email.trim().toLowerCase(),
        login: values.login.trim(),
        course: Number(values.course),
        groupName: values.groupName.trim(),
        password: values.password,
        personalDataConsent: true,
      }).unwrap();
    } catch (error) {
      const fields = getFieldErrors(error);
      setServerErrors(fields);
      setFocusRequest((n) => n + 1);
      // Если сервер указал поля - сообщение уже у них; общий текст - для остального
      if (Object.keys(fields).length === 0) setSubmitError(getErrorMessage(error));
    }
  };

  const field = (name: Exclude<keyof RegisterValues, "personalDataConsent">) => ({
    name,
    value: values[name],
    onChange: change(name),
    error: errors[name],
  });

  return (
    <form ref={formRef} className={styles.form} onSubmit={submit} noValidate>
      <div className={styles.fields}>
        <div className={styles.row}>
          <Input label="Имя" required autoComplete="given-name" {...field("firstName")} />
          <Input label="Фамилия" required autoComplete="family-name" {...field("lastName")} />
        </div>
        <div className={styles.row}>
          <Select label="Курс" required placeholder="Выберите" options={COURSES} {...field("course")} />
          <Input label="Группа" required placeholder="РК-302" autoComplete="off" {...field("groupName")} />
        </div>
        <Input label="Email" required type="email" autoComplete="email" autoCapitalize="none" spellCheck={false} {...field("email")} />
        <Input
          label="Логин"
          required
          autoComplete="username"
          autoCapitalize="none"
          spellCheck={false}
          hint="Можно входить по нему вместо email. Латиница, цифры, точка, дефис"
          {...field("login")}
        />
        <PasswordInput
          label="Пароль"
          required
          autoComplete="new-password"
          hint={`Не меньше ${PASSWORD_MIN} символов`}
          {...field("password")}
        />
        <PasswordInput label="Повторите пароль" required autoComplete="new-password" {...field("passwordConfirm")} />
        <Checkbox
          name="personalDataConsent"
          required
          checked={values.personalDataConsent}
          onChange={changeConsent}
          error={errors.personalDataConsent}
          label={
            <>
              Даю согласие на обработку моих{" "}
              <a href={documentPath("personal-data")} target="_blank" rel="noopener noreferrer">
                персональных данных
              </a>{" "}
              для участия в мероприятиях университета
            </>
          }
        />
      </div>

      {submitError && <Alert>{submitError}</Alert>}
      <Button type="submit" fullWidth disabled={isLoading}>
        {isLoading ? "Создаём аккаунт…" : "Создать аккаунт"}
      </Button>
      <p className={styles.note}>Права организатора выдаёт администратор после регистрации.</p>
    </form>
  );
}
