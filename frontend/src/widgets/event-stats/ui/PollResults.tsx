import { useState } from "react";
import { PollBars, useGetPollResultsQuery, votePercent, type EventDto, type PollResultsDto } from "@/entities/event";
import { formatDayMonthTime, plural } from "@/shared/lib";
import { Alert, ArrowDownIcon, Input, Skeleton } from "@/shared/ui";
import styles from "./EventStats.module.css";

export interface PollResultsProps {
  event: EventDto;
}

const PREVIEW = 8;

/**
 * Итоги голосования для организатора: цифры, результаты по вариантам, по курсам и - у открытого - кто как
 * голосовал (поиск по имени и группе). У анонимного поимённого списка нет и на сервере. Отчёт .xlsx - в шапке.
 */
export function PollResults({ event }: PollResultsProps) {
  const { data, isLoading, isError, refetch } = useGetPollResultsQuery(event.id);
  const anonymous = event.poll?.anonymous ?? true;

  if (isLoading) {
    return (
      <div className={styles.root}>
        <div className={styles.charts}>
          <Skeleton height={112} radius={16} />
          <Skeleton height={280} radius={16} />
        </div>
      </div>
    );
  }
  if (isError || !data) {
    return (
      <Alert>
        Не удалось загрузить итоги.{" "}
        <button type="button" className={styles.textLink} onClick={() => refetch()}>
          Повторить
        </button>
      </Alert>
    );
  }

  return (
    <div className={styles.root}>
      <div className={styles.layout}>
        <div className={styles.summary}>
          <PollTiles results={data} event={event} />
        </div>
        <div className={styles.side}>
          {data.voters ? (
            <VotersCard results={data} />
          ) : (
            <section className={styles.card} aria-labelledby="voters-title">
              <h2 id="voters-title" className={styles.cardTitle}>
                Кто как голосовал
              </h2>
              <p className={styles.empty}>
                {anonymous ? "Голосование анонимное - видны только итоги по вариантам и по курсам." : "Голосов пока нет."}
              </p>
            </section>
          )}
        </div>
        <div className={styles.charts}>
          <section className={styles.card} aria-labelledby="poll-results-title">
            <div className={styles.cardHead}>
              <h2 id="poll-results-title" className={styles.cardTitle}>
                {event.poll?.question}
              </h2>
              <span className={styles.caption}>
                {event.poll?.multiple ? "несколько ответов · доля от проголосовавших" : "один ответ"}
              </span>
            </div>
            {data.votersCount === 0 ? (
              <p className={styles.empty}>Никто не проголосовал.</p>
            ) : (
              <PollBars options={data.options} voters={data.votersCount} />
            )}
          </section>
          <ByCourseTable results={data} />
        </div>
      </div>
    </div>
  );
}

function PollTiles({ results, event }: { results: PollResultsDto; event: EventDto }) {
  const max = Math.max(0, ...results.options.map((o) => o.votes));
  const leaders = max > 0 ? results.options.filter((o) => o.votes === max) : [];
  const busiestDay = results.byDay.reduce<PollResultsDto["byDay"][number] | null>(
    (best, d) => (!best || d.voters > best.voters ? d : best),
    null,
  );
  const tiles = [
    {
      label: "Проголосовали",
      value: String(results.votersCount),
      note: plural(results.votersCount, ["студент", "студента", "студентов"]),
    },
    {
      label: leaders.length > 1 ? "Лидеры" : "Лидер",
      value: leaders.length ? `${votePercent(max, results.votersCount)}%` : "-",
      note: leaders.length ? leaders.map((l) => l.text).join(", ") : "голосов нет",
    },
    {
      label: "Вариантов",
      value: String(results.options.length),
      note: event.poll?.multiple ? "можно было выбрать несколько" : "один ответ",
    },
    {
      label: "Самый активный день",
      value: busiestDay ? String(busiestDay.voters) : "-",
      note: busiestDay ? new Date(busiestDay.day).toLocaleDateString("ru-RU", { day: "numeric", month: "long" }) : "голосов нет",
    },
  ];
  return (
    <ul className={[styles.tiles, styles.tilesFour].join(" ")} aria-label="Итоги в цифрах">
      {tiles.map((t) => (
        <li key={t.label} className={styles.tile}>
          <span className={styles.tileLabel}>{t.label}</span>
          <span className={styles.tileValue}>{t.value}</span>
          <span className={styles.tileNote}>{t.note}</span>
        </li>
      ))}
    </ul>
  );
}

