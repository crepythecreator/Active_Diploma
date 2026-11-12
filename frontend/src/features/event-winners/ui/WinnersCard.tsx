import { useState } from "react";
import { placeLabel, useSetPrizesMutation, useSetWinnersMutation, type EventDto } from "@/entities/event";
import type { EventParticipantDto } from "@/entities/registration";
import { getErrorMessage } from "@/shared/api";
import { Alert, Button, CloseIcon, Input, PlusIcon, Select, TrophyIcon } from "@/shared/ui";
import styles from "./WinnersCard.module.css";

export interface WinnersCardProps {
  event: Pick<EventDto, "id" | "prizes" | "places">;
  /** Участники мероприятия - призёров выбирают из пришедших (ATTENDED) */
  participants: EventParticipantDto[];
}

const PRIZE_MAX = 200;

/**
 * «Призёры» в итогах: по каждому призовому месту - приз и призёры (один или команда), добавить - из пришедших,
 * убрать - крестиком; каждое изменение сохраняется сразу (список целиком). Призы можно задать или поменять прямо
 * здесь, и у завершённого. Всё это попадает в отчёт, колонка «Достижения».
 */
export function WinnersCard({ event, participants }: WinnersCardProps) {
  const [setWinners, winnersState] = useSetWinnersMutation();
  const [editingPrizes, setEditingPrizes] = useState(false);
  const places = event.places ?? [];
  const hasPrizes = event.prizes.length > 0;

  const attended = participants
    .filter((p) => p.status === "ATTENDED")
    .sort((a, b) => `${a.lastName} ${a.firstName}`.localeCompare(`${b.lastName} ${b.firstName}`, "ru"));
  const assigned = new Map(places.flatMap((p) => p.winners.map((w) => [w.userId, p.place] as const)));

  const save = (next: Map<string, number>) => {
    winnersState.reset();
    void setWinners({ id: event.id, winners: [...next].map(([userId, place]) => ({ userId, place })) });
  };
  const add = (userId: string, place: number) => save(new Map(assigned).set(userId, place));
  const remove = (userId: string) => {
    const next = new Map(assigned);
    next.delete(userId);
    save(next);
  };

  return (
    <section className={styles.card} aria-labelledby="winners-title">
      <div className={styles.head}>
        <h2 id="winners-title" className={styles.title}>
          Призёры
        </h2>
        {hasPrizes && !editingPrizes && (
          <button type="button" className={styles.link} onClick={() => setEditingPrizes(true)}>
            Изменить призы
          </button>
        )}
      </div>

      {editingPrizes || !hasPrizes ? (
        <PrizesEditor
          eventId={event.id}
          prizes={event.prizes}
          onDone={() => setEditingPrizes(false)}
          canCancel={hasPrizes}
        />
      ) : (
        <>
          <p className={styles.note}>Попадут в отчёт, колонка «Достижения». Призёрам придёт уведомление.</p>
          {attended.length === 0 && <Alert variant="info">Сначала отметьте, кто пришёл: призёров выбирают из пришедших.</Alert>}
          <ol className={styles.places}>
            {places.map((p) => {
              const free = attended.filter((a) => !assigned.has(a.userId));
              return (
                <li key={p.place} className={[styles.place, styles[`place${p.place}`]].join(" ")}>
                  <div className={styles.placeHead}>
                    <span className={styles.medal} aria-hidden="true">
                      {p.place}
                    </span>
                    <div className={styles.placeText}>
                      <span className={styles.placeLabel}>{placeLabel(p.place)}</span>
                      <span className={styles.prize}>{p.prize}</span>
                    </div>
                  </div>

                  {p.winners.length > 0 && (
                    <ul className={styles.winners} aria-label={`Призёры: ${placeLabel(p.place)}`}>
                      {p.winners.map((w) => (
                        <li key={w.userId} className={styles.winner}>
                          <TrophyIcon width={14} height={14} aria-hidden="true" />
                          <span>
                            {w.lastName} {w.firstName}
                            {w.groupName && <span className={styles.group}> · {w.groupName}</span>}
                          </span>
                          <button
                            type="button"
                            className={styles.remove}
                            onClick={() => remove(w.userId)}
                            disabled={winnersState.isLoading}
                            aria-label={`Убрать ${w.lastName} ${w.firstName} с ${p.place} места`}
                          >
                            <CloseIcon width={12} height={12} />
                          </button>
                        </li>
                      ))}
                    </ul>
                  )}

                  {free.length > 0 && (
                    <Select
                      id={`winner-add-${p.place}`}
                      label={<span className="visually-hidden">Добавить призёра: {placeLabel(p.place)}</span>}
                      placeholder={p.winners.length > 0 ? "Добавить ещё (команда)" : "Выбрать призёра"}
                      options={free.map((a) => ({
                        value: a.userId,
                        label: `${a.lastName} ${a.firstName}${a.groupName ? ` · ${a.groupName}` : ""}`,
                      }))}
                      value=""
                      disabled={winnersState.isLoading}
                      onChange={(e) => e.target.value && add(e.target.value, p.place)}
                    />
                  )}
                </li>
              );
            })}
          </ol>
          {winnersState.isError && <Alert>{getErrorMessage(winnersState.error, {}, "Не удалось сохранить призёров")}</Alert>}
        </>
      )}
    </section>
  );
}

