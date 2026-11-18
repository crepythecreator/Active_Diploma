import { useState } from "react";
import {
  DEFAULT_EVENT_REPORT_FIELDS,
  eventReportFieldGroups,
  fetchEventReport,
  fetchEventReportPreview,
  type EventDto,
  type EventReportField,
  type EventReportPreview,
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
  const [preview, setPreview] = useState<EventReportPreview>();
  const [previewLoading, setPreviewLoading] = useState(false);
  const [previewError, setPreviewError] = useState<string | null>(null);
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

  const openGenerator = async () => {
    setError(null);
    setPreviewError(null);
    setOpen(true);
    setPreviewLoading(true);
    try {
      setPreview(await fetchEventReportPreview(event.id, allFields));
    } catch {
      setPreviewError("Не удалось загрузить предпросмотр. Можно повторить или сразу скачать отчёт.");
    } finally {
      setPreviewLoading(false);
    }
  };

  const previewByField = new Map(preview?.columns.map((column) => [column.field, column]));
  const selectedPreview = allFields.filter((field) => selected.includes(field)).map((field) => previewByField.get(field)).filter(Boolean);

  return (
    <div className={styles.root}>
      <Button
        rightIcon={<ArrowDownIcon />}
        onClick={() => void openGenerator()}
        fullWidth={fullWidth}
      >
        Создать отчёт
      </Button>
      <Modal open={open} onClose={() => setOpen(false)} label="Конструктор отчёта" width={1100}>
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

            <section className={styles.preview} aria-labelledby="report-preview-title">
              <div className={styles.previewHead}>
                <div>
                  <h3 id="report-preview-title">Предпросмотр XLSX</h3>
                  <p>Колонки расположатся в файле в таком порядке.</p>
                </div>
                {!previewLoading && previewError && (
                  <button type="button" onClick={() => void openGenerator()}>Повторить</button>
                )}
              </div>
              {previewLoading ? (
                <p className={styles.previewState}>Загружаем реальные данные…</p>
              ) : previewError ? (
                <Alert>{previewError}</Alert>
              ) : selectedPreview.length === 0 ? (
                <p className={styles.previewState}>Выберите хотя бы одно поле — здесь появится таблица.</p>
              ) : (
                <div className={styles.previewScroll}>
                  <table>
                    <thead>
                      <tr>{selectedPreview.map((column) => <th key={column!.field}>{column!.header}</th>)}</tr>
                    </thead>
                    <tbody>
                      <tr>
                        {selectedPreview.map((column) => (
                          <td key={column!.field}>{String(column!.value) || "—"}</td>
                        ))}
                      </tr>
                    </tbody>
                  </table>
                </div>
              )}
            </section>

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
