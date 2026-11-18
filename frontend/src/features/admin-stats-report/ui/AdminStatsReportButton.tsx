import { useState } from "react";
import { fetchAdminStatsReport, type StatsPeriodRange } from "@/entities/stats";
import { downloadFile } from "@/shared/lib";
import { ArrowDownIcon, Button } from "@/shared/ui";
import styles from "./AdminStatsReportButton.module.css";

const XLSX = "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet";

export function AdminStatsReportButton({ range }: { range: StatsPeriodRange }) {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string>();

  const download = async () => {
    setLoading(true);
    setError(undefined);
    try {
      downloadFile(await fetchAdminStatsReport(range), "Статистика РГУП Актив.xlsx", XLSX);
    } catch (reason) {
      setError((reason as Error).message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className={styles.root}>
      <Button variant="outline" rightIcon={<ArrowDownIcon />} disabled={loading} onClick={() => void download()}>
        {loading ? "Формируем…" : "Отчёт XLSX"}
      </Button>
      {error && <p role="alert">{error}</p>}
    </div>
  );
}
