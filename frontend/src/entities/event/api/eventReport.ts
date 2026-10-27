import { isAxiosError } from "axios";
import { http } from "@/shared/api";

/**
 * Отчёт по завершённому мероприятию (.xlsx) - файлом, мимо кэша RTK Query (Blob в store не кладём).
 * Ошибка - текст сервера («Отчёт доступен после завершения мероприятия») или общий.
 */
export async function fetchEventReport(eventId: string): Promise<Blob> {
  try {
    const response = await http.get<Blob>(`/events/${eventId}/report`, { responseType: "blob", timeout: 60_000 });
    return response.data;
  } catch (error) {
    // При responseType: "blob" тело ошибки - тоже Blob с JSON внутри
    const body = isAxiosError(error) && error.response?.data instanceof Blob ? await error.response.data.text() : "";
    let message = "Не удалось скачать отчёт. Попробуйте ещё раз.";
    try {
      message = (JSON.parse(body) as { message?: string }).message ?? message;
    } catch {
      // не JSON - общий текст
    }
    throw new Error(message);
  }
}
