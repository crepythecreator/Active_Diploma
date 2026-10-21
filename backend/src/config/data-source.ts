import "reflect-metadata";
import { DataSource } from "typeorm";
import { User } from "../models/User";
import { StudentProfile } from "../models/StudentProfile";
import { OrganizerProfile } from "../models/OrganizerProfile";
import { Event } from "../models/Event";
import { EventRegistration } from "../models/EventRegistration";

export const AppDataSource = new DataSource({
  type: "postgres",
  url: process.env.DATABASE_URL,
  entities: [User, StudentProfile, OrganizerProfile, Event, EventRegistration],
  migrations: ["src/migrations/*.ts"],
  synchronize: false,
});
