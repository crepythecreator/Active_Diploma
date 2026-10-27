import bcrypt from "bcryptjs";

const COST = 12;

export const hashPassword = (password: string) => bcrypt.hash(password, COST);

// Хэш-заглушка: при входе с несуществующим логином всё равно сравниваем пароль -
// по времени ответа нельзя понять, есть ли такой пользователь
const DUMMY_HASH = bcrypt.hashSync("dummy-password-for-timing", COST);

/** hash не передан (пользователь не найден) - сравнивает с заглушкой и возвращает false */
export async function verifyPassword(password: string, hash: string | undefined): Promise<boolean> {
  const ok = await bcrypt.compare(password, hash ?? DUMMY_HASH);
  return ok && hash !== undefined;
}
