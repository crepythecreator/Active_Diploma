import { useEffect, useMemo, useState } from "react";
import {
  ADMIN_STATS_REPORT_FIELDS,
  ADMIN_STATS_REPORT_GROUPS,
  DEFAULT_ADMIN_STATS_REPORT_FIELDS,
  fetchAdminStatsReport,
  fetchAdminStatsReportPreview,
  useGetGroupStatsQuery,
  type AdminStatsReportField,
  type AdminStatsReportInput,
  type AdminStatsReportPreview,
  type StatsPeriodRange,
} from "@/entities/stats";
import { useGetAdminUsersQuery } from "@/entities/user";
import { downloadFile } from "@/shared/lib";
import { Alert, ArrowDownIcon, Button, Checkbox, CloseIcon, Input, Modal, Select } from "@/shared/ui";
import styles from "./AdminStatsReportButton.module.css";

const XLSX = "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet";
const COURSE_OPTIONS = Array.from({ length: 6 }, (_, index) => ({ value: String(index + 1), label: `${index + 1} курс` }));
const SCOPE_OPTIONS = [
  { value: "all", label: "Все студенты" },
  { value: "course", label: "Конкретный курс" },
  { value: "group", label: "Конкретная группа" },
  { value: "student", label: "Конкретный студент" },
];
type ReportScope = "all" | "course" | "group" | "student";

