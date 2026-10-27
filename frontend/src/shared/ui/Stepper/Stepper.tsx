import { CheckIcon } from "../icons";
import styles from "./Stepper.module.css";

export interface StepperStep {
  title: string;
  /** Что внутри шага: «Название, описание, категория» */
  description?: string;
}

interface StepsProps {
  steps: readonly StepperStep[];
  /** Текущий шаг, с 0 */
  current: number;
  /** Можно ли перейти на шаг (например, ещё не дошли до него) */
  isAvailable?: (index: number) => boolean;
  /** Шаг заполнен - вместо номера галочка */
  isDone?: (index: number) => boolean;
  onSelect?: (index: number) => void;
}

export interface StepperProps extends StepsProps {
  /** Подпись над списком: «Этапы создания» */
  label?: string;
  className?: string;
}

/** Вертикальный список шагов мастера: номер в кружке, название, пояснение; текущий подсвечен */
export function Stepper({ steps, current, isAvailable = () => true, isDone = () => false, onSelect, label, className }: StepperProps) {
  return (
    <nav className={[styles.stepper, className].filter(Boolean).join(" ")} aria-label={label ?? "Шаги"}>
      {label && (
        <p className={styles.label} aria-hidden="true">
          {label}
        </p>
      )}
      <ol className={styles.list}>
        {steps.map((step, i) => {
          const state = i === current ? styles.current : isDone(i) ? styles.done : undefined;
          return (
            <li key={step.title}>
              <button
                type="button"
                className={[styles.step, state].filter(Boolean).join(" ")}
                aria-current={i === current ? "step" : undefined}
                disabled={i !== current && !isAvailable(i)}
                onClick={() => i !== current && onSelect?.(i)}
              >
                <span className={styles.number} aria-hidden="true">
                  {i !== current && isDone(i) ? <CheckIcon width={14} height={14} /> : i + 1}
                </span>
                <span className={styles.text}>
                  <span className={styles.title}>{step.title}</span>
                  {step.description && <span className={styles.description}>{step.description}</span>}
                </span>
              </button>
            </li>
          );
        })}
      </ol>
    </nav>
  );
}

export interface StepProgressProps extends StepsProps {
  className?: string;
}

/**
 * Компактный прогресс для телефона: «Шаг 1 из 5 · Далее: Когда и где», полоски по числу шагов
 * и короткие названия под ними (по ним можно перейти на доступный шаг)
 */
export function StepProgress({ steps, current, isAvailable = () => true, onSelect, className }: StepProgressProps) {
  const next = steps[current + 1];
  return (
    <nav className={[styles.progress, className].filter(Boolean).join(" ")} aria-label="Шаги">
      <div className={styles.progressHead}>
        <span className={styles.progressCount}>
          Шаг {current + 1} из {steps.length}
        </span>
        {next && <span className={styles.progressNext}>Далее: {next.title}</span>}
      </div>
      <ol className={styles.segments} style={{ gridTemplateColumns: `repeat(${steps.length}, minmax(0, 1fr))` }}>
        {steps.map((step, i) => (
          <li key={step.title}>
            <button
              type="button"
              className={[styles.segment, i <= current && styles.segmentFilled, i === current && styles.segmentCurrent]
                .filter(Boolean)
                .join(" ")}
              aria-current={i === current ? "step" : undefined}
              disabled={i !== current && !isAvailable(i)}
              onClick={() => i !== current && onSelect?.(i)}
            >
              <span className={styles.bar} aria-hidden="true" />
              <span className={styles.segmentTitle}>{step.title}</span>
            </button>
          </li>
        ))}
      </ol>
    </nav>
  );
}
