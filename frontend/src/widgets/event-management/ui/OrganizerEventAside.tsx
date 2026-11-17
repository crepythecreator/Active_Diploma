import type { EventDto } from "@/entities/event";
import { useGetEventParticipantsQuery } from "@/entities/registration";
import { StudentOrganizersCard } from "@/features/event-student-organizers";
import { EventEditorsCard } from "@/features/event-editors";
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
 * У черновика - только управление (записи ещё нет). Команда организаторов-студентов - до завершения
 * (у завершённого она во вкладке «Итоги», рядом с отчётом).
 */
export function OrganizerEventAside({ event }: OrganizerEventAsideProps) {
  const published = event.status !== "DRAFT";
  const participants = useGetEventParticipantsQuery(event.id, { skip: !published });
  const list = participants.data ?? [];

  return (
    <div className={styles.aside}>
      <ManageCard event={event} />
      <EventEditorsCard eventId={event.id} owner={event.organizer} isOwner={event.isOwner} />
      {event.status !== "COMPLETED" && <StudentOrganizersCard eventId={event.id} />}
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
