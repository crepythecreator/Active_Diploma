import { attendanceOpensAt, type EventDto } from "@/entities/event";
import { formatDayMonthLong, plural } from "@/shared/lib";
import styles from "./EventManagement.module.css";

export interface AttendanceNoticeProps {
  event: Pick<EventDto, "startsAt" | "points">;
  attended: number;
  total: number;
}

const hhmm = (d: Date) => d.toLocaleTimeString("ru-RU", { hour: "2-digit", minute: "2-digit" });

/** «Посещаемость · 0 из 72»: когда откроется отметка и сколько баллов получат студенты */
export function AttendanceNotice({ event, attended, total }: AttendanceNoticeProps) {
  const opensAt = attendanceOpensAt(event.startsAt);
  const reward =
    event.points > 0
      ? `студентам начислится +${event.points} ${plural(event.points, ["балл", "балла", "баллов"])} актива`
      : "участие попадёт в историю студентов";

  return (
    <section className={styles.notice} aria-label="Посещаемость">
      <p className={styles.noticeTitle}>
        Посещаемость · {attended} из {total}
      </p>
      <p className={styles.noticeText}>
        {opensAt > new Date()
          ? `Отметка откроется ${formatDayMonthLong(opensAt)} в ${hhmm(opensAt)}. После подтверждения участия ${reward}.`
          : `Отмечайте пришедших в списке участников — меню «⋯» у каждого. После отметки ${reward}.`}
      </p>
    </section>
  );
}
