import {
  Column,
  CreateDateColumn,
  Entity,
  Index,
  JoinColumn,
  ManyToOne,
  PrimaryGeneratedColumn,
} from "typeorm";
import { Event } from "./Event";
import { User } from "./User";

export enum NotificationType {
  REGISTRATION_CONFIRMED = "REGISTRATION_CONFIRMED",
  ATTENDANCE_MARKED = "ATTENDANCE_MARKED", // студенту: посещение отмечено, начислены баллы
  EVENT_UPDATED = "EVENT_UPDATED", // изменились детали мероприятия, на которое записан
  EVENT_CANCELED = "EVENT_CANCELED",
  EVENT_COMPLETED = "EVENT_COMPLETED",
  ROLE_CHANGED = "ROLE_CHANGED", // админ выдал/снял права
  ORGANIZER_MESSAGE = "ORGANIZER_MESSAGE", // сообщение организатора всем участникам мероприятия
  PRIZE_AWARDED = "PRIZE_AWARDED", // студенту: организатор отметил его призёром (место и приз)
  REVIEW_REQUESTED = "REVIEW_REQUESTED", // ответственному: новое мероприятие ждёт проверки
  REVIEW_APPROVED = "REVIEW_APPROVED", // организатору: мероприятие одобрено и готово к публикации
  REVIEW_REJECTED = "REVIEW_REJECTED", // организатору: проверка отклонена с комментарием
  PROBLEM_REPORTED = "PROBLEM_REPORTED", // администраторам: сообщение о проблеме
}

// Уведомления только внутри сайта (email/push - не нужны на этом этапе)
@Entity("notifications")
@Index(["user", "createdAt"]) // свои уведомления, новые сверху (колокольчик раз в минуту); «прочитать все» - тоже по user
export class Notification {
  @PrimaryGeneratedColumn("uuid")
  id!: string;

  @Column({ type: "enum", enum: NotificationType })
  type!: NotificationType;

  @Column({ type: "varchar", length: 255 })
  title!: string;

  @Column({ type: "text", nullable: true })
  body!: string | null;

  // Связанное мероприятие, если есть; при удалении мероприятия ссылка обнуляется
  @ManyToOne(() => Event, { nullable: true, onDelete: "SET NULL" })
  @JoinColumn({ name: "eventId" })
  event!: Event | null;

  // Индекс - для удаления мероприятия: SET NULL ищет его уведомления
  @Index()
  @Column({ type: "uuid", nullable: true })
  eventId!: string | null;

  @Column({ type: "boolean", default: false })
  isRead!: boolean;

  @ManyToOne(() => User, (u) => u.notifications, { nullable: false, onDelete: "CASCADE" })
  user!: User;

  @CreateDateColumn({ type: "timestamptz" })
  createdAt!: Date;
}
