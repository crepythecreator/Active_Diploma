import { useState } from "react";
import { fetchEventReport, type EventDto } from "@/entities/event";
import { downloadFile } from "@/shared/lib";
import { ArrowDownIcon, Button } from "@/shared/ui";
import styles from "./DownloadReportButton.module.css";

export interface DownloadReportButtonProps {
  event: Pick<EventDto, "id" | "title">;
  fullWidth?: boolean;
}

const XLSX = "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet";

/** «Скачать отчёт» - таблица .xlsx: мероприятие, дата, организатор, ответственный, участники и команда */
export function DownloadReportButton({ event, fullWidth }: DownloadReportButtonProps) {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const download = async () => {
    setLoading(true);
    setError(null);
    try {
      downloadFile(await fetchEventReport(event.id), `Отчёт - ${event.title}.xlsx`, XLSX);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className={styles.root}>
      <Button rightIcon={<ArrowDownIcon />} onClick={download} disabled={loading} fullWidth={fullWidth}>
        {loading ? "Готовим отчёт…" : "Скачать отчёт"}
      </Button>
      {error && (
        <p className={styles.error} role="alert">
          {error}
        </p>
      )}
    </div>
  );
}
