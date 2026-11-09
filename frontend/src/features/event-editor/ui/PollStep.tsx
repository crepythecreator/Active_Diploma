import { Alert, Button, ChipGroup, Input, PlusIcon, Switch, Textarea } from "@/shared/ui";
import { newPollOption } from "../model/form";
import { POLL_OPTION_MAX, POLL_OPTIONS_MAX, POLL_QUESTION_MAX } from "../model/validate";
import type { EditorStepProps } from "./EditorStepProps";
import styles from "./EditorStep.module.css";

const RESULTS_OPTIONS = [
  { value: "shown", label: "Сразу после голоса" },
  { value: "hidden", label: "После завершения" },
] as const;

const PRIVACY_OPTIONS = [
  { value: "anonymous", label: "Анонимное" },
  { value: "open", label: "Открытое" },
] as const;

/**
 * Шаг «Вопрос» голосования: вопрос, варианты (2-10, порядок - как ввели), один или несколько ответов,
 * когда студенты видят результаты и видит ли организатор, кто как голосовал. После первого голоса всё
 * заблокировано: голоса привязаны к вариантам.
 */
export function PollStep({ form, errors, setField, pollLocked = false }: EditorStepProps) {
  const options = form.pollOptions;
  const setOption = (key: string, text: string) =>
    setField(
      "pollOptions",
      options.map((o) => (o.key === key ? { ...o, text } : o)),
    );
  const removeOption = (key: string) => setField("pollOptions", options.filter((o) => o.key !== key));
  const addOption = () => {
    const option = newPollOption();
    setField("pollOptions", [...options, option]);
    // Фокус - в новое поле, когда оно отрисуется
    requestAnimationFrame(() => document.getElementById(`poll-option-${option.key}`)?.focus());
  };

  return (
    <div className={styles.fields}>
      {pollLocked && (
        <Alert variant="info">Уже есть голоса - вопрос, варианты и режимы голосования больше не меняются.</Alert>
      )}

      <Textarea
        id="poll-question"
        label="Вопрос"
        required
        rows={2}
        maxLength={POLL_QUESTION_MAX}
        placeholder="Например, «Куда поедем на выездную школу актива?»"
        error={errors["poll.question"]}
        disabled={pollLocked}
        value={form.pollQuestion}
        onChange={(e) => setField("pollQuestion", e.target.value)}
      />

      <div className={styles.group}>
        <span className={styles.groupLabel} id="poll-options-label">
          Варианты ответа *
        </span>
        <ol className={styles.pollOptions} aria-labelledby="poll-options-label">
          {options.map((option, i) => (
            <li key={option.key} className={styles.pollOption}>
              <Input
                id={`poll-option-${option.key}`}
                label={<span className="visually-hidden">Вариант {i + 1}</span>}
                maxLength={POLL_OPTION_MAX}
                placeholder={`Вариант ${i + 1}`}
                disabled={pollLocked}
                aria-invalid={errors["poll.options"] && !option.text.trim() ? true : undefined}
                value={option.text}
                onChange={(e) => setOption(option.key, e.target.value)}
              />
              {!pollLocked && options.length > 2 && (
                <button
                  type="button"
                  className={styles.pollRemove}
                  onClick={() => removeOption(option.key)}
                  aria-label={`Удалить вариант ${i + 1}`}
                >
                  ×
                </button>
              )}
            </li>
          ))}
        </ol>
        {errors["poll.options"] && (
          <p className={styles.groupError} role="alert">
            {errors["poll.options"]}
          </p>
        )}
        {errors.poll && (
          <p className={styles.groupError} role="alert">
            {errors.poll}
          </p>
        )}
        {!pollLocked && options.length < POLL_OPTIONS_MAX && (
          <Button variant="outline" className={styles.pollAdd} leftIcon={<PlusIcon />} onClick={addOption}>
            Добавить вариант
          </Button>
        )}
      </div>

      <Switch
        label="Можно выбрать несколько вариантов"
        description="Иначе - один ответ. Доля варианта считается от числа проголосовавших."
        checked={form.pollMultiple}
        disabled={pollLocked}
        onChange={(value) => setField("pollMultiple", value)}
      />

      <div className={styles.group}>
        <span className={styles.groupLabel} aria-hidden="true">
          Когда студенты видят результаты
        </span>
        {pollLocked ? (
          <p className={styles.groupValue}>{form.pollResultsHidden ? "После завершения" : "Сразу после голоса"}</p>
        ) : (
          <ChipGroup
            label="Когда студенты видят результаты"
            value={form.pollResultsHidden ? "hidden" : "shown"}
            onChange={(value) => setField("pollResultsHidden", value === "hidden")}
            options={[...RESULTS_OPTIONS]}
          />
        )}
      </div>

      <div className={styles.group}>
        <span className={styles.groupLabel} aria-hidden="true">
          Голосование
        </span>
        {pollLocked ? (
          <p className={styles.groupValue}>{form.pollAnonymous ? "Анонимное" : "Открытое"}</p>
        ) : (
          <ChipGroup
            label="Голосование"
            value={form.pollAnonymous ? "anonymous" : "open"}
            onChange={(value) => setField("pollAnonymous", value === "anonymous")}
            options={[...PRIVACY_OPTIONS]}
          />
        )}
        <p className={styles.groupHint}>
          {form.pollAnonymous
            ? "Вы увидите только итоги по вариантам и по курсам. Кто как голосовал - не видно никому."
            : "Вы увидите, кто как голосовал, - в итогах и в отчёте. Студентов предупредим об этом."}
        </p>
      </div>
    </div>
  );
}
