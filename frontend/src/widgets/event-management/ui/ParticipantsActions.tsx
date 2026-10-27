import { useState } from "react";
import type { EventDto } from "@/entities/event";
import type { EventParticipantDto } from "@/entities/registration";
import { NotifyParticipantsDialog } from "@/features/event-notify-participants";
import { downloadFile } from "@/shared/lib";
import { ArrowDownIcon, Button } from "@/shared/ui";
import { participantsCsv } from "../lib/participantsCsv";
import styles from "./EventManagement.module.css";

export interface ParticipantsActionsProps {
  event: Pick<EventDto, "id" | "title">;
  participants: EventParticipantDto[];
}

/** «Скачать список» (CSV для Excel) и «Написать всем» - уведомление на сайте каждому участнику */
export function ParticipantsActions({ event, participants }: ParticipantsActionsProps) {
  const empty = participants.length === 0;
  const [writing, setWriting] = useState(false);

  return (
    <div className={styles.listActions}>
      <Button
        variant="white"
        rightIcon={<ArrowDownIcon />}
        disabled={empty}
        onClick={() => downloadFile(participantsCsv(participants), `Участники - ${event.title}.csv`, "text/csv;charset=utf-8")}
      >
        Скачать список
      </Button>
      <Button variant="white" disabled={empty} onClick={() => setWriting(true)}>
        Написать всем
      </Button>
      <NotifyParticipantsDialog
        open={writing}
        onClose={() => setWriting(false)}
        eventId={event.id}
        recipients={participants.length}
      />
    </div>
  );
}
