import {
  Column,
  CreateDateColumn,
  Entity,
  ManyToOne,
  PrimaryGeneratedColumn,
  Unique,
} from "typeorm";
import { Event } from "./Event";
import { User } from "./User";

export enum RegistrationStatus {
  REGISTERED = "REGISTERED", // записан
  ATTENDED = "ATTENDED", // посетил (организатор отметил)
  MISSED = "MISSED", // не пришёл (организатор отметил отсутствие) — место занимал, баллов нет
  CANCELED = "CANCELED", // отменил запись
}

/** Заняли место: записан, пришёл или отмечено отсутствие (отменившие — нет) */
export const OCCUPYING_STATUSES = [RegistrationStatus.REGISTERED, RegistrationStatus.ATTENDED, RegistrationStatus.MISSED];

/** Статусы, которые ставит отметка посещения: пришёл, не пришёл или «без отметки» (снять) */
export type AttendanceStatus = RegistrationStatus.ATTENDED | RegistrationStatus.MISSED | RegistrationStatus.REGISTERED;

// Одна запись на пару студент × мероприятие; повторная запись после отмены
// переводит существующую строку обратно в REGISTERED, а не создаёт новую
@Entity("event_registrations")
@Unique(["user", "event"])
export class EventRegistration {
  @PrimaryGeneratedColumn("uuid")
  id!: string;

  @Column({ type: "enum", enum: RegistrationStatus, default: RegistrationStatus.REGISTERED })
  status!: RegistrationStatus;

  @ManyToOne(() => User, (u) => u.registrations, { nullable: false, onDelete: "CASCADE" })
  user!: User;

  @ManyToOne(() => Event, (e) => e.registrations, { nullable: false, onDelete: "CASCADE" })
  event!: Event;

  @CreateDateColumn({ type: "timestamptz" })
  createdAt!: Date;
}
