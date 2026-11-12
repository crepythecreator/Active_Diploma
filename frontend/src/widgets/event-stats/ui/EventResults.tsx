import type { EventDto } from "@/entities/event";
import { useGetEventParticipantsQuery } from "@/entities/registration";
import { StudentOrganizersCard } from "@/features/event-student-organizers";
import { WinnersCard } from "@/features/event-winners";
import { Skeleton } from "@/shared/ui";
import { eventStats } from "../lib/eventStats";
import { AttendanceByCourse } from "./AttendanceByCourse";
import { AttendanceChecklist } from "./AttendanceChecklist";
import { GroupsTable } from "./GroupsTable";
import { RegistrationsChart } from "./RegistrationsChart";
import { StatTiles } from "./StatTiles";
import styles from "./EventStats.module.css";

export interface EventResultsProps {
  event: EventDto;
}

/**
 * Итоги завершённого мероприятия для организатора: цифры, как шла запись, явка по курсам и группам,
 * команда организаторов-студентов (для отчёта), справа - отметка посещения списком. Всё считается по списку
 * участников (кэш RTK Query), поэтому отметка сразу меняет цифры и графики. На телефоне отметка - сразу после цифр.
 */
export function EventResults({ event }: EventResultsProps) {
  const participants = useGetEventParticipantsQuery(event.id);
  const list = participants.data ?? [];
  const stats = eventStats(event, list);

  return (
    <div className={styles.root}>
      <div className={styles.layout}>
        <div className={styles.summary}>
          {participants.isLoading ? (
            <Skeleton height={112} radius={16} />
          ) : (
            <StatTiles stats={stats} points={event.points} />
          )}
        </div>
        <div className={styles.side}>
          <AttendanceChecklist
            event={event}
            participants={list}
            isLoading={participants.isLoading}
            isError={participants.isError}
            onRetry={() => participants.refetch()}
          />
        </div>
        <div className={styles.charts}>
          {/* Призёры - сразу под цифрами: их отмечают после отметки посещения */}
          {!participants.isLoading && <WinnersCard event={event} participants={list} />}
          {participants.isLoading ? (
            <>
              <Skeleton height={280} radius={16} />
              <Skeleton height={200} radius={16} />
            </>
          ) : (
            <>
              <RegistrationsChart days={stats.byDay} />
              <AttendanceByCourse rows={stats.byCourse} />
              <GroupsTable rows={stats.byGroup} />
            </>
          )}
          <StudentOrganizersCard eventId={event.id} />
        </div>
      </div>
    </div>
  );
}
