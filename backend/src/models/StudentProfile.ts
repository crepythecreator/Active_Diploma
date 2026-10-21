import { Column, Entity, JoinColumn, OneToOne, PrimaryGeneratedColumn } from "typeorm";
import { User } from "./User";

@Entity("student_profiles")
export class StudentProfile {
  @PrimaryGeneratedColumn("uuid")
  id!: string;

  @Column({ type: "smallint" })
  course!: number;

  @Column()
  group!: string;

  // Сумма баллов за посещённые мероприятия
  @Column({ type: "int", default: 0 })
  points!: number;

  @OneToOne(() => User, (u) => u.studentProfile, { onDelete: "CASCADE" })
  @JoinColumn()
  user!: User;
}
