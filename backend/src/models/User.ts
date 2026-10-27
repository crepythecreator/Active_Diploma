import {
  Column,
  CreateDateColumn,
  Entity,
  OneToMany,
  OneToOne,
  PrimaryGeneratedColumn,
} from "typeorm";
import type { NotificationSettings } from "../config/notificationTopics";
import { Event } from "./Event";
import { EventRegistration } from "./EventRegistration";
import { Notification } from "./Notification";
import { OrganizerProfile } from "./OrganizerProfile";
import { StudentProfile } from "./StudentProfile";

export enum Role {
  STUDENT = "STUDENT",
  ORGANIZER = "ORGANIZER",
  ADMIN = "ADMIN",
}

@Entity("users")
export class User {
  @PrimaryGeneratedColumn("uuid")
  id!: string;

  // Хранится в нижнем регистре (нормализуется в сервисе)
  @Column({ type: "varchar", length: 255, unique: true })
  email!: string;

  // Вход по email ИЛИ логину + пароль (2FA - планируется позже)
  @Column({ type: "varchar", length: 64, unique: true })
  login!: string;

  // Не выбирается по умолчанию: при входе запрашивать через addSelect
  @Column({ type: "varchar", select: false })
  passwordHash!: string;

  @Column({ type: "varchar", length: 100 })
  firstName!: string;

  @Column({ type: "varchar", length: 100 })
  lastName!: string;

  // Пользователь может быть студентом, организатором или обоими сразу
  @Column({ type: "enum", enum: Role, array: true, default: [Role.STUDENT] })
  roles!: Role[];

  @Column({ type: "boolean", default: false })
  isBlocked!: boolean;

  // Отключённые разделы уведомлений: { messages: false }; нет ключа - включено (config/notificationTopics.ts)
  @Column({ type: "jsonb", default: {} })
  notificationSettings!: NotificationSettings;

  @CreateDateColumn({ type: "timestamptz" })
  createdAt!: Date;

  @OneToOne(() => StudentProfile, (p) => p.user)
  studentProfile?: StudentProfile | null;

  @OneToOne(() => OrganizerProfile, (p) => p.user)
  organizerProfile?: OrganizerProfile | null;

  @OneToMany(() => Event, (event) => event.organizer)
  organizedEvents!: Event[];

  @OneToMany(() => EventRegistration, (r) => r.user)
  registrations!: EventRegistration[];

  @OneToMany(() => Notification, (n) => n.user)
  notifications!: Notification[];
}
