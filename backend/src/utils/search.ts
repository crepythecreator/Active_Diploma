/** Экранирование % и _ для ILIKE: «100%» ищется буквально */
export const likePattern = (text: string) => `%${text.replace(/[\\%_]/g, (c) => `\\${c}`)}%`;

/**
 * Подзапрос id пользователей, найденных по тексту: имя и фамилия в любом порядке, логин, почта (если email)
 * и группа студента. Каждое условие - по своему триграммному индексу (миграция AdminSearchIndexes); группы - через
 * UNION: OR по двум таблицам через JOIN индексы не использует (полный перебор). Выражения совпадают с индексами.
 * param - номер параметра с шаблоном likePattern(q): «$1».
 */
export function matchingUserIdsSql(param: string, { email }: { email: boolean }): string {
  const emailCondition = email ? ` OR "email" ILIKE ${param}` : "";
  return `SELECT id FROM users
          WHERE "firstName" || ' ' || "lastName" ILIKE ${param}
             OR "lastName" || ' ' || "firstName" ILIKE ${param}
             OR "login" ILIKE ${param}${emailCondition}
          UNION
          SELECT "userId" FROM student_profiles WHERE "groupName" ILIKE ${param}`;
}
