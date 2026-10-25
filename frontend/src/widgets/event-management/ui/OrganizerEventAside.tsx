import type { EventDto } from "@/entities/event";
import { useGetEventParticipantsQuery } from "@/entities/registration";
import { AttendanceNotice } from "./AttendanceNotice";
import { ManageCard } from "./ManageCard";
import { ParticipantsActions } from "./ParticipantsActions";
import { ParticipantsCard } from "./ParticipantsCard";
import { RegistrationCard } from "./RegistrationCard";
import styles from "./EventManagement.module.css";

export interface OrganizerEventAsideProps {
  event: EventDto;
}

/**
 * Правая колонка страницы своего события: управление, регистрация, посещаемость, участники и действия со списком.
 * У черновика — только управление (записи ещё нет).
 */
export function OrganizerEventAside({ event }: OrganizerEventAsideProps) {
  const published = event.status !== "DRAFT";
  const participants = useGetEventParticipantsQuery(event.id, { skip: !published });
  const list = participants.data ?? [];

  return (
    <div className={styles.aside}>
      <ManageCard event={event} />
      {published && (
        <>
          <RegistrationCard event={event} />
          <AttendanceNotice event={event} attended={list.filter((p) => p.status === "ATTENDED").length} total={list.length} />
          <ParticipantsCard
            event={event}
            participants={list}
            isLoading={participants.isLoading}
            isError={participants.isError}
            onRetry={() => participants.refetch()}
          />
          <ParticipantsActions event={event} participants={list} />
        </>
      )}
    </div>
  );
}
