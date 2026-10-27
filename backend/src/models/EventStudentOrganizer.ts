import { CreateDateColumn, Entity, ManyToOne, PrimaryGeneratedColumn, Unique } from "typeorm";
import { Event } from "./Event";
import { User } from "./User";

// Студент из команды организаторов мероприятия (добавляет организатор); попадает в отчёт «Организаторы-студенты»
@Entity("event_student_organizers")
@Unique(["event", "user"])
export class EventStudentOrganizer {
  @PrimaryGeneratedColumn("uuid")
  id!: string;

  @ManyToOne(() => Event, (e) => e.studentOrganizers, { nullable: false, onDelete: "CASCADE" })
  event!: Event;

  @ManyToOne(() => User, { nullable: false, onDelete: "CASCADE" })
  user!: User;

  @CreateDateColumn({ type: "timestamptz" })
  createdAt!: Date;
}
