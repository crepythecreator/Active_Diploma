import type { EntityManager } from "typeorm";
import { AppDataSource } from "../config/data-source";
import { HttpError } from "../middleware/error";
import { Category } from "../models/Category";
import { CategoryOrganizer } from "../models/CategoryOrganizer";
import { Notification, NotificationType } from "../models/Notification";
import { Role, User } from "../models/User";
import { likePattern, matchingUserIdsSql } from "../utils/search";
import { allowsPublicationWithoutReview } from "./categories.service";

const organizerFields = { id: true, firstName: true, lastName: true, login: true, email: true } as const;
type CategoryOrganizerDto = Pick<User, keyof typeof organizerFields>;

export async function listResponsibleCategories(userId: string): Promise<Pick<Category, "id" | "name">[]> {
  return AppDataSource.getRepository(Category).find({
    where: { responsible: { id: userId } },
    select: { id: true, name: true },
    order: { name: "ASC" },
  });
}

export async function findResponsibleCategory(categoryId: string, userId: string, manager?: EntityManager) {
  const query = (manager ?? AppDataSource.manager).createQueryBuilder(Category, "category")
    .where("category.id = :categoryId AND category.responsibleId = :userId", { categoryId, userId });
  if (manager) query.setLock("pessimistic_read");
  return query.getOne();
}

async function requireResponsibleCategory(categoryId: string, userId: string, manager?: EntityManager) {
  const category = await findResponsibleCategory(categoryId, userId, manager);
  if (!category) throw new HttpError(403, "Управлять организаторами может только ответственный за направление");
  return category;
}

export async function listOrganizerCategories(userId: string) {
  const user = await AppDataSource.manager.findOneByOrFail(User, { id: userId });
  const categories = AppDataSource.manager.createQueryBuilder(Category, "category")
    .select(["category.id", "category.name"])
    .leftJoin("category.responsible", "responsible")
    .addSelect("responsible.id")
    .orderBy("category.name", "ASC");
  if (user.organizerRestricted) {
    categories
      .leftJoin(CategoryOrganizer, "grant", "grant.categoryId = category.id AND grant.userId = :userId", { userId })
      .where("grant.userId IS NOT NULL OR responsible.id = :userId");
  }
  return (await categories.getMany()).map((category) => ({
    id: category.id,
    name: category.name,
    responsibleId: category.responsible?.id ?? null,
    canPublishWithoutReview: allowsPublicationWithoutReview(category),
  }));
}

export async function assertCanOrganizeCategory(categoryId: string, userId: string, manager?: EntityManager) {
  const db = manager ?? AppDataSource.manager;
  const user = await db.findOne(User, {
    where: { id: userId },
    select: { id: true, isBlocked: true, roles: true, organizerRestricted: true },
    ...(manager && { lock: { mode: "pessimistic_read" } }),
  });
  if (!user || user.isBlocked || !user.roles.includes(Role.ORGANIZER)) throw new HttpError(403, "Недостаточно прав");
  if (
    user.organizerRestricted &&
    !(await db.existsBy(CategoryOrganizer, { userId, categoryId })) &&
    !(await findResponsibleCategory(categoryId, userId, manager))
  ) {
    const message = "У вас нет прав организатора в этом направлении";
    throw new HttpError(403, message, { categoryId: message });
  }
}

export async function listCategoryOrganizers(categoryId: string, actorId: string): Promise<CategoryOrganizerDto[]> {
  await requireResponsibleCategory(categoryId, actorId);
  const grants = await AppDataSource.manager.find(CategoryOrganizer, {
    where: { categoryId },
    relations: { user: true },
    select: { user: organizerFields },
    order: { user: { lastName: "ASC", firstName: "ASC", id: "ASC" } },
  });
  return grants.map(({ user }) => user);
}

export async function searchCategoryOrganizerCandidates(categoryId: string, actorId: string, q: string): Promise<CategoryOrganizerDto[]> {
  await requireResponsibleCategory(categoryId, actorId);
  return AppDataSource.query<CategoryOrganizerDto[]>(
    `SELECT u.id, u."firstName", u."lastName", u.login, u.email FROM users u
     WHERE NOT u."isBlocked" AND u.id <> $2
       AND (u."organizerRestricted" OR NOT ($3 = ANY(u.roles)))
       AND NOT EXISTS (SELECT 1 FROM category_organizers g WHERE g."userId" = u.id AND g."categoryId" = $4)
       AND u.id IN (${matchingUserIdsSql("$1", { email: true })})
     ORDER BY u."lastName", u."firstName", u.id LIMIT 20`,
    [likePattern(q), actorId, Role.ORGANIZER, categoryId],
  );
}

export async function assignCategoryOrganizer(categoryId: string, actorId: string, userId: string): Promise<void> {
  await requireResponsibleCategory(categoryId, actorId);
  if (userId === actorId) throw new HttpError(409, "Себя назначить организатором нельзя");

  await AppDataSource.transaction(async (manager) => {
    const user = await manager.findOne(User, { where: { id: userId }, lock: { mode: "pessimistic_write" } });
    const category = await requireResponsibleCategory(categoryId, actorId, manager);
    if (!user || user.isBlocked) throw new HttpError(404, "Пользователь не найден");

    if (!user.roles.includes(Role.ORGANIZER)) {
      await manager.update(User, user.id, { roles: [...user.roles, Role.ORGANIZER], organizerRestricted: true });
    } else if (!user.organizerRestricted) {
      throw new HttpError(409, "У пользователя уже есть права организатора во всех направлениях");
    } else if (await manager.existsBy(CategoryOrganizer, { userId, categoryId })) {
      return;
    }

    await manager.insert(CategoryOrganizer, { userId, categoryId });
    await manager.insert(Notification, {
      type: NotificationType.ROLE_CHANGED,
      title: "Назначение организатором",
      body: `Вы можете создавать и публиковать мероприятия по направлению «${category.name}». Перед публикацией отправьте мероприятие на проверку.`,
      user: { id: userId },
    });
  });
}
