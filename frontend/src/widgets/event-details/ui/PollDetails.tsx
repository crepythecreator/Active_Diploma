import type { ReactNode } from "react";
import { formatPollTimeLeft, getPollPhase, pollElapsed, type EventDto, type PollPhase } from "@/entities/event";
import { PollVoteCard } from "@/features/poll-vote";
import { formatDayMonthLong, formatDayMonthTime, plural } from "@/shared/lib";
import { CheckCircleIcon, CloseIcon, EyeIcon, EyeOffIcon, LockIcon, RefreshIcon, Tag, UserIcon } from "@/shared/ui";
import styles from "./PollDetails.module.css";

export interface PollDetailsProps {
  event: EventDto;
  /** Крестик в шапке (модалка) */
  onClose?: () => void;
  /** Модалка: шапка во всю ширину окна, заголовок - h2 */
  inModal?: boolean;
  /** Над сведениями справа - например, управление голосованием у организатора */
  asideTop?: ReactNode;
}

const PHASE_LABEL: Record<PollPhase, string> = { open: "Идёт голосование", upcoming: "Скоро начнётся", closed: "Завершено" };

/** Абзацы разделены пустой строкой */
const paragraphs = (text: string) => text.split(/\n\s*\n/).map((p) => p.trim()).filter(Boolean);

/**
 * Голосование целиком - на странице и в модалке с доски. Главное - вопрос: крупный блок с вариантами
 * (голос, результаты, «Переголосовать»). Шапка - название, пояснение и цифры (голоса, варианты, сколько
 * осталось); справа (на узком - ниже) - сроки с полосой времени, как устроено голосование и организатор.
 * Раскладка - по ширине самого блока (container poll-details, две колонки от 820px).
 */
export function PollDetails({ event, onClose, inModal = false, asideTop }: PollDetailsProps) {
  const poll = event.poll!;
  const phase = getPollPhase(event);
  const Title = inModal ? "h2" : "h1";
  const elapsed = Math.round(pollElapsed(event) * 100);
  const organizer = event.organizer;

  const rules: { icon: ReactNode; text: string }[] = [
    {
      icon: <CheckCircleIcon />,
      text: poll.multiple ? "Можно выбрать несколько вариантов" : "Один вариант ответа",
    },
    {
      icon: poll.anonymous ? <LockIcon /> : <UserIcon />,
      text: poll.anonymous ? "Анонимно: организатор не видит, кто как голосовал" : "Открыто: организатор увидит ваш выбор",
    },
    {
      icon: poll.resultsHidden ? <EyeOffIcon /> : <EyeIcon />,
      text: poll.resultsHidden ? "Итоги появятся после завершения" : "Результаты видны сразу после голоса",
    },
    // У завершённого переголосовать уже нельзя - пункт не нужен
    ...(phase === "closed" ? [] : [{ icon: <RefreshIcon />, text: "Переголосовать можно до окончания" }]),
  ];

  return (
    <article className={[styles.root, inModal && styles.inModal].filter(Boolean).join(" ")} aria-labelledby="poll-title">
      <header className={[styles.hero, event.coverUrl && styles.withCover].filter(Boolean).join(" ")}>
        {event.coverUrl && <img className={styles.heroImage} src={event.coverUrl} alt="" />}
        <div className={styles.heroBody}>
          <div className={styles.tags}>
            <Tag variant="light">{event.category.name}</Tag>
            <span className={[styles.phase, styles[phase]].join(" ")}>{PHASE_LABEL[phase]}</span>
          </div>
          <Title id="poll-title" className={styles.title}>
            {event.title}
          </Title>
          {event.description && (
            <div className={styles.lead}>
              {event.tagline && <p className={styles.tagline}>{event.tagline}</p>}
              {paragraphs(event.description).map((p) => (
                <p key={p}>{p}</p>
              ))}
            </div>
          )}
          <ul className={styles.stats}>
            <li>
              <span className={styles.statValue}>{poll.votersCount}</span>
              <span className={styles.statLabel}>{plural(poll.votersCount, ["голос", "голоса", "голосов"])}</span>
            </li>
            <li>
              <span className={styles.statValue}>{poll.options.length}</span>
              <span className={styles.statLabel}>{plural(poll.options.length, ["вариант", "варианта", "вариантов"])}</span>
            </li>
            <li>
              <span className={styles.statValue}>{phase === "closed" ? formatDayMonthLong(event.endsAt) : formatPollTimeLeft(event).replace(/^До (окончания|начала) /, "")}</span>
              <span className={styles.statLabel}>
                {phase === "closed" ? "завершено" : phase === "upcoming" ? "до начала" : "до окончания"}
              </span>
            </li>
          </ul>
        </div>
        {onClose && (
          <button type="button" className={styles.close} onClick={onClose} aria-label="Закрыть">
            <CloseIcon />
          </button>
        )}
      </header>

      <div className={styles.layout}>
        <div className={styles.main}>
          <PollVoteCard event={event} size="lg" />
        </div>

        <aside className={styles.aside} aria-label="О голосовании">
          {asideTop}

          <section className={styles.card} aria-labelledby="poll-period">
            <h2 id="poll-period" className={styles.cardTitle}>
              Сроки
            </h2>
            <div
              className={styles.progress}
              role="progressbar"
              aria-label="Прошло времени голосования"
              aria-valuenow={elapsed}
              aria-valuemin={0}
              aria-valuemax={100}
            >
              <div className={styles.progressFill} style={{ width: `${elapsed}%` }} />
            </div>
            <dl className={styles.period}>
              <div>
                <dt>Начало</dt>
                <dd>{formatDayMonthTime(event.startsAt)}</dd>
              </div>
              <div>
                <dt>Окончание</dt>
                <dd>{formatDayMonthTime(event.endsAt)}</dd>
              </div>
            </dl>
            <p className={styles.muted}>{formatPollTimeLeft(event)}</p>
          </section>

          <section className={styles.card} aria-labelledby="poll-rules">
            <h2 id="poll-rules" className={styles.cardTitle}>
              Как устроено
            </h2>
            <ul className={styles.rules}>
              {rules.map((r) => (
                <li key={r.text}>
                  <span className={styles.ruleIcon} aria-hidden="true">
                    {r.icon}
                  </span>
                  {r.text}
                </li>
              ))}
            </ul>
          </section>

          <section className={styles.card} aria-labelledby="poll-organizer">
            <h2 id="poll-organizer" className={styles.cardTitle}>
              Организатор
            </h2>
            <p className={styles.organizerName}>{organizer.department || `${organizer.firstName} ${organizer.lastName}`}</p>
            <p className={styles.muted}>
              Ответственный: {organizer.firstName} {organizer.lastName}
            </p>
            {organizer.email && (
              <a className={styles.email} href={`mailto:${organizer.email}`}>
                {organizer.email}
              </a>
            )}
          </section>
        </aside>
      </div>
    </article>
  );
}
