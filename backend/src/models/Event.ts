import {
  Check,
  Column,
  CreateDateColumn,
  Entity,
  Index,
  JoinTable,
  ManyToMany,
  ManyToOne,
  OneToMany,
  PrimaryGeneratedColumn,
  UpdateDateColumn,
} from "typeorm";
import { Category } from "./Category";
import { EventRegistration } from "./EventRegistration";
import { Tag } from "./Tag";
import { User } from "./User";

export enum EventStatus {
  DRAFT = "DRAFT", // виден только организатору
  ACTIVE = "ACTIVE", // опубликован, идёт запись
  COMPLETED = "COMPLETED", // завершён автоматически по endsAt (см. services/scheduler)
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
@Check(`"capacity" IS NULL OR "capacity" > 0`)
export class Event {
  @PrimaryGeneratedColumn("uuid")
  id!: string;

  @Column({ type: "varchar", length: 200 })
  title!: string;

  @Column({ type: "text" })
  description!: string;

  @Column({ type: "varchar", length: 255, nullable: true })
  location!: string | null;

  @Column({ type: "timestamptz" })
  startsAt!: Date;

  // Обязательно: по нему мероприятие автоматически переходит в COMPLETED
  @Column({ type: "timestamptz" })
  endsAt!: Date;

  @Column({ type: "enum", enum: EventFormat, default: EventFormat.OFFLINE })
  format!: EventFormat;

  // Ссылка для онлайн/гибридного формата
  @Column({ type: "varchar", length: 500, nullable: true })
  onlineUrl!: string | null;

  @Column({ type: "varchar", length: 500, nullable: true })
  coverUrl!: string | null;

  @ManyToOne(() => Category, (c) => c.events, { nullable: true, onDelete: "SET NULL" })
  category!: Category | null;

  @ManyToMany(() => Tag, (t) => t.events)
  @JoinTable({ name: "event_tags" })
  tags!: Tag[];

  // Баллы, которые получает студент за посещение
  @Column({ type: "int", default: 0 })
  points!: number;

  // null — без ограничения мест
  @Column({ type: "int", nullable: true })
  capacity!: number | null;

  @Column({ type: "enum", enum: EventStatus, default: EventStatus.DRAFT })
  status!: EventStatus;

  @Index()
  @ManyToOne(() => User, (user) => user.organizedEvents, { nullable: false, onDelete: "CASCADE" })
  organizer!: User;

  @OneToMany(() => EventRegistration, (r) => r.event)
  registrations!: EventRegistration[];

  @CreateDateColumn({ type: "timestamptz" })
  createdAt!: Date;

  @UpdateDateColumn({ type: "timestamptz" })
  updatedAt!: Date;
}
