import { Link, useLocation } from "react-router-dom";
import { LoginForm } from "@/features/auth-login";
import { ROUTES } from "@/shared/config";
import { FormCard } from "@/shared/ui";

/** Вход. Куда отправить после входа, решает GuestRoute (app/router) */
export function LoginPage() {
  // state ({ from }) передаём между входом и регистрацией — после любого из них вернём туда, куда шёл
  const location = useLocation();

  return (
    <FormCard
      title="Вход"
      description="Войдите, чтобы записываться на мероприятия и копить баллы актива."
      footer={
        <>
          Нет аккаунта?{" "}
          <Link to={ROUTES.register} state={location.state} replace>
            Зарегистрироваться
          </Link>
        </>
      }
    >
      <LoginForm />
    </FormCard>
  );
}