/** По курсам: проголосовали и доля каждого варианта внутри курса; широкая таблица прокручивается по горизонтали */
function ByCourseTable({ results }: { results: PollResultsDto }) {
  return (
    <section className={styles.card} aria-labelledby="poll-by-course-title">
      <div className={styles.cardHead}>
        <h2 id="poll-by-course-title" className={styles.cardTitle}>
          По курсам
        </h2>
        <span className={styles.caption}>доля голосов внутри курса</span>
      </div>
      {results.byCourse.length === 0 ? (
        <p className={styles.empty}>Голосов пока нет.</p>
      ) : (
        <div className={styles.tableScroll}>
          <table className={styles.table}>
            <thead>
              <tr>
                <th scope="col">Курс</th>
                <th scope="col">Голосов</th>
                {results.options.map((o) => (
                  <th key={o.id} scope="col">
                    {o.text}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {results.byCourse.map((r) => (
                <tr key={r.course}>
                  <th scope="row">{r.course} курс</th>
                  <td>{r.voters}</td>
                  {results.options.map((o) => (
                    <td key={o.id}>{votePercent(r.votes[o.id] ?? 0, r.voters)}%</td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </section>
  );
}

/** Открытое голосование: кто за что голосовал, с поиском; на узком - первые 8 и «Показать всех» */
function VotersCard({ results }: { results: PollResultsDto }) {
  const [query, setQuery] = useState("");
  const [expanded, setExpanded] = useState(false);
  const voters = results.voters ?? [];
  const textOf = new Map(results.options.map((o) => [o.id, o.text]));
  const q = query.trim().toLowerCase();
  const found = q
    ? voters.filter((v) => `${v.lastName} ${v.firstName} ${v.lastName} ${v.groupName ?? ""}`.toLowerCase().includes(q))
    : voters;
  const shown = expanded || q ? found : found.slice(0, PREVIEW);

  return (
    <section className={styles.card} aria-labelledby="voters-title">
      <div className={styles.cardHead}>
        <h2 id="voters-title" className={styles.cardTitle}>
          Кто как голосовал
        </h2>
        <span className={styles.caption}>{voters.length} в списке</span>
      </div>
      {voters.length === 0 ? (
        <p className={styles.empty}>Голосов пока нет.</p>
      ) : (
        <>
          {voters.length > PREVIEW && (
            <Input
              id="voters-search"
              label={<span className="visually-hidden">Поиск по имени или группе</span>}
              placeholder="Имя или группа"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
            />
          )}
          <ul className={styles.voters}>
            {shown.map((v) => (
              <li key={v.userId} className={styles.voter}>
                <span className={styles.voterName}>
                  {v.lastName} {v.firstName}
                  {v.groupName && <span className={styles.caption}> · {v.groupName}</span>}
                </span>
                <span className={styles.voterChoice}>{v.optionIds.map((id) => textOf.get(id)).filter(Boolean).join(", ")}</span>
                <span className={styles.caption}>{formatDayMonthTime(v.votedAt)}</span>
              </li>
            ))}
          </ul>
          {q && found.length === 0 && <p className={styles.empty}>Никого не нашли.</p>}
          {!q && found.length > PREVIEW && (
            <button type="button" className={styles.textLink} onClick={() => setExpanded((e) => !e)}>
              {expanded ? "Свернуть" : `Показать всех · ${found.length}`}
              <ArrowDownIcon className={expanded ? styles.flipped : undefined} />
            </button>
          )}
        </>
      )}
    </section>
  );
}
