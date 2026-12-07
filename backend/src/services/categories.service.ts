import { AppDataSource } from "../config/data-source";
import { env } from "../config/env";
import { Category } from "../models/Category";
import { HttpError } from "../middleware/error";
import { Role, User } from "../models/User";
import { Event, EventReviewStatus, EventStatus } from "../models/Event";
import { Notification, NotificationType } from "../models/Notification";

export interface AdminCategoryDto {
  id: string;
  name: string;
  canPublishWithoutReview: boolean;
  responsible: { id: string; firstName: string; lastName: string; email: string; department: string | null } | null;
}

export const allowsPublicationWithoutReview = (category: Pick<Category, "responsible">, ownerId?: string): boolean =>
  (ownerId !== undefined && category.responsible?.id === ownerId) ||
  (env.ALLOW_EVENT_PUBLICATION_WITHOUT_REVIEW && category.responsible === null);

const toAdminDto = (category: Category): AdminCategoryDto => ({
  id: category.id,
  name: category.name,
  canPublishWithoutReview: allowsPublicationWithoutReview(category),
  responsible: category.responsible
    ? {
        id: category.responsible.id,
        firstName: category.responsible.firstName,
        lastName: category.responsible.lastName,
        email: category.responsible.email,
        department: category.responsible.organizerProfile?.department ?? null,
      }
    : null,
});

/** Справочник направлений (сид) по алфавиту */
export async function listCategories(): Promise<{ id: string; name: string }[]> {
  return AppDataSource.getRepository(Category).find({ select: { id: true, name: true }, order: { name: "ASC" } });
}

/** Направления с назначениями для админ-панели. */
export async function listAdminCategories(): Promise<AdminCategoryDto[]> {
  const list = await AppDataSource.getRepository(Category).find({
    relations: { responsible: { organizerProfile: true } },
    order: { name: "ASC" },
  });
  return list.map(toAdminDto);
}

export async function setResponsible(categoryId: string, responsibleId: string | null): Promise<AdminCategoryDto> {
  const category = await AppDataSource.getRepository(Category).findOne({
    where: { id: categoryId },
    relations: { responsible: { organizerProfile: true } },
  });
  if (!category) throw new HttpError(404, "Направление не найдено");
  const previousResponsibleId = category.responsible?.id ?? null;

  if (responsibleId === null) {
    category.responsible = null;
  } else {
    const user = await AppDataSource.getRepository(User).findOne({
      where: { id: responsibleId },
      relations: { organizerProfile: true },
    });
    if (!user || !user.roles.includes(Role.ORGANIZER)) throw new HttpError(404, "Организатор не найден");
    if (user.isBlocked) throw new HttpError(409, "Нельзя назначить заблокированного организатора");
    category.responsible = user;
  }

  const saved = await AppDataSource.getRepository(Category).save(category);
  // Если ответственного поменяли при уже ожидающих заявках, новый сразу получает их в очередь и уведомления.
  if (saved.responsible && saved.responsible.id !== previousResponsibleId) {
    const pending = await AppDataSource.getRepository(Event).find({
      where: { category: { id: saved.id }, status: EventStatus.DRAFT, reviewStatus: EventReviewStatus.PENDING },
      select: { id: true, title: true },
    });
    if (pending.length > 0) {
      await AppDataSource.getRepository(Notification).insert(
        pending.map((event) => ({
          type: NotificationType.REVIEW_REQUESTED,
          title: `Мероприятие на проверке · ${event.title}`.slice(0, 255),
          body: `Вы назначены ответственным за направление «${saved.name}».`,
          eventId: event.id,
          user: { id: saved.responsible!.id },
        })),
      );
    }
  }
  return toAdminDto(saved);
}
