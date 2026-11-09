import { useState } from "react";
import { formatPollWindow, getPollPhase, PollBars, useVoteMutation, type EventDto } from "@/entities/event";
import { selectSessionUser } from "@/entities/session";
import { getErrorMessage } from "@/shared/api";
import { plural, useAppSelector } from "@/shared/lib";
import { Alert, Button, CheckIcon } from "@/shared/ui";
import styles from "./PollVoteCard.module.css";

export interface PollVoteCardProps {
  event: EventDto;
  /**
   * lg - главный блок страницы голосования: крупный вопрос и варианты, без строки сроков и правил
   * (они рядом, в колонке сведений); md - компактно, со сроками и правилами
   */
  size?: "md" | "lg";
  className?: string;
}

/**
 * Голосование: вопрос и варианты (один или несколько), «Проголосовать»; после голоса - результаты полосами
 * (или «итоги - после завершения», если организатор их скрыл) и «Переголосовать» до окончания: варианты
 * снова открываются с прежним выбором, новый голос целиком заменяет старый. Голосуют только студенты,
 * организатор своего голосования видит результаты сразу.
 */
export function PollVoteCard({ event, size = "md", className }: PollVoteCardProps) {
  const large = size === "lg";
  const poll = event.poll!;
  const user = useAppSelector(selectSessionUser);
  const [vote, { isLoading, error, reset }] = useVoteMutation();
  const phase = getPollPhase(event);
  const voted = poll.myOptionIds.length > 0;
  const own = event.organizer.id === user?.id;
  const canVote = phase === "open" && Boolean(user?.roles.includes("STUDENT")) && !own;

  // Переголосование: варианты снова открыты, выбран прежний голос
  const [revoting, setRevoting] = useState(false);
  const [selected, setSelected] = useState<string[]>(poll.myOptionIds);
  const choosing = canVote && (!voted || revoting);

  const toggle = (id: string) => {
    reset();
    setSelected((s) => (poll.multiple ? (s.includes(id) ? s.filter((x) => x !== id) : [...s, id]) : [id]));
  };

  const submit = async () => {
    try {
      await vote({ id: event.id, optionIds: selected }).unwrap();
      setRevoting(false);
    } catch {
      // текст ошибки - из error ниже
    }
  };

  const sameAsBefore =
    voted && selected.length === poll.myOptionIds.length && selected.every((id) => poll.myOptionIds.includes(id));

  return (
    <section className={[styles.card, large && styles.lg, className].filter(Boolean).join(" ")} aria-labelledby="poll-question">
      {large ? (
        <p className={styles.eyebrow}>
          {phase === "closed" ? "Итоги" : choosing ? (poll.multiple ? "Выберите один или несколько вариантов" : "Выберите один вариант") : "Вопрос"}
        </p>
      ) : (
        <p className={styles.window}>{formatPollWindow(event)}</p>
      )}
      <h2 id="poll-question" className={styles.question}>
        {poll.question}
      </h2>
      {!large && (
        <ul className={styles.modes} aria-label="Как устроено голосование">
          <li>{poll.multiple ? "Можно выбрать несколько вариантов" : "Один вариант ответа"}</li>
          <li>{poll.anonymous ? "Анонимно - организатор не видит, кто как голосовал" : "Открытое - организатор увидит ваш выбор"}</li>
          {poll.resultsHidden && <li>Итоги - после завершения</li>}
        </ul>
      )}

      {choosing ? (
        <form
          className={styles.form}
          onSubmit={(e) => {
            e.preventDefault();
            void submit();
          }}
        >
          <fieldset className={styles.options}>
            <legend className="visually-hidden">{poll.multiple ? "Выберите один или несколько вариантов" : "Выберите вариант"}</legend>
            {poll.options.map((option) => {
              const checked = selected.includes(option.id);
              return (
                <label key={option.id} className={[styles.option, checked && styles.checked].filter(Boolean).join(" ")}>
                  <input
                    className={styles.input}
                    type={poll.multiple ? "checkbox" : "radio"}
                    name={`poll-${event.id}`}
                    value={option.id}
                    checked={checked}
                    onChange={() => toggle(option.id)}
                  />
                  <span className={[styles.mark, poll.multiple ? styles.square : styles.round].join(" ")} aria-hidden="true">
                    {checked && <CheckIcon width={12} height={12} />}
                  </span>
                  <span className={styles.optionText}>{option.text}</span>
                </label>
              );
            })}
          </fieldset>

          {error && <Alert>{getErrorMessage(error, {}, "Не удалось проголосовать. Попробуйте ещё раз.")}</Alert>}

          <Button type="submit" fullWidth disabled={selected.length === 0 || isLoading || sameAsBefore}>
            {isLoading ? "Сохраняем…" : revoting ? "Сохранить новый голос" : "Проголосовать"}
          </Button>
          {revoting && (
            <button
              type="button"
              className={styles.textButton}
              onClick={() => {
                reset();
                setSelected(poll.myOptionIds);
                setRevoting(false);
              }}
            >
              Оставить прежний голос
            </button>
          )}
        </form>
      ) : (
        <div className={styles.result}>
          {voted && (
            <p className={styles.done}>
              <CheckIcon width={16} height={16} aria-hidden="true" />
              {phase === "closed" ? "Вы голосовали" : "Ваш голос учтён"}
            </p>
          )}

          {poll.resultsVisible ? (
            <PollBars options={poll.options} voters={poll.votersCount} myOptionIds={poll.myOptionIds} size={size} />
          ) : (
            <>
              {/* Итоги скрыты - видно только, из чего выбирали и свой выбор */}
              <ul className={styles.plainOptions}>
                {poll.options.map((o) => (
                  <li key={o.id} className={poll.myOptionIds.includes(o.id) ? styles.plainMine : undefined}>
                    {o.text}
                    {poll.myOptionIds.includes(o.id) && <span className="visually-hidden"> - ваш выбор</span>}
                  </li>
                ))}
              </ul>
              <p className={styles.note}>
                {phase === "upcoming"
                  ? "Голосовать можно будет, когда голосование начнётся."
                  : poll.resultsHidden
                    ? "Организатор покажет результаты после завершения голосования."
                    : "Результаты видны после голоса."}
              </p>
            </>
          )}

          <p className={styles.total}>
            Проголосовали {poll.votersCount} {plural(poll.votersCount, ["студент", "студента", "студентов"])}
          </p>

          {canVote && voted && (
            <Button
              variant="outline"
              fullWidth
              onClick={() => {
                reset();
                setSelected(poll.myOptionIds);
                setRevoting(true);
              }}
            >
              Переголосовать
            </Button>
          )}
          {phase === "open" && !own && !user?.roles.includes("STUDENT") && (
            <p className={styles.note}>Голосуют студенты.</p>
          )}
        </div>
      )}
    </section>
  );
}
