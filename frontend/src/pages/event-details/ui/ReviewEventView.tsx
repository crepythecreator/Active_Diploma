import { type EventDto } from "@/entities/event";
import { EventArticle, PollDetails } from "@/widgets/event-details";
import { ROUTES } from "@/shared/config";
import { EventPageLayout } from "./EventPageLayout";
import { ReviewDecisionCard } from "./ReviewDecisionCard";
import styles from "./EventPage.module.css";

/** Полная страница черновика для ответственного с решением по публикации. */
export function ReviewEventView({ event }: { event: EventDto }) {
  return (
    <EventPageLayout
      back={{ to: ROUTES.organizerReviews, label: "К очереди проверки" }}
      eyebrow="Проверка публикации"
      status={<span className={[styles.badge, styles.DRAFT].join(" ")}>На проверке</span>}
      asideFirst
      article={event.type === "POLL" ? <PollDetails event={event} /> : <EventArticle event={event} />}
      aside={<ReviewDecisionCard event={event} />}
    />
  );
}
