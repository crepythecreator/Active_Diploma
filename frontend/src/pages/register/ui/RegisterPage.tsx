import { Link, Navigate, useLocation } from "react-router-dom";
import { selectIsAuthenticated } from "@/entities/session";
import { RegisterForm } from "@/features/auth-register";
import { getRedirectFrom, ROUTES } from "@/shared/config";
import { useAppSelector } from "@/shared/lib";
import { FormCard } from "@/shared/ui";

/** Регистрация студента. После неё сервер сразу входит — отправляем туда, откуда пришёл, иначе на пропуск */
export function RegisterPage() {
  const location = useLocation();
  const authenticated = useAppSelector(selectIsAuthenticated);

  if (authenticated) return <Navigate to={getRedirectFrom(location.state) ?? ROUTES.pass} replace />;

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
      <RegisterForm />
    </FormCard>
  );
}
