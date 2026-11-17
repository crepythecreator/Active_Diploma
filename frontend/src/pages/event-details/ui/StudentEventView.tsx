import { getParticipation, type EventDto } from "@/entities/event";
import { useCancelRegistration } from "@/features/event-cancel-registration";
import { useEventRegistration } from "@/features/event-register";
import { DownloadReportButton } from "@/features/event-report";
import { EventArticle, MobileRegisterBar, PointsReward, PollDetails, RegistrationPanel } from "@/widgets/event-details";
import { ROUTES } from "@/shared/config";
import { EventPageLayout } from "./EventPageLayout";
import styles from "./EventPage.module.css";

/** Событие глазами студента (и организатора чужого события): справа запись и баллы, на телефоне - панель снизу */
export function StudentEventView({ event, canGenerateReport = false }: { event: EventDto; canGenerateReport?: boolean }) {
  const registration = useEventRegistration();
  const cancellation = useCancelRegistration();
  const participation = getParticipation(event);
  const error =
    (registration.errorEventId === event.id && registration.errorMessage) ||
    (cancellation.errorEventId === event.id && cancellation.errorMessage) ||
    undefined;
  const participate = () => {
    cancellation.resetError();
    registration.register(event.id);
  };

  // Голосование - во всю ширину своей раскладкой: главное в ней вопрос
  if (event.type === "POLL") {
    return (
      <EventPageLayout
        back={{ to: ROUTES.events, label: "Все мероприятия" }}
        eyebrow={`Голосование / ${event.category.name}`}
        article={
          <PollDetails
            event={event}
            asideTop={canGenerateReport ? <DownloadReportButton event={event} fullWidth /> : undefined}
          />
        }
      />
    );
  }

  return (
    <EventPageLayout
      back={{ to: ROUTES.events, label: "Все мероприятия" }}
      eyebrow={`Мероприятия / ${event.category.name}`}
      article={<EventArticle event={event} />}
      aside={
        <>
          {canGenerateReport && (
            <div className={styles.card}>
              <DownloadReportButton event={event} fullWidth />
            </div>
          )}
          <div className={styles.card}>
            <RegistrationPanel
              className={styles.panelInCard}
              event={event}
              participation={participation}
              pending={registration.pendingEventId === event.id}
              onParticipate={participate}
              onCancel={() => {
                registration.resetError();
                cancellation.cancel(event.id);
              }}
              cancelling={cancellation.pendingEventId === event.id}
              error={error}
            />
          </div>
          {event.points > 0 && <PointsReward points={event.points} />}
        </>
      }
      footer={
        <MobileRegisterBar
          event={event}
          participation={participation}
          pending={registration.pendingEventId === event.id}
          onParticipate={participate}
        />
      }
    />
  );
}
