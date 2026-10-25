import { Link, Navigate, useLocation } from "react-router-dom";
import { selectIsAuthenticated } from "@/entities/session";
import { LoginForm } from "@/features/auth-login";
import { getRedirectFrom, ROUTES } from "@/shared/config";
import { useAppSelector } from "@/shared/lib";
import { FormCard } from "@/shared/ui";

/** Вход. Уже вошедшего (и только что вошедшего) отправляем туда, откуда пришёл, иначе — на пропуск */
export function LoginPage() {
  const location = useLocation();
  const authenticated = useAppSelector(selectIsAuthenticated);

  if (authenticated) return <Navigate to={getRedirectFrom(location.state) ?? ROUTES.pass} replace />;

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
