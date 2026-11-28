import {
  Column,
  CreateDateColumn,
  Entity,
  Index,
  OneToMany,
  OneToOne,
  PrimaryGeneratedColumn,
} from "typeorm";
import type { NotificationSettings } from "../config/notificationTopics";
import { Event } from "./Event";
import { EventRegistration } from "./EventRegistration";
import { EventEditor } from "./EventEditor";
import { Notification } from "./Notification";
import { OrganizerProfile } from "./OrganizerProfile";
import { StudentProfile } from "./StudentProfile";

export enum Role {
  STUDENT = "STUDENT",
  ORGANIZER = "ORGANIZER",
  ADMIN = "ADMIN",
}

/** Кадр фото: центр (доли ширины и высоты исходника) и увеличение (1 - квадрат во всю короткую сторону) */
export interface AvatarCrop {
  cx: number;
  cy: number;
  zoom: number;
}

@Entity("users")
// Логин уникален без учёта регистра («Anya» и «anya» - один логин); по этому же индексу ищет вход.
// Индекс по выражению TypeORM не описывает - создан в миграции, synchronize: false - не трогать при generate
@Index("IDX_users_login_lower", { synchronize: false })
// Поиск людей (админка, команда мероприятия) - ILIKE '%…%' по триграммам pg_trgm (миграция AdminSearchIndexes)
@Index("IDX_users_name_trgm", { synchronize: false })
@Index("IDX_users_name_reversed_trgm", { synchronize: false })
@Index("IDX_users_login_trgm", { synchronize: false })
@Index("IDX_users_email_trgm", { synchronize: false })
// Список пользователей по фамилии: страница берётся из индекса, без сортировки всех
@Index("IDX_users_name_order", ["lastName", "firstName", "id"])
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
  organizerRestricted!: boolean;

  @Column({ type: "boolean", default: false })
  isBlocked!: boolean;

  // Фото профиля: «/uploads/avatars/<uuid>.jpg» (PUT /profile/avatar); null - инициалы
  @Column({ type: "varchar", length: 255, nullable: true })
  avatarUrl!: string | null;

  // Исходник фото (до 1600px) и кадр на нём - чтобы «Изменить» перекадрировало без потери качества
  @Column({ type: "varchar", length: 255, nullable: true })
  avatarOriginalUrl!: string | null;

  @Column({ type: "jsonb", nullable: true })
  avatarCrop!: AvatarCrop | null;

  // Когда дано согласие на обработку персональных данных (галочка при регистрации); null - аккаунт создан до неё
  @Column({ type: "timestamptz", nullable: true })
  personalDataConsentAt!: Date | null;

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

  @OneToMany(() => EventEditor, (editor) => editor.user)
  editableEvents!: EventEditor[];

  @OneToMany(() => EventRegistration, (r) => r.user)
  registrations!: EventRegistration[];

  @OneToMany(() => Notification, (n) => n.user)
  notifications!: Notification[];
}
