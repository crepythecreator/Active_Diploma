import {
  Check,
  Column,
  CreateDateColumn,
  Entity,
  Index,
  ManyToOne,
  OneToMany,
  PrimaryGeneratedColumn,
  UpdateDateColumn,
} from "typeorm";
import { Category } from "./Category";
import { EventRegistration } from "./EventRegistration";
import { EventEditor } from "./EventEditor";
import { EventStudentOrganizer } from "./EventStudentOrganizer";
import { EventWinner } from "./EventWinner";
import { PollVote } from "./PollVote";
import { User } from "./User";

export enum EventStatus {
  DRAFT = "DRAFT", // виден только организатору
  ACTIVE = "ACTIVE", // опубликован, идёт запись
  COMPLETED = "COMPLETED", // завершён автоматически по endsAt (см. services/scheduler)
}

/** Состояние обязательной проверки черновика ответственным за направление. */
export enum EventReviewStatus {
  NOT_SUBMITTED = "NOT_SUBMITTED",
  PENDING = "PENDING",
  APPROVED = "APPROVED",
  REJECTED = "REJECTED",
}

/** Пункт программы; время - «16:00» */
export interface EventProgramItem {
  start: string;
  end: string;
  title: string;
  description?: string | null;
  /** Ведущий: «Елена Волкова» */
  host?: string | null;
}

/** Тип встречи - для подписи на обложке («Практикум · 3 часа»); необязателен */
export enum EventKind {
  LECTURE = "LECTURE",
  WORKSHOP = "WORKSHOP",
  PRACTICUM = "PRACTICUM",
  MASTERCLASS = "MASTERCLASS",
  MEETING = "MEETING",
  COMPETITION = "COMPETITION",
  HACKATHON = "HACKATHON",
  EXCURSION = "EXCURSION",
  CAMPAIGN = "CAMPAIGN",
  FESTIVAL = "FESTIVAL",
}

/** Мероприятие с записью и посещением или голосование (один вопрос с вариантами, голосуют студенты) */
export enum EventType {
  EVENT = "EVENT",
  POLL = "POLL",
}

/** Вариант ответа; id выдаёт сервер (новым вариантам - при сохранении) */
export interface PollOption {
  id: string;
  text: string;
}

/**
 * Настройки голосования (только у POLL). У черновика могут быть пустыми, полноту проверяет публикация.
 * После первого голоса не меняются (иначе голоса перестанут соответствовать вариантам).
 */
export interface PollSettings {
  question: string;
  options: PollOption[];
  /** Можно выбрать несколько вариантов */
  multiple: boolean;
  /** Организатор не видит, кто за что голосовал */
  anonymous: boolean;
  /** Результаты скрыты от студентов до завершения; false - видны сразу после своего голоса */
  resultsHidden: boolean;
}

export enum EventFormat {
  OFFLINE = "OFFLINE",
  ONLINE = "ONLINE",
  HYBRID = "HYBRID",
}

@Entity("events")
@Index(["status", "startsAt"]) // доска: ACTIVE, сортировка по дате
@Index(["status", "endsAt"]) // планировщик: ACTIVE с прошедшим endsAt
@Check(`"endsAt" > "startsAt"`)
@Check(`"points" >= 0`)
@Check(`"price" >= 0`)
@Check(`"registrationDeadline" IS NULL OR "registrationDeadline" <= "startsAt"`)
@Check(`"capacity" IS NULL OR "capacity" > 0`)
// Черновик можно сохранить без дат; опубликованное мероприятие - только с датами (проверяет и publish)
@Check(`"status" = 'DRAFT' OR ("startsAt" IS NOT NULL AND "endsAt" IS NOT NULL)`)
export class Event {
  @PrimaryGeneratedColumn("uuid")
  id!: string;

  // Тип задаётся при создании и не меняется
  @Column({ type: "enum", enum: EventType, default: EventType.EVENT })
  type!: EventType;

  @Column({ type: "varchar", length: 200 })
  title!: string;

  @Column({ type: "text" })
  description!: string;

  // Заголовок блока описания на странице события («Университет начинается с нас»)
  @Column({ type: "varchar", length: 200, nullable: true })
  tagline!: string | null;

  @Column({ type: "varchar", length: 255, nullable: true })
  location!: string | null;

