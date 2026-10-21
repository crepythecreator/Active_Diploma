import {
  Column,
  CreateDateColumn,
  Entity,
  OneToMany,
  OneToOne,
  PrimaryGeneratedColumn,
} from "typeorm";
import { Event } from "./Event";
import { EventRegistration } from "./EventRegistration";
import { OrganizerProfile } from "./OrganizerProfile";
import { StudentProfile } from "./StudentProfile";

export enum Role {
  STUDENT = "STUDENT",
  ORGANIZER = "ORGANIZER",
  ADMIN = "ADMIN",
}

@Entity("users")
export class User {
  @PrimaryGeneratedColumn("uuid")
  id!: string;

  @Column({ unique: true })
  email!: string;

  // Вход по email ИЛИ логину + пароль (2FA — планируется позже)
  @Column({ unique: true })
  login!: string;

  @Column({ select: false })
  passwordHash!: string;

  @Column()
  firstName!: string;

  @Column()
  lastName!: string;

  // Пользователь может быть студентом, организатором или обоими сразу
  @Column("simple-array", { default: Role.STUDENT })
  roles!: Role[];

  @Column({ default: false })
  isBlocked!: boolean;

  @CreateDateColumn()
  createdAt!: Date;

  @OneToOne(() => StudentProfile, (p) => p.user)
  studentProfile?: StudentProfile;

  @OneToOne(() => OrganizerProfile, (p) => p.user)
  organizerProfile?: OrganizerProfile;

  @OneToMany(() => Event, (event) => event.organizer)
  organizedEvents!: Event[];

  @OneToMany(() => EventRegistration, (r) => r.user)
  registrations!: EventRegistration[];
}
