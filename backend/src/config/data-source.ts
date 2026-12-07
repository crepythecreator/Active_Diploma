import "reflect-metadata";
import "dotenv/config";
import { DataSource } from "typeorm";
import { User } from "../models/User";
import { StudentProfile } from "../models/StudentProfile";
import { OrganizerProfile } from "../models/OrganizerProfile";
import { Event } from "../models/Event";
import { EventRegistration } from "../models/EventRegistration";
import { EventStudentOrganizer } from "../models/EventStudentOrganizer";
import { EventEditor } from "../models/EventEditor";
import { EventWinner } from "../models/EventWinner";
import { Category } from "../models/Category";
import { CategoryOrganizer } from "../models/CategoryOrganizer";
import { Notification } from "../models/Notification";
import { PollVote } from "../models/PollVote";

export const AppDataSource = new DataSource({
  type: "postgres",
  ...(process.env.POSTGRES_HOST ? {
    host: process.env.POSTGRES_HOST,
    username: process.env.POSTGRES_USER,
    password: process.env.POSTGRES_PASSWORD,
    database: process.env.POSTGRES_DB,
  } : { url: process.env.DATABASE_URL }),
  entities: [
    User,
    StudentProfile,
    OrganizerProfile,
    Event,
    EventRegistration,
    EventStudentOrganizer,
    EventEditor,
    EventWinner,
    Category,
    CategoryOrganizer,
    Notification,
    PollVote,
  ],
  migrations: [__dirname + "/../migrations/*.{ts,js}"],
  synchronize: false,
  // UUID через встроенную gen_random_uuid() (PostgreSQL 13+): расширения не нужны,
  // а создавать их может только суперпользователь - на сервере вуза БД может быть под обычным пользователем
  uuidExtension: "pgcrypto",
  installExtensions: false,
});
