import { useState } from "react";
import type { EventParticipantDto } from "@/entities/registration";
import type { AttendanceMark } from "@/features/event-mark-attendance";
import { Avatar, CheckIcon, CloseIcon, Menu, MenuItem, Popover, UserIcon } from "@/shared/ui";
import styles from "./EventManagement.module.css";

export interface ParticipantRowProps {
  participant: EventParticipantDto;
  /** Отметка посещения уже открыта (за 10 минут до начала и позже) */
  attendanceOpen: boolean;
  /** Сохраняется отметка этого участника */
  pending: boolean;
  onAttendance: (status: AttendanceMark) => void;
}

/** Участник: аватар, имя, группа и курс, отметка посещения; «⋯» - пришёл, не пришёл, снять отметку, написать */
export function ParticipantRow({ participant: p, attendanceOpen, pending, onAttendance }: ParticipantRowProps) {
  const [open, setOpen] = useState(false);
  const attended = p.status === "ATTENDED";
  const missed = p.status === "MISSED";
  const name = `${p.firstName} ${p.lastName}`;
  const meta = [p.groupName, p.course && `${p.course} курс`].filter(Boolean).join(" · ");

  const select = (action: () => void) => () => {
    setOpen(false);
    action();
  };

  return (
    <li className={styles.participant}>
      <Avatar firstName={p.firstName} lastName={p.lastName} photoUrl={p.avatarUrl} size={40} />
      <div className={styles.participantBody}>
        <span className={styles.participantName}>{name}</span>
        <span className={styles.participantMeta}>
          {meta && `${meta} · `}
          <span className={attended ? styles.attended : styles.notAttended}>
            {pending ? "Сохраняем…" : attended ? "Пришли" : missed ? "Не пришли" : "Без отметки"}
          </span>
        </span>
      </div>
      <Popover
        open={open}
        onOpenChange={setOpen}
        kind="menu"
        width={240}
        label={`Действия: ${name}`}
        trigger={(props) => (
          <button type="button" className={styles.more} aria-label={`Действия: ${name}`} disabled={pending} {...props}>
            ⋯
          </button>
        )}
      >
        <Menu label={`Действия: ${name}`}>
          {attendanceOpen && !attended && (
            <MenuItem icon={<CheckIcon width={16} height={16} />} onSelect={select(() => onAttendance("ATTENDED"))}>
              Пришли
            </MenuItem>
          )}
          {attendanceOpen && !missed && (
            <MenuItem icon={<CloseIcon width={16} height={16} />} onSelect={select(() => onAttendance("MISSED"))}>
              Не пришли
            </MenuItem>
          )}
          {attendanceOpen && (attended || missed) && (
            <MenuItem onSelect={select(() => onAttendance("REGISTERED"))}>Снять отметку</MenuItem>
          )}
          <MenuItem icon={<UserIcon width={16} height={16} />} onSelect={select(() => (window.location.href = `mailto:${p.email}`))}>
            Написать на почту
          </MenuItem>
        </Menu>
      </Popover>
    </li>
  );
}
