import "reflect-metadata";
import "dotenv/config";
import { DataSource } from "typeorm";
import { User } from "../models/User";
import { StudentProfile } from "../models/StudentProfile";
import { OrganizerProfile } from "../models/OrganizerProfile";
import { Event } from "../models/Event";
import { EventRegistration } from "../models/EventRegistration";
import { Category } from "../models/Category";
import { Tag } from "../models/Tag";
import { Notification } from "../models/Notification";

export const AppDataSource = new DataSource({
  type: "postgres",
  url: process.env.DATABASE_URL,
  entities: [
    User,
    StudentProfile,
    OrganizerProfile,
    Event,
    EventRegistration,
    Category,
    Tag,
    Notification,
  ],
  migrations: [__dirname + "/../migrations/*.{ts,js}"],
  synchronize: false,
});
