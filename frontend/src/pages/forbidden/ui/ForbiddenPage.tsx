import { ROUTES } from "@/shared/config";
import { ButtonLink, FormCard } from "@/shared/ui";

export interface ForbiddenPageProps {
  /** Почему нет доступа: «Раздел доступен только организаторам.» */
  reason?: string;
}

/** Нет прав на раздел (вошёл, но не та роль) */
export function ForbiddenPage({ reason = "У вашего аккаунта нет прав на этот раздел." }: ForbiddenPageProps) {
  return (
    <FormCard title="Нет доступа" description={`${reason} Права выдаёт администратор - напишите в студсовет, если они нужны.`}>
      <ButtonLink to={ROUTES.home} fullWidth variant="outline">
        На главную
      </ButtonLink>
    </FormCard>
  );
}
