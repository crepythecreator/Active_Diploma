import {
  Check,
  Column,
  CreateDateColumn,
  Entity,
  Index,
  ManyToOne,
  PrimaryGeneratedColumn,
  Unique,
} from "typeorm";
import { Event } from "./Event";
import { User } from "./User";

export enum RegistrationStatus {
  REGISTERED = "REGISTERED", // записан
  ATTENDED = "ATTENDED", // посетил (организатор отметил)
  MISSED = "MISSED", // не пришёл (организатор отметил отсутствие) - место занимал, баллов нет
  CANCELED = "CANCELED", // отменил запись
}

/** Заняли место: записан, пришёл или отмечено отсутствие (отменившие - нет) */
export const OCCUPYING_STATUSES = [RegistrationStatus.REGISTERED, RegistrationStatus.ATTENDED, RegistrationStatus.MISSED];

/** Статусы, которые ставит отметка посещения: пришёл, не пришёл или «без отметки» (снять) */
export type AttendanceStatus = RegistrationStatus.ATTENDED | RegistrationStatus.MISSED | RegistrationStatus.REGISTERED;

// Одна запись на пару студент × мероприятие; повторная запись после отмены
// переводит существующую строку обратно в REGISTERED, а не создаёт новую
@Entity("event_registrations")
@Unique(["user", "event"]) // и записи студента (userId - первая колонка)
@Index(["event", "status"]) // места, участники, отчёт и статистика по мероприятию
@Check(`"pointsAwarded" >= 0`)
export class EventRegistration {
  @PrimaryGeneratedColumn("uuid")
  id!: string;

  @Column({ type: "enum", enum: RegistrationStatus, default: RegistrationStatus.REGISTERED })
  status!: RegistrationStatus;

  // Сколько баллов начислено за эту запись (0, пока не ATTENDED). Снятие отметки вычитает ровно его, а не текущие
  // Event.points: организатор может поменять баллы опубликованного мероприятия уже после отметки
  @Column({ type: "int", default: 0 })
  pointsAwarded!: number;

  @ManyToOne(() => User, (u) => u.registrations, { nullable: false, onDelete: "CASCADE" })
  user!: User;

  @ManyToOne(() => Event, (e) => e.registrations, { nullable: false, onDelete: "CASCADE" })
  event!: Event;

  @CreateDateColumn({ type: "timestamptz" })
  createdAt!: Date;
}
