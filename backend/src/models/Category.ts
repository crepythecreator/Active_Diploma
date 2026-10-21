import { Column, Entity, OneToMany, PrimaryGeneratedColumn } from "typeorm";
import { Event } from "./Event";

// Направление мероприятия (Наука, Спорт, Волонтерство...), заполняется сидом
@Entity("categories")
export class Category {
  @PrimaryGeneratedColumn("uuid")
  id!: string;

  @Column({ type: "varchar", length: 100, unique: true })
  name!: string;

  @OneToMany(() => Event, (e) => e.category)
  events!: Event[];
}
