import { Link, useLocation } from "react-router-dom";
import { RegisterForm } from "@/features/auth-register";
import { ROUTES } from "@/shared/config";
import { Alert, FormCard } from "@/shared/ui";
import styles from "./RegisterPage.module.css";

/** Регистрация студента. После неё сервер сразу входит; куда отправить дальше, решает GuestRoute (app/router) */
export function RegisterPage() {
  // state ({ from }) передаём между входом и регистрацией - после любого из них вернём туда, куда шёл
  const location = useLocation();

  return (
    <FormCard
      size="md"
      title="Регистрация"
      description="Аккаунт студента: записывайтесь на мероприятия и получайте баллы актива за участие."
      footer={
        <>
          Уже есть аккаунт?{" "}
          <Link to={ROUTES.login} state={location.state} replace>
            Войти
          </Link>
        </>
      }
    >
      <Alert variant="info" className={styles.notice}>
        Пожалуйста, используйте только вымышленные данные. Укажите вымышленные имя, фамилию и группу, а для почты
        используйте адрес на example.com.
      </Alert>
      <RegisterForm />
    </FormCard>
  );
}
