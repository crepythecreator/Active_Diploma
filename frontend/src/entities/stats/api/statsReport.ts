import { isAxiosError } from "axios";
import { http } from "@/shared/api";
import type { StatsPeriodRange } from "../model/types";

/** Административная статистика за выбранный период — многолистовой XLSX. */
export async function fetchAdminStatsReport(params: StatsPeriodRange): Promise<Blob> {
  try {
    const response = await http.get<Blob>("/admin/stats/report", { params, responseType: "blob", timeout: 60_000 });
    return response.data;
  } catch (error) {
    const body = isAxiosError(error) && error.response?.data instanceof Blob ? await error.response.data.text() : "";
    let message = "Не удалось сформировать отчёт по статистике.";
    try {
      message = (JSON.parse(body) as { message?: string }).message ?? message;
    } catch {
      // Сервер вернул не JSON — показываем общий текст.
    }
    throw new Error(message);
  }
}
