import { CreateDateColumn, Entity, ManyToOne, PrimaryGeneratedColumn, Unique } from "typeorm";
import { Event } from "./Event";
import { User } from "./User";

/** Организатор, которому владелец мероприятия дал права на совместное редактирование и управление. */
@Entity("event_editors")
@Unique(["event", "user"])
export class EventEditor {
  @PrimaryGeneratedColumn("uuid")
  id!: string;

  @ManyToOne(() => Event, (event) => event.editors, { nullable: false, onDelete: "CASCADE" })
  event!: Event;

  @ManyToOne(() => User, (user) => user.editableEvents, { nullable: false, onDelete: "CASCADE" })
  user!: User;

  @CreateDateColumn({ type: "timestamptz" })
  createdAt!: Date;
}
