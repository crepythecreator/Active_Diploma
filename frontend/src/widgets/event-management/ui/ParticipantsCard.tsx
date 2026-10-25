import { useState } from "react";
import { attendanceOpensAt, type EventDto } from "@/entities/event";
import type { EventParticipantDto } from "@/entities/registration";
import { useMarkAttendance } from "@/features/event-mark-attendance";
import { plural } from "@/shared/lib";
import { Alert, ArrowDownIcon, ChipGroup, Input, SearchIcon, Skeleton } from "@/shared/ui";
import { ParticipantRow } from "./ParticipantRow";
import styles from "./EventManagement.module.css";

export interface ParticipantsCardProps {
  event: Pick<EventDto, "id" | "startsAt">;
  participants: EventParticipantDto[];
  isLoading: boolean;
  isError: boolean;
  onRetry: () => void;
}

/** Сколько участников видно, пока список не развернули */
const PREVIEW_COUNT = 4;

type Filter = "all" | "unmarked";

/** Поиск без учёта регистра: «Мария Кузнецова», «Кузнецова Мария» или группа */
const matches = (p: EventParticipantDto, query: string) =>
  `${p.firstName} ${p.lastName} | ${p.lastName} ${p.firstName} | ${p.groupName ?? ""}`
    .toLowerCase()
    .includes(query.trim().toLowerCase());

/** «Участники»: поиск по имени или группе, фильтр «Не отмечены», первые 4 и «Все участники» */
export function ParticipantsCard({ event, participants, isLoading, isError, onRetry }: ParticipantsCardProps) {
  const [query, setQuery] = useState("");
  const [filter, setFilter] = useState<Filter>("all");
  const [expanded, setExpanded] = useState(false);
  const { setAttendance, pendingUserId, error } = useMarkAttendance(event.id);
  const attendanceOpen = attendanceOpensAt(event.startsAt) <= new Date();

  const unmarked = participants.filter((p) => p.status !== "ATTENDED");
  const found = (filter === "unmarked" ? unmarked : participants).filter((p) => matches(p, query));
  const shown = expanded ? found : found.slice(0, PREVIEW_COUNT);

  return (
    <section className={[styles.card, styles.participantsCard].join(" ")} aria-labelledby="participants-title">
      <div className={styles.participantsHead}>
        <div className={styles.cardHead}>
          <h2 id="participants-title" className={styles.cardTitleLarge}>
            Участники
          </h2>
          <span className={styles.caption}>
            {participants.length} {plural(participants.length, ["человек", "человека", "человек"])}
          </span>
        </div>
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
            { value: "unmarked", label: `Не отмечены · ${unmarked.length}` },
          ]}
        />
        {error && <Alert>{error}</Alert>}
      </div>

      {isLoading ? (
        <div className={styles.participantsState} aria-busy="true">
          {[0, 1, 2].map((i) => (
            <Skeleton key={i} height={44} />
          ))}
        </div>
      ) : isError ? (
        <div className={styles.participantsState}>
          <Alert>
            Не удалось загрузить участников.{" "}
            <button type="button" className={styles.inlineButton} onClick={onRetry}>
              Повторить
            </button>
          </Alert>
        </div>
      ) : found.length === 0 ? (
        <p className={styles.participantsEmpty}>
          {participants.length === 0 ? "Пока никто не записался." : "Никого не нашли — проверьте запрос или фильтр."}
        </p>
      ) : (
        <ul className={styles.participants}>
          {shown.map((p) => (
            <ParticipantRow
              key={p.userId}
              participant={p}
              attendanceOpen={attendanceOpen}
              pending={pendingUserId === p.userId}
              onAttendance={(attended) => setAttendance(p, attended)}
            />
          ))}
        </ul>
      )}

      {found.length > PREVIEW_COUNT && (
        <div className={styles.participantsFoot}>
          <span className={styles.caption}>
            Показано {shown.length} из {found.length}
          </span>
          <button type="button" className={styles.textLink} onClick={() => setExpanded((v) => !v)}>
            {expanded ? "Свернуть" : "Все участники"}
            <ArrowDownIcon className={expanded ? styles.flipped : undefined} />
          </button>
        </div>
      )}
    </section>
  );
}
