import { availableParallelism } from "node:os";

/**
 * Пул потоков libuv (bcrypt, crypto, fs): по умолчанию 4 - мало для одновременного входа группы.
 * Размер читается при первом использовании пула, поэтому модуль импортируется в server.ts первым.
 * Задан в окружении (UV_THREADPOOL_SIZE) - не трогаем.
 */
process.env.UV_THREADPOOL_SIZE ??= String(Math.min(16, Math.max(4, availableParallelism())));
