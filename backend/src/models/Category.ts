import { Column, Entity, JoinColumn, ManyToOne, OneToMany, PrimaryGeneratedColumn } from "typeorm";
import { Event } from "./Event";
import { User } from "./User";

// Направление мероприятия (Наука, Спорт, Волонтерство...), заполняется сидом
@Entity("categories")
export class Category {
  @PrimaryGeneratedColumn("uuid")
  id!: string;

  @Column({ type: "varchar", length: 100, unique: true })
  name!: string;

  @OneToMany(() => Event, (e) => e.category)
  events!: Event[];

  /** Организатор, проверяющий мероприятия этого направления перед публикацией. */
  @ManyToOne(() => User, { nullable: true, onDelete: "SET NULL" })
  @JoinColumn({ name: "responsibleId" })
  responsible!: User | null;
}
