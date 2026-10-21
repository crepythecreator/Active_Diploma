import { Check, Column, Entity, Index, JoinColumn, OneToOne, PrimaryGeneratedColumn } from "typeorm";
import { User } from "./User";

@Entity("student_profiles")
@Check(`"course" BETWEEN 1 AND 6`)
@Check(`"points" >= 0`)
export class StudentProfile {
  @PrimaryGeneratedColumn("uuid")
  id!: string;

  @Column({ type: "smallint" })
  course!: number;

  // Учебная группа (не "group" — зарезервированное слово SQL, мешает в статистике)
  @Index()
  @Column({ type: "varchar", length: 50 })
  groupName!: string;

  // Сумма баллов за посещённые мероприятия
  @Column({ type: "int", default: 0 })
  points!: number;

  @OneToOne(() => User, (u) => u.studentProfile, { nullable: false, onDelete: "CASCADE" })
  @JoinColumn()
  user!: User;
}
