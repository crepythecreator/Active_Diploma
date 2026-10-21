import { Column, CreateDateColumn, Entity, ManyToOne, PrimaryGeneratedColumn } from "typeorm";
import { User } from "./User";

export enum NotificationType {
  REGISTRATION_CONFIRMED = "REGISTRATION_CONFIRMED",
  ATTENDANCE_MARKED = "ATTENDANCE_MARKED", // студенту: посещение отмечено, начислены баллы
  EVENT_UPDATED = "EVENT_UPDATED", // изменились детали мероприятия, на которое записан
  EVENT_CANCELED = "EVENT_CANCELED",
  EVENT_COMPLETED = "EVENT_COMPLETED",
  ROLE_CHANGED = "ROLE_CHANGED", // админ выдал/снял права
}

// Уведомления только внутри сайта (email/push — не нужны на этом этапе)
@Entity("notifications")
export class Notification {
  @PrimaryGeneratedColumn("uuid")
  id!: string;

  @Column({ type: "enum", enum: NotificationType })
  type!: NotificationType;

  @Column()
  title!: string;

  @Column({ type: "text", nullable: true })
  body!: string | null;

  // id связанного мероприятия, если есть
  @Column({ type: "varchar", nullable: true })
  eventId!: string | null;

  @Column({ default: false })
  isRead!: boolean;

  @ManyToOne(() => User, { onDelete: "CASCADE" })
  user!: User;

  @CreateDateColumn()
  createdAt!: Date;
}
