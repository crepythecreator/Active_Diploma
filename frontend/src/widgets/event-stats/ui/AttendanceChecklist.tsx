import { useState } from "react";
import type { EventDto } from "@/entities/event";
import type { EventParticipantDto } from "@/entities/registration";
import { useMarkAttendance, type AttendanceMark } from "@/features/event-mark-attendance";
import { plural } from "@/shared/lib";
import {
  Alert,
  ArrowDownIcon,
  Avatar,
  Button,
  CheckIcon,
  ChipGroup,
  CloseIcon,
  Input,
  Modal,
  ProgressBar,
  SearchIcon,
  Skeleton,
} from "@/shared/ui";
import styles from "./EventStats.module.css";

/** Столько строк видно на узком экране, пока список не развернули (число - и в EventStats.module.css) */
const PREVIEW = 8;

type Filter = "all" | "unmarked" | "attended" | "missed";

/** Массовая отметка: всем найденным без отметки - «пришли» или «не пришли» */
type BulkMark = Exclude<AttendanceMark, "REGISTERED">;

export interface AttendanceChecklistProps {
  event: Pick<EventDto, "id" | "points">;
  participants: EventParticipantDto[];
  isLoading: boolean;
  isError: boolean;
  onRetry: () => void;
}

/** Поиск без учёта регистра: «Мария Кузнецова», «Кузнецова Мария» или группа */
const matches = (p: EventParticipantDto, query: string) =>
  `${p.firstName} ${p.lastName} | ${p.lastName} ${p.firstName} | ${p.groupName ?? ""}`
    .toLowerCase()
    .includes(query.trim().toLowerCase());

const participantsCount = (n: number) => `${n} ${plural(n, ["участника", "участников", "участников"])}`;
const pointsText = (n: number) => `${n} ${plural(n, ["балл", "балла", "баллов"])}`;

/**
 * Отметка посещения списком: у строки две кнопки - «пришли» (✓) и «не пришли» (✕); нажатие на выбранную
 * снимает отметку. Сохраняется сразу (без ожидания ответа). Поиск по имени и группе, фильтры по отметке.
 * Внизу - массовая отметка найденных без отметки: «Пришли все» или «Остальные не пришли» (с подтверждением).
 */
