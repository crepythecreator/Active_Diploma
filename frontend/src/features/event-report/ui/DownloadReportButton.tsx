import { useState } from "react";
import {
  DEFAULT_EVENT_REPORT_FIELDS,
  eventReportFieldGroups,
  fetchEventReport,
  type EventDto,
  type EventReportField,
} from "@/entities/event";
import { downloadFile } from "@/shared/lib";
import { Alert, ArrowDownIcon, Button, Checkbox, CloseIcon, Modal } from "@/shared/ui";
import styles from "./DownloadReportButton.module.css";

export interface DownloadReportButtonProps {
  event: Pick<EventDto, "id" | "title" | "type" | "poll">;
  fullWidth?: boolean;
}

const XLSX = "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet";

/** Конструктор XLSX: пользователь выбирает колонки и только после этого формирует файл. */
export function DownloadReportButton({ event, fullWidth }: DownloadReportButtonProps) {
  const anonymous = event.type === "POLL" && Boolean(event.poll?.anonymous);
  const groups = eventReportFieldGroups(event.type, anonymous);
  const allFields = groups.flatMap((group) => group.fields.map((field) => field.value));
  const initialFields = DEFAULT_EVENT_REPORT_FIELDS[event.type].filter((field) => allFields.includes(field));
  const [open, setOpen] = useState(false);
  const [selected, setSelected] = useState<EventReportField[]>(initialFields);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const download = async (close: () => void) => {
    setLoading(true);
    setError(null);
    try {
      const ordered = allFields.filter((field) => selected.includes(field));
      downloadFile(await fetchEventReport(event.id, ordered), `Отчёт - ${event.title}.xlsx`, XLSX);
      close();
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className={styles.root}>
      <Button
        rightIcon={<ArrowDownIcon />}
        onClick={() => {
          setError(null);
          setOpen(true);
        }}
        fullWidth={fullWidth}
      >
        Создать отчёт
      </Button>
      <Modal open={open} onClose={() => setOpen(false)} label="Конструктор отчёта" width={640}>
        {(close) => (
          <div className={styles.dialog}>
            <div className={styles.header}>
              <div>
                <p className={styles.eyebrow}>Отчёт XLSX</p>
                <h2 className={styles.title}>Выберите поля отчёта</h2>
                <p className={styles.lead}>В файл попадут только отмеченные колонки.</p>
              </div>
              <button type="button" className={styles.close} onClick={close} aria-label="Закрыть">
                <CloseIcon />
              </button>
            </div>

            <div className={styles.selectionActions}>
              <button type="button" onClick={() => setSelected(allFields)}>Выбрать все</button>
              <button type="button" onClick={() => setSelected([])}>Снять выбор</button>
            </div>

            <div className={styles.groups}>
              {groups.map((group) => (
                <fieldset key={group.title} className={styles.group}>
                  <legend>{group.title}</legend>
                  <div className={styles.fields}>
                    {group.fields.map((field) => (
                      <Checkbox
                        key={field.value}
                        label={field.label}
                        checked={selected.includes(field.value)}
                        onChange={(checked) =>
                          setSelected((current) =>
                            checked ? [...current, field.value] : current.filter((value) => value !== field.value),
                          )
                        }
                      />
                    ))}
                  </div>
                </fieldset>
              ))}
            </div>

            {anonymous && <Alert variant="info">Поимённые голоса недоступны для анонимного голосования.</Alert>}
            {error && <Alert>{error}</Alert>}

            <div className={styles.footer}>
              <span className={styles.count}>Выбрано: {selected.length}</span>
              <div className={styles.footerActions}>
                <Button variant="outline" onClick={close} disabled={loading}>Отмена</Button>
                <Button
                  rightIcon={<ArrowDownIcon />}
                  onClick={() => void download(close)}
                  disabled={loading || selected.length === 0}
                >
                  {loading ? "Формируем…" : "Скачать XLSX"}
                </Button>
              </div>
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
}