/** Призы за места (1 - обязательно, 2 и 3 - по желанию): ввод и сохранение одной кнопкой */
function PrizesEditor({
  eventId,
  prizes: initial,
  onDone,
  canCancel,
}: {
  eventId: string;
  prizes: string[];
  onDone: () => void;
  canCancel: boolean;
}) {
  const [setPrizes, state] = useSetPrizesMutation();
  const [prizes, setLocal] = useState<string[]>(initial.length > 0 ? initial : [""]);
  const [tried, setTried] = useState(false);
  const invalid = prizes.some((p) => !p.trim());

  const submit = async () => {
    setTried(true);
    if (invalid) return;
    try {
      await setPrizes({ id: eventId, prizes: prizes.map((p) => p.trim()) }).unwrap();
      onDone();
    } catch {
      // текст ошибки - ниже
    }
  };

  return (
    <div className={styles.editor}>
      {!canCancel && <p className={styles.note}>Призов пока нет. Задайте приз за 1 место, по желанию - за 2 и 3.</p>}
      {prizes.map((prize, i) => (
        <div key={i} className={styles.prizeRow}>
          <Input
            id={`prize-edit-${i}`}
            label={`Приз за ${i + 1} место`}
            required
            maxLength={PRIZE_MAX}
            error={tried && !prize.trim() ? "Опишите приз или уберите это место" : undefined}
            value={prize}
            onChange={(e) => setLocal(prizes.map((p, j) => (j === i ? e.target.value : p)))}
          />
          {i > 0 && i === prizes.length - 1 && (
            <button
              type="button"
              className={styles.removePrize}
              onClick={() => setLocal(prizes.slice(0, -1))}
              aria-label={`Убрать приз за ${i + 1} место`}
            >
              <CloseIcon width={14} height={14} />
            </button>
          )}
        </div>
      ))}
      {prizes.length < 3 && (
        <Button variant="outline" className={styles.addPlace} leftIcon={<PlusIcon />} onClick={() => setLocal([...prizes, ""])}>
          Приз за {prizes.length + 1} место
        </Button>
      )}
      {state.isError && <Alert>{getErrorMessage(state.error, {}, "Не удалось сохранить призы")}</Alert>}
      <div className={styles.actions}>
        {canCancel && (
          <Button variant="text" onClick={onDone} disabled={state.isLoading}>
            Отмена
          </Button>
        )}
        <Button onClick={submit} disabled={state.isLoading}>
          {state.isLoading ? "Сохраняем…" : "Сохранить призы"}
        </Button>
      </div>
    </div>
  );
}
