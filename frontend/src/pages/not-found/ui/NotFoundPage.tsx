import { Link } from "react-router-dom";
import { ROUTES } from "@/shared/config";

export function NotFoundPage() {
  return (
    <section>
      <h1 style={{ margin: 0, fontSize: 28 }}>Страница не найдена</h1>
      <p style={{ color: "var(--color-text-muted)" }}>
        Проверьте адрес или вернитесь <Link to={ROUTES.home}>на главную</Link>.
      </p>
    </section>
  );
}