export function AttendanceChecklist({ event, participants, isLoading, isError, onRetry }: AttendanceChecklistProps) {
  const [query, setQuery] = useState("");
  const [filter, setFilter] = useState<Filter>("all");
  const [confirming, setConfirming] = useState<BulkMark | null>(null);
  // Узкий экран: видны первые PREVIEW строк (скрывает CSS), чтобы графики не уезжали далеко вниз
  const [expanded, setExpanded] = useState(false);
  const { setAttendance, setAttendanceMany, bulkPending, error } = useMarkAttendance(event.id);

  const byStatus = (status: AttendanceMark) => participants.filter((p) => p.status === status);
  const attended = byStatus("ATTENDED");
  const missed = byStatus("MISSED");
  const unmarked = byStatus("REGISTERED");
  const source = { all: participants, unmarked, attended, missed }[filter];
  const found = source.filter((p) => matches(p, query));
  const toMark = found.filter((p) => p.status === "REGISTERED");
  const marked = attended.length + missed.length;
  const percent = participants.length > 0 ? (marked / participants.length) * 100 : 0;
  // Поиск или фильтр сужают список - массовая отметка касается только найденных
  const narrowed = Boolean(query) || filter !== "all";

  const toggle = (p: EventParticipantDto, status: BulkMark) =>
    void setAttendance(p, p.status === status ? "REGISTERED" : status);

  const markAll = async () => {
    if (confirming && (await setAttendanceMany(toMark, confirming))) setConfirming(null);
  };

  return (
    <section className={[styles.card, styles.checklist].join(" ")} aria-labelledby="checklist-title">
      <div className={styles.checklistHead}>
        <div className={styles.cardHead}>
          <h2 id="checklist-title" className={styles.cardTitle}>
            Отметка посещения
          </h2>
          <span className={styles.caption}>
            Отмечено {marked} из {participants.length}
          </span>
        </div>
        <ProgressBar value={percent} aria-label="Отмечено участников" />
        <p className={styles.hint}>
          ✓ - пришли{event.points > 0 && ` (начислится ${pointsText(event.points)})`}, ✕ - не пришли. Повторное нажатие
          снимает отметку.
        </p>
        <Input
          type="search"
          icon={<SearchIcon />}
          placeholder="Поиск по имени или группе"
          aria-label="Поиск участников"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
        />
        <ChipGroup
          label="Фильтр участников"
          value={filter}
          onChange={setFilter}
          options={[
            { value: "all", label: `Все · ${participants.length}` },
            { value: "unmarked", label: `Без отметки · ${unmarked.length}` },
            { value: "attended", label: `Пришли · ${attended.length}` },
            { value: "missed", label: `Не пришли · ${missed.length}` },
          ]}
        />
        {error && !confirming && <Alert>{error}</Alert>}
      </div>

      {isLoading ? (
        <div className={styles.checklistState} aria-busy="true">
          {[0, 1, 2, 3].map((i) => (
            <Skeleton key={i} height={52} radius={10} />
          ))}
        </div>
      ) : isError ? (
        <div className={styles.checklistState}>
          <Alert>
            Не удалось загрузить участников.{" "}
            <Button variant="text" onClick={onRetry}>
              Повторить
            </Button>
          </Alert>
        </div>
      ) : found.length === 0 ? (
        <p className={styles.empty}>
          {participants.length === 0
            ? "На мероприятие никто не записался."
            : filter === "unmarked" && !query
              ? "Все отмечены - отличная работа."
              : "Никого не нашли - проверьте запрос или фильтр."}
        </p>
      ) : (
        <ul className={[styles.checks, !expanded && styles.collapsed].filter(Boolean).join(" ")}>
          {found.map((p) => {
            const name = `${p.firstName} ${p.lastName}`;
            const meta = [p.groupName, p.course && `${p.course} курс`].filter(Boolean).join(" · ");
            return (
              <li key={p.userId} className={styles.check}>
                <Avatar firstName={p.firstName} lastName={p.lastName} photoUrl={p.avatarUrl} size={36} />
                <span className={styles.checkText}>
                  <span className={styles.checkName}>
                    {p.lastName} {p.firstName}
                  </span>
                  {meta && <span className={styles.checkMeta}>{meta}</span>}
                </span>
                <span className={styles.marks} role="group" aria-label={`Посещение: ${name}`}>
                  <button
                    type="button"
                    className={[styles.mark, styles.markAttended].join(" ")}
                    aria-pressed={p.status === "ATTENDED"}
                    aria-label={`${name}: пришли`}
                    title="Пришли"
                    disabled={bulkPending}
                    onClick={() => toggle(p, "ATTENDED")}
                  >
                    <CheckIcon width={18} height={18} />
                  </button>
                  <button
                    type="button"
                    className={[styles.mark, styles.markMissed].join(" ")}
                    aria-pressed={p.status === "MISSED"}
                    aria-label={`${name}: не пришли`}
                    title="Не пришли"
                    disabled={bulkPending}
                    onClick={() => toggle(p, "MISSED")}
                  >
                    <CloseIcon width={16} height={16} />
                  </button>
                </span>
              </li>
            );
          })}
        </ul>
      )}

      {found.length > PREVIEW && !isLoading && (
        <button type="button" className={[styles.textLink, styles.showAll].join(" ")} onClick={() => setExpanded((v) => !v)}>
          {expanded ? "Свернуть" : `Показать всех · ${found.length}`}
          <ArrowDownIcon className={expanded ? styles.flipped : undefined} />
        </button>
      )}

      {toMark.length > 0 && !isLoading && (
        <div className={styles.checklistFoot}>
          <Button
            variant="outline"
            fullWidth
            leftIcon={<CheckIcon width={16} height={16} />}
            onClick={() => setConfirming("ATTENDED")}
            disabled={bulkPending}
          >
            Пришли {narrowed ? "найденные" : "все"} · {toMark.length}
          </Button>
          {/* Кого-то уже отметили - «остальные»; иначе просто «не пришли» */}
          <Button
            variant="outline"
            fullWidth
            leftIcon={<CloseIcon width={14} height={14} />}
            onClick={() => setConfirming("MISSED")}
            disabled={bulkPending}
          >
            {marked > 0 && !narrowed ? "Остальные не пришли" : "Не пришли"} · {toMark.length}
          </Button>
        </div>
      )}

      <Modal open={confirming !== null} onClose={() => setConfirming(null)} label="Отметить без отметки" width={460}>
        {(close) => (
          <div className={styles.confirm}>
            <h2 className={styles.confirmTitle}>
              Отметить {participantsCount(toMark.length)} как {confirming === "MISSED" ? "не пришедших" : "пришедших"}?
            </h2>
            <p className={styles.confirmText}>
              {confirming === "MISSED"
                ? "Баллы им не начислятся."
                : event.points > 0
                  ? `Каждому начислится ${pointsText(event.points)}.`
                  : "Участие попадёт в их историю."}{" "}
              Уже поставленные отметки не изменятся, ошибочную можно снять в списке.
            </p>
            {error && <Alert>{error}</Alert>}
            <div className={styles.confirmActions}>
              <Button variant="outline" onClick={close}>
                Отмена
              </Button>
              <Button onClick={() => void markAll()} disabled={bulkPending}>
                {bulkPending ? "Отмечаем…" : "Отметить"}
              </Button>
            </div>
          </div>
        )}
      </Modal>
    </section>
  );
}