export function AdminStatsReportButton({ range }: { range: StatsPeriodRange }) {
  const [open, setOpen] = useState(false);
  const [selected, setSelected] = useState<AdminStatsReportField[]>(DEFAULT_ADMIN_STATS_REPORT_FIELDS);
  const [scope, setScope] = useState<ReportScope>("all");
  const [course, setCourse] = useState("1");
  const [group, setGroup] = useState("");
  const [studentSearch, setStudentSearch] = useState("");
  const [studentId, setStudentId] = useState("");
  const [preview, setPreview] = useState<AdminStatsReportPreview>();
  const [previewLoading, setPreviewLoading] = useState(false);
  const [previewError, setPreviewError] = useState<string>();
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string>();

  const { data: groups = [] } = useGetGroupStatsQuery(range, { skip: !open });
  const trimmedSearch = studentSearch.trim();
  const { data: students, isFetching: studentsLoading } = useGetAdminUsersQuery(
    { q: trimmedSearch, role: "STUDENT", page: 1 },
    { skip: !open || scope !== "student" || trimmedSearch.length < 2 },
  );

  useEffect(() => {
    if (scope === "group" && !group && groups.length > 0) setGroup(groups[0].groupName);
  }, [group, groups, scope]);

  const filters = useMemo<Pick<AdminStatsReportInput, "course" | "group" | "studentId">>(() => {
    if (scope === "course") return { course: Number(course) };
    if (scope === "group") return group ? { group } : {};
    if (scope === "student") return studentId ? { studentId } : {};
    return {};
  }, [course, group, scope, studentId]);

  const filtersReady = scope === "all" || scope === "course" || (scope === "group" && Boolean(group)) || Boolean(studentId);

  useEffect(() => {
    if (!open || !filtersReady) {
      setPreview(undefined);
      setPreviewLoading(false);
      setPreviewError(undefined);
      return;
    }
    let cancelled = false;
    setPreviewLoading(true);
    setPreviewError(undefined);
    const timer = window.setTimeout(async () => {
      try {
        const result = await fetchAdminStatsReportPreview({ ...range, ...filters, fields: ADMIN_STATS_REPORT_FIELDS });
        if (!cancelled) setPreview(result);
      } catch (reason) {
        if (!cancelled) {
          setPreview(undefined);
          setPreviewError((reason as Error).message);
        }
      } finally {
        if (!cancelled) setPreviewLoading(false);
      }
    }, 250);
    return () => {
      cancelled = true;
      window.clearTimeout(timer);
    };
  }, [filters, filtersReady, open, range.from, range.to]);

  const orderedSelected = ADMIN_STATS_REPORT_FIELDS.filter((field) => selected.includes(field));
  const visibleColumns = preview
    ? orderedSelected.flatMap((field) => {
        const index = preview.columns.findIndex((column) => column.field === field);
        return index >= 0 ? [{ ...preview.columns[index], index }] : [];
      })
    : [];

  const download = async (close: () => void) => {
    setLoading(true);
    setError(undefined);
    try {
      downloadFile(
        await fetchAdminStatsReport({ ...range, ...filters, fields: orderedSelected }),
        "Статистика студентов.xlsx",
        XLSX,
      );
      close();
    } catch (reason) {
      setError((reason as Error).message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className={styles.root}>
      <Button
        variant="outline"
        rightIcon={<ArrowDownIcon />}
        onClick={() => {
          setError(undefined);
          setOpen(true);
        }}
      >
        Отчёт XLSX
      </Button>
      <Modal open={open} onClose={() => setOpen(false)} label="Конструктор отчёта по статистике" width={1100}>
        {(close) => (
          <div className={styles.dialog}>
            <div className={styles.header}>
              <div>
                <p className={styles.eyebrow}>Статистика</p>
                <h2 className={styles.title}>Настройте отчёт</h2>
                <p className={styles.lead}>Выберите состав полей и студентов, которые попадут в XLSX.</p>
              </div>
              <button type="button" className={styles.close} onClick={close} aria-label="Закрыть">
                <CloseIcon />
              </button>
            </div>

            <section className={styles.filters} aria-labelledby="report-scope-title">
              <div className={styles.sectionHead}>
                <h3 id="report-scope-title">Для кого сформировать</h3>
                <p>Период берётся из фильтра страницы статистики.</p>
              </div>
              <div className={styles.filterGrid}>
                <Select
                  label="Срез отчёта"
                  value={scope}
                  options={SCOPE_OPTIONS}
                  onChange={(event) => setScope(event.target.value as ReportScope)}
                />
                {scope === "course" && (
                  <Select label="Курс" value={course} options={COURSE_OPTIONS} onChange={(event) => setCourse(event.target.value)} />
                )}
                {scope === "group" && (
                  <Select
                    label="Группа"
                    value={group}
                    placeholder="Выберите группу"
                    options={groups.map((item) => ({ value: item.groupName, label: `${item.groupName} · ${item.course} курс` }))}
                    onChange={(event) => setGroup(event.target.value)}
                  />
                )}
                {scope === "student" && (
                  <>
                    <Input
                      label="Поиск студента"
                      value={studentSearch}
                      placeholder="Фамилия, имя, почта или группа"
                      hint="Введите не менее двух символов"
                      onChange={(event) => {
                        setStudentSearch(event.target.value);
                        setStudentId("");
                      }}
                    />
                    <Select
                      label="Студент"
                      value={studentId}
                      placeholder={studentsLoading ? "Ищем…" : "Выберите студента"}
                      options={(students?.items ?? []).map((student) => ({
                        value: student.id,
                        label: `${student.lastName} ${student.firstName}${student.studentProfile ? ` · ${student.studentProfile.groupName}` : ""}`,
                      }))}
                      disabled={trimmedSearch.length < 2 || studentsLoading}
                      onChange={(event) => setStudentId(event.target.value)}
                    />
                  </>
                )}
              </div>
            </section>

            <section aria-labelledby="report-fields-title">
              <div className={styles.fieldsHeader}>
                <div className={styles.sectionHead}>
                  <h3 id="report-fields-title">Поля отчёта</h3>
                  <p>В файл попадут только отмеченные колонки.</p>
                </div>
                <div className={styles.selectionActions}>
                  <button type="button" onClick={() => setSelected(ADMIN_STATS_REPORT_FIELDS)}>Выбрать все</button>
                  <button type="button" onClick={() => setSelected([])}>Снять выбор</button>
                </div>
              </div>
              <div className={styles.groups}>
                {ADMIN_STATS_REPORT_GROUPS.map((fieldsGroup) => (
                  <fieldset key={fieldsGroup.title} className={styles.group}>
                    <legend>{fieldsGroup.title}</legend>
                    <div className={styles.fieldsList}>
                      {fieldsGroup.fields.map((field) => (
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
            </section>

            <section className={styles.preview} aria-labelledby="admin-report-preview-title">
              <div className={styles.previewHead}>
                <div>
                  <h3 id="admin-report-preview-title">Предпросмотр XLSX</h3>
                  <p>Первые строки отчёта с текущими фильтрами.</p>
                </div>
                {preview && <span>Показано до 8 из {preview.total}</span>}
              </div>
              {!filtersReady ? (
                <p className={styles.previewState}>Сначала выберите {scope === "student" ? "студента" : "группу"}.</p>
              ) : previewLoading ? (
                <p className={styles.previewState}>Загружаем реальные данные…</p>
              ) : previewError ? (
                <Alert>{previewError}</Alert>
              ) : orderedSelected.length === 0 ? (
                <p className={styles.previewState}>Выберите хотя бы одно поле — здесь появится таблица.</p>
              ) : preview && preview.rows.length === 0 ? (
                <p className={styles.previewState}>По выбранным условиям студентов не найдено.</p>
              ) : visibleColumns.length > 0 && preview ? (
                <div className={styles.previewScroll}>
                  <table>
                    <thead>
                      <tr>{visibleColumns.map((column) => <th key={column.field}>{column.header}</th>)}</tr>
                    </thead>
                    <tbody>
                      {preview.rows.map((row, rowIndex) => (
                        <tr key={rowIndex}>
                          {visibleColumns.map((column) => <td key={column.field}>{String(row[column.index] ?? "") || "—"}</td>)}
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              ) : null}
            </section>

            {error && <Alert>{error}</Alert>}
            <div className={styles.footer}>
              <span className={styles.count}>Выбрано полей: {selected.length}</span>
              <div className={styles.footerActions}>
                <Button variant="outline" onClick={close} disabled={loading}>Отмена</Button>
                <Button
                  rightIcon={<ArrowDownIcon />}
                  onClick={() => void download(close)}
                  disabled={loading || selected.length === 0 || !filtersReady}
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
