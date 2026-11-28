import { useGetCategoriesQuery, useGetOrganizerCategoriesQuery } from "@/entities/category";
import { EVENT_KIND_LABEL, type EventKind } from "@/entities/event";
import { Input, Select, Textarea } from "@/shared/ui";
import { TITLE_MAX } from "../model/validate";
import type { EditorStepProps } from "./EditorStepProps";
import styles from "./EditorStep.module.css";


const KIND_OPTIONS = Object.entries(EVENT_KIND_LABEL).map(([value, label]) => ({ value, label }));

/** Шаг 1 «Основное»: название, описание, категория-направление и тип встречи */
export function BasicsStep({ form, errors, setField, published, lockedAfterApproval = false }: EditorStepProps) {
  const categories = useGetOrganizerCategoriesQuery();
  const { data: allCategories = [] } = useGetCategoriesQuery(undefined, { skip: !form.categoryId });
  const isPoll = form.type === "POLL";
  const allowed = categories.data ?? [];
  const current = allCategories.find((category) => category.id === form.categoryId);
  const options = current && !allowed.some((category) => category.id === current.id) ? [current, ...allowed] : allowed;
  const categoryOptions = options.map((c) => ({ value: c.id, label: c.name }));

  return (
    <div className={styles.fields}>
      <Input
        id="event-title"
        label={isPoll ? "Название голосования" : "Название события"}
        required
        maxLength={TITLE_MAX}
        placeholder={isPoll ? "Например, «Выбираем направление выездной школы»" : "Например, «Лаборатория идей»"}
        hint={lockedAfterApproval ? "Зафиксировано после проверки" : `Коротко и понятно - до ${TITLE_MAX} символов`}
        disabled={lockedAfterApproval}
        error={errors.title}
        value={form.title}
        onChange={(e) => setField("title", e.target.value)}
      />
      <Textarea
        id="event-description"
        label={isPoll ? "Пояснение" : "Описание"}
        required={!isPoll}
        rows={5}
        placeholder={isPoll ? "Зачем голосуем и что будет с итогами" : "Что будет на встрече и кому она пригодится"}
        error={errors.description}
        value={form.description}
        onChange={(e) => setField("description", e.target.value)}
      />
      <div className={styles.row}>
        <Select
          id="event-category"
          label="Категория"
          required
          placeholder={categories.isLoading ? "Загружаем…" : "Выберите категорию"}
          options={categoryOptions}
          disabled={lockedAfterApproval || published}
          hint={lockedAfterApproval ? "Зафиксирована после проверки" : published ? "Зафиксирована после публикации" : undefined}
          error={errors.categoryId ?? (categories.isError ? "Не удалось загрузить категории" : undefined)}
          value={form.categoryId}
          onChange={(e) => setField("categoryId", e.target.value)}
        />
        {!isPoll && (
        <Select
          id="event-kind"
          label="Формат"
          placeholder="Не выбран"
          options={KIND_OPTIONS}
          error={errors.kind}
          value={form.kind}
          onChange={(e) => setField("kind", e.target.value as EventKind | "")}
        />
        )}
      </div>
    </div>
  );
}
