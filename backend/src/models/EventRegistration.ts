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
  CANCELED = "CANCELED", // отменил запись
}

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
