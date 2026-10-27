import { useGetCategoriesQuery } from "@/entities/category";
import { EVENT_KIND_LABEL, formatPrice } from "@/entities/event";
import { formatDayMonthLong, plural } from "@/shared/lib";
import { CheckIcon } from "@/shared/ui";
import { joinLocal, type EventForm } from "../model/form";
import { EVENT_EDITOR_STEPS } from "../model/steps";
import { validateStep } from "../model/validate";
import styles from "./DesignStep.module.css";

export interface PublishChecklistProps {
  form: EventForm;
  onEdit: (step: number) => void;
}

/** Короткая сводка шага: «Лаборатория идей · Наука · Практикум» */
function summaryOf(step: number, form: EventForm, categoryName?: string): string {
  switch (EVENT_EDITOR_STEPS[step].key) {
    case "basics":
      return [form.title, categoryName, form.kind && EVENT_KIND_LABEL[form.kind]].filter(Boolean).join(" · ");
    case "when": {
      const startsAt = joinLocal(form.startDate, form.startTime);
      const when = startsAt ? `${formatDayMonthLong(startsAt)}, ${form.startTime}–${form.endTime}` : "";
      const where = form.format === "ONLINE" ? "Онлайн" : form.location;
      return [when, where].filter(Boolean).join(" · ");
    }
    case "schedule": {
      const n = form.program.length;
      return n ? `${n} ${plural(n, ["пункт", "пункта", "пунктов"])} программы` : "Без программы - можно добавить позже";
    }
    case "participation": {
      const seats = Number(form.capacity);
      const points = Number(form.points || 0);
      return [
        `${seats} ${plural(seats, ["место", "места", "мест"])}`,
        `запись до ${form.registrationDeadline ? formatDayMonthLong(form.registrationDeadline) : "начала"}`,
        formatPrice(form.paid ? Number(form.price) : 0).toLowerCase(),
        points > 0 && `+${points} ${plural(points, ["балл", "балла", "баллов"])}`,
      ]
        .filter(Boolean)
        .join(" · ");
    }
    default:
      return "";
  }
}

/** «Проверьте перед публикацией»: шаги 1–4 со сводкой; незаполненный - красный, с тем, чего не хватает */
export function PublishChecklist({ form, onEdit }: PublishChecklistProps) {
  const { data: categories = [] } = useGetCategoriesQuery();
  const categoryName = categories.find((c) => c.id === form.categoryId)?.name;
  const steps = EVENT_EDITOR_STEPS.slice(0, -1);

  return (
    <ul className={styles.checklist}>
      {steps.map((step, i) => {
        const problem = Object.values(validateStep(i, form)).find(Boolean);
        return (
          <li key={step.key} className={[styles.check, problem && styles.checkInvalid].filter(Boolean).join(" ")}>
            <span className={styles.checkIcon} aria-hidden="true">
              {problem ? "!" : <CheckIcon width={14} height={14} />}
            </span>
            <div className={styles.checkBody}>
              <span className={styles.checkTitle}>
                {step.title}
                <span className="visually-hidden">{problem ? " - нужно заполнить" : " - готово"}</span>
              </span>
              <span className={styles.checkSummary}>{problem ?? summaryOf(i, form, categoryName)}</span>
            </div>
            <button type="button" className={styles.checkEdit} onClick={() => onEdit(i)} aria-label={`Изменить: ${step.title}`}>
              Изменить
            </button>
          </li>
        );
      })}
    </ul>
  );
}
