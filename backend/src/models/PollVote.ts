import { Column, CreateDateColumn, Entity, Index, ManyToOne, PrimaryGeneratedColumn, Unique } from "typeorm";
import { Event } from "./Event";
import { User } from "./User";

/**
 * Голос студента за вариант голосования: строка на каждый выбранный вариант (при множественном выборе - несколько).
 * Переголосовать - заменить свои строки целиком (services/polls.service). Пользователь хранится и у анонимного
 * голосования - чтобы голосовать один раз и переголосовывать; организатору анонимного он не показывается.
 */
@Entity("poll_votes")
@Unique(["event", "user", "optionId"])
@Index(["event", "optionId"])
export class PollVote {
  @PrimaryGeneratedColumn("uuid")
  id!: string;

  @ManyToOne(() => Event, (e) => e.pollVotes, { nullable: false, onDelete: "CASCADE" })
  event!: Event;

  @Index()
  @ManyToOne(() => User, { nullable: false, onDelete: "CASCADE" })
  user!: User;

  // id варианта из Event.poll.options
  @Column({ type: "uuid" })
  optionId!: string;

  @CreateDateColumn({ type: "timestamptz" })
  createdAt!: Date;
}
