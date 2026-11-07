import bcrypt from "bcrypt";

const COST = 12;

// Нативный bcrypt считает в пуле потоков libuv (размер - config/threadpool.ts), а не в главном потоке:
// одновременный вход группы не замораживает сервер для остальных (bcryptjs на чистом JS держал event loop секундами).
// Хеши bcryptjs ($2a$/$2b$) нативный bcrypt проверяет как есть - менять пароли не нужно
export const hashPassword = (password: string) => bcrypt.hash(password, COST);

// Хэш-заглушка: при входе с несуществующим логином всё равно сравниваем пароль -
// по времени ответа нельзя понять, есть ли такой пользователь
const DUMMY_HASH = bcrypt.hashSync("dummy-password-for-timing", COST);

/** hash не передан (пользователь не найден) - сравнивает с заглушкой и возвращает false */
export async function verifyPassword(password: string, hash: string | undefined): Promise<boolean> {
  const ok = await bcrypt.compare(password, hash ?? DUMMY_HASH);
  return ok && hash !== undefined;
}
