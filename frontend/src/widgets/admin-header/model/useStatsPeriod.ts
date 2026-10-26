import { useSearchParams } from "react-router-dom";
import { isStatsPeriod, periodRange, type StatsPeriod } from "@/entities/stats";

/** Период статистики в адресе (?period=year): переживает переходы между разделами; по умолчанию — семестр */
export function useStatsPeriod() {
  const [params, setParams] = useSearchParams();
  const raw = params.get("period");
  const period: StatsPeriod = isStatsPeriod(raw) ? raw : "semester";

  const setPeriod = (next: StatsPeriod) =>
    setParams(
      (current) => {
        const copy = new URLSearchParams(current);
        if (next === "semester") copy.delete("period");
        else copy.set("period", next);
        return copy;
      },
      { replace: true },
    );

  return { period, range: periodRange(period), setPeriod, search: period === "semester" ? "" : `?period=${period}` };
}
