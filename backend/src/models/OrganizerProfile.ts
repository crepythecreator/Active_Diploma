import { Column, Entity, JoinColumn, OneToOne, PrimaryGeneratedColumn } from "typeorm";
import { User } from "./User";

@Entity("organizer_profiles")
export class OrganizerProfile {
  @PrimaryGeneratedColumn("uuid")
  id!: string;

  // Подразделение организатора
  @Column()
  department!: string;

  @OneToOne(() => User, (u) => u.organizerProfile, { onDelete: "CASCADE" })
  @JoinColumn()
  user!: User;
}
