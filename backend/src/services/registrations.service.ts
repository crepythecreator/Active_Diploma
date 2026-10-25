import { Not } from "typeorm";
import { AppDataSource } from "../config/data-source";
import { EventRegistration, RegistrationStatus } from "../models/EventRegistration";

/** Запись студента в его истории (RegistrationDto на фронте) */
export interface MyRegistrationDto {
  id: string;
  status: RegistrationStatus;
  createdAt: Date;
  event: {
    id: string;
    title: string;
    description: string;
    startsAt: Date;
    endsAt: Date;
    location: string | null;
    points: number;
  };
}

/**
 * Свои записи: посещённые и предстоящие/ожидающие отметки, новые мероприятия сверху.
 * Отменённые не показываем — студент сам отказался, в истории участия им не место.
 */
export async function listMine(userId: string): Promise<MyRegistrationDto[]> {
  const rows = await AppDataSource.getRepository(EventRegistration).find({
    where: { user: { id: userId }, status: Not(RegistrationStatus.CANCELED) },
    relations: { event: true },
    select: {
      id: true,
      status: true,
      createdAt: true,
      event: { id: true, title: true, description: true, startsAt: true, endsAt: true, location: true, points: true },
    },
    order: { event: { startsAt: "DESC" } },
  });

  return rows.map((r) => ({
    id: r.id,
    status: r.status,
    createdAt: r.createdAt,
    event: {
      id: r.event.id,
      title: r.event.title,
      description: r.event.description,
      startsAt: r.event.startsAt,
      endsAt: r.event.endsAt,
      location: r.event.location,
      points: r.event.points,
    },
  }));
}
