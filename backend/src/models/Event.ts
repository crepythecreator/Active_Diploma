import {
  Column,
  CreateDateColumn,
  Entity,
  ManyToOne,
  OneToMany,
  PrimaryGeneratedColumn,
  UpdateDateColumn,
} from "typeorm";
import { EventRegistration } from "./EventRegistration";
import { User } from "./User";

export enum EventStatus {
  DRAFT = "DRAFT", // виден только организатору
  ACTIVE = "ACTIVE", // опубликован, идёт запись
  COMPLETED = "COMPLETED", // завершён, баллы начислены
}

@Entity("events")
export class Event {
  @PrimaryGeneratedColumn("uuid")
  id!: string;

  @Column()
  title!: string;

  @Column("text")
  description!: string;

  @Column({ type: "varchar", nullable: true })
  location!: string | null;

  @Column({ type: "timestamptz" })
  startsAt!: Date;

  @Column({ type: "timestamptz", nullable: true })
  endsAt!: Date | null;

  // Баллы, которые получает студент за посещение
  @Column({ type: "int", default: 0 })
  points!: number;

  // null — без ограничения мест
  @Column({ type: "int", nullable: true })
  capacity!: number | null;

  @Column({ type: "enum", enum: EventStatus, default: EventStatus.DRAFT })
  status!: EventStatus;

  @ManyToOne(() => User, (user) => user.organizedEvents, { onDelete: "CASCADE" })
  organizer!: User;

  @OneToMany(() => EventRegistration, (r) => r.event)
  registrations!: EventRegistration[];

  @CreateDateColumn()
  createdAt!: Date;

  @UpdateDateColumn()
  updatedAt!: Date;
}
