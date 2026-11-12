import { EventProgram, getParticipation, PrizePlaces, type EventDto } from "@/entities/event";
import { InfoIcon } from "@/shared/ui";
import { EventCover } from "./EventCover";
import { EventFacts } from "./EventFacts";
import { MobileRegisterBar } from "./MobileRegisterBar";
import { OrganizerInfo } from "./OrganizerInfo";
import { PollDetails } from "./PollDetails";
import { PointsReward } from "./PointsReward";
import { RegistrationPanel } from "./RegistrationPanel";
import styles from "./EventDetails.module.css";

export interface EventDetailsProps {
  event: EventDto;
  /** Крестик на обложке: закрыть модалку / вернуться к доске */
  onClose?: () => void;
  /** Нажатие «Участвовать» (запись - фича event-register) */
  onParticipate?: (eventId: string) => void;
  /** Запрос записи выполняется */
  participating?: boolean;
  /** Отмена записи (фича event-cancel-registration) */
  onCancel?: (eventId: string) => void;
  cancelling?: boolean;
  /** Ошибка записи или отмены */
  error?: string;
  className?: string;
}

/** Абзацы разделены пустой строкой */
const paragraphs = (text: string) => text.split(/\n\s*\n/).map((p) => p.trim()).filter(Boolean);

/**
 * Подробное описание события - одинаковое в модалке и на отдельной странице.
 * Раскладка по ширине блока (container query, 720px): широкая - описание | запись и организатор,
 * узкая - одна колонка, запись сразу под датой, внизу прилипающая панель с кнопкой.
 */
export function EventDetails({
  event,
  onClose,
  onParticipate,
  participating = false,
  onCancel,
  cancelling = false,
  error,
  className,
}: EventDetailsProps) {
  const participation = getParticipation(event);
  const participate = () => onParticipate?.(event.id);
  const isPoll = event.type === "POLL";

  // Голосование - своя раскладка: главное в ней вопрос
  if (isPoll) {
    return (
      <div className={className}>
        <PollDetails event={event} onClose={onClose} inModal />
      </div>
    );
  }

  return (
    <article className={[styles.root, className].filter(Boolean).join(" ")} aria-labelledby="event-details-title">
      <div className={styles.layout}>
        <EventCover event={event} onClose={onClose} />

        <div className={styles.content}>
          <h2 id="event-details-title" className={styles.title}>
            {event.title}
          </h2>
          <EventFacts event={event} />

          <div className={styles.columns}>
            <div className={styles.main}>
              {/* У голосования пояснение необязательно */}
              {event.description && (
              <section className={styles.section}>
                <h3 className={styles.heading}>{event.tagline || "О мероприятии"}</h3>
                {paragraphs(event.description).map((p) => (
                  <p key={p} className={styles.text}>
                    {p}
                  </p>
                ))}
              </section>
              )}

              {event.program && event.program.length > 0 && (
                <section className={styles.section}>
                  <h3 className={styles.heading}>Программа</h3>
                  <EventProgram items={event.program} />
                </section>
              )}

              {event.prizes.length > 0 && (
                <section className={styles.section}>
                  <h3 className={styles.heading}>
                    {event.places?.some((p) => p.winners.length > 0) ? "Призёры" : "Призы"}
                  </h3>
                  <PrizePlaces prizes={event.prizes} places={event.places} />
                </section>
              )}

              {event.requirements && (
                <section className={styles.section}>
                  <h3 className={styles.heading}>Что нужно знать</h3>
                  {paragraphs(event.requirements).map((p) => (
                    <p key={p} className={styles.text}>
                      {p}
                    </p>
                  ))}
                </section>
              )}
            </div>

            <div className={styles.panel}>
              <RegistrationPanel
                event={event}
                participation={participation}
                pending={participating}
                onParticipate={participate}
                onCancel={onCancel && (() => onCancel(event.id))}
                cancelling={cancelling}
                error={error}
              />
            </div>

            <div className={styles.aside}>
              <OrganizerInfo organizer={event.organizer} />
              {event.points > 0 && <PointsReward points={event.points} />}
            </div>
          </div>
        </div>

        <p className={styles.footnote}>
          <InfoIcon width={16} height={16} />
          Планы изменились? Запись можно отменить до начала - место освободится для другого.
        </p>

        <MobileRegisterBar
          event={event}
          participation={participation}
          pending={participating}
          onParticipate={participate}
        />
      </div>
    </article>
  );
}
