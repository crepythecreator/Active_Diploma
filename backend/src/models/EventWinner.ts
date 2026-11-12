import { Check, Column, CreateDateColumn, Entity, ManyToOne, PrimaryGeneratedColumn, Unique } from "typeorm";
import { Event } from "./Event";
import { User } from "./User";

/**
 * Призёр мероприятия: студент и место (1-3; приз за место - Event.prizes[place - 1]). На одно место - один или
 * несколько студентов (команда), у студента на мероприятии - одно место. Назначает организатор из пришедших
 * (ATTENDED); снятая отметка посещения убирает и место. Попадает в отчёт («Достижения») и в историю участия.
 */
@Entity("event_winners")
@Unique(["event", "user"]) // индекс (eventId, userId) - и для победителей мероприятия
@Check(`"place" BETWEEN 1 AND 3`)
export class EventWinner {
  @PrimaryGeneratedColumn("uuid")
  id!: string;

  @ManyToOne(() => Event, (e) => e.winners, { nullable: false, onDelete: "CASCADE" })
  event!: Event;

  @ManyToOne(() => User, { nullable: false, onDelete: "CASCADE" })
  user!: User;

  @Column({ type: "smallint" })
  place!: number;

  @CreateDateColumn({ type: "timestamptz" })
  createdAt!: Date;
}