  // Уточнение места: «2-й этаж · вход со стороны парка»
  @Column({ type: "varchar", length: 255, nullable: true })
  locationDetails!: string | null;

  // Программа по времени; порядок - как ввёл организатор
  @Column({ type: "jsonb", default: () => "'[]'" })
  program!: EventProgramItem[];

  // «Что нужно знать»: что взять с собой, условия участия
  @Column({ type: "text", nullable: true })
  requirements!: string | null;

  // У черновика может не быть дат; у ACTIVE и COMPLETED - всегда есть (CHECK выше)
  @Column({ type: "timestamptz", nullable: true })
  startsAt!: Date | null;

  // Обязательно для публикации: по нему мероприятие автоматически переходит в COMPLETED
  @Column({ type: "timestamptz", nullable: true })
  endsAt!: Date | null;

  // До какого момента открыта запись; null - до начала (startsAt)
  @Column({ type: "timestamptz", nullable: true })
  registrationDeadline!: Date | null;

  // Стоимость участия в рублях; 0 - бесплатно
  @Column({ type: "int", default: 0 })
  price!: number;

  @Column({ type: "enum", enum: EventKind, nullable: true })
  kind!: EventKind | null;

  @Column({ type: "enum", enum: EventFormat, default: EventFormat.OFFLINE })
  format!: EventFormat;

  // Ссылка для онлайн/гибридного формата
  @Column({ type: "varchar", length: 500, nullable: true })
  onlineUrl!: string | null;

  @Column({ type: "varchar", length: 500, nullable: true })
  coverUrl!: string | null;

  // Направление мероприятия (справочник из seeds/categories.ts); категорию с мероприятиями удалить нельзя
  @Index()
  @ManyToOne(() => Category, (c) => c.events, { nullable: false, onDelete: "RESTRICT" })
  category!: Category;

  // Баллы, которые получает студент за посещение
  @Column({ type: "int", default: 0 })
  points!: number;

  // null - без ограничения мест
  @Column({ type: "int", nullable: true })
  capacity!: number | null;

  @Column({ type: "enum", enum: EventStatus, default: EventStatus.DRAFT })
  status!: EventStatus;

  @Column({ type: "enum", enum: EventReviewStatus, default: EventReviewStatus.NOT_SUBMITTED })
  reviewStatus!: EventReviewStatus;

  /** Причина отклонения; очищается при повторной отправке. */
  @Column({ type: "text", nullable: true })
  reviewComment!: string | null;

  @Column({ type: "timestamptz", nullable: true })
  submittedForReviewAt!: Date | null;

  @Column({ type: "timestamptz", nullable: true })
  reviewedAt!: Date | null;

  @ManyToOne(() => User, { nullable: true, onDelete: "SET NULL" })
  reviewer!: User | null;

  // Черновик правок опубликованного мероприятия (поля как в PATCH /events/:id): редактор сохраняет сюда
  // по шагам, студенты видят прежнюю версию, пока организатор не нажмёт «Сохранить изменения»
  @Column({ type: "jsonb", nullable: true })
  pendingChanges!: Record<string, unknown> | null;

  @Index()
  @ManyToOne(() => User, (user) => user.organizedEvents, { nullable: false, onDelete: "CASCADE" })
  organizer!: User;

  @OneToMany(() => EventRegistration, (r) => r.event)
  registrations!: EventRegistration[];

  @OneToMany(() => EventEditor, (editor) => editor.event)
  editors!: EventEditor[];

  // Призы за места: [0] - за 1 место, [1] - за 2, [2] - за 3; [] - без призов. 2 и 3 место - по желанию
  @Column({ type: "jsonb", default: () => "'[]'" })
  prizes!: string[];

  @OneToMany(() => EventWinner, (w) => w.event)
  winners!: EventWinner[];

  // Голосование: вопрос, варианты и режимы; у EVENT - null
  @Column({ type: "jsonb", nullable: true })
  poll!: PollSettings | null;

  @OneToMany(() => PollVote, (v) => v.event)
  pollVotes!: PollVote[];

  @OneToMany(() => EventStudentOrganizer, (o) => o.event)
  studentOrganizers!: EventStudentOrganizer[];

  @CreateDateColumn({ type: "timestamptz" })
  createdAt!: Date;

  @UpdateDateColumn({ type: "timestamptz" })
  updatedAt!: Date;
}
