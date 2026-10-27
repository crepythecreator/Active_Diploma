import { useState } from "react";
import { ArrowDownIcon } from "@/shared/ui";
import { formatPercent, type EventStats } from "../lib/eventStats";
import styles from "./EventStats.module.css";

const PREVIEW = 6;

/** «По группам»: записались, пришли, не пришли, явка; больше записавшихся - выше, первые 6 и «Все группы» */
export function GroupsTable({ rows }: { rows: EventStats["byGroup"] }) {
  const [expanded, setExpanded] = useState(false);
  const shown = expanded ? rows : rows.slice(0, PREVIEW);

  return (
    <section className={styles.card} aria-labelledby="by-group-title">
      <div className={styles.cardHead}>
        <h2 id="by-group-title" className={styles.cardTitle}>
          По группам
        </h2>
        <span className={styles.caption}>{rows.length} в списке</span>
      </div>
      {rows.length === 0 ? (
        <p className={styles.empty}>Никто не записался.</p>
      ) : (
        <>
          <table className={styles.table}>
            <thead>
              <tr>
                <th scope="col">Группа</th>
                <th scope="col">Записались</th>
                <th scope="col">Пришли</th>
                <th scope="col">Не пришли</th>
                <th scope="col">Явка</th>
              </tr>
            </thead>
            <tbody>
              {shown.map((r) => (
                <tr key={r.groupName ?? ""}>
                  <th scope="row">{r.groupName ?? "Без группы"}</th>
                  <td>{r.registered}</td>
                  <td>{r.attended}</td>
                  <td>{r.missed}</td>
                  <td>{formatPercent(r.attended / r.registered)}</td>
                </tr>
              ))}
            </tbody>
          </table>
          {rows.length > PREVIEW && (
            <button type="button" className={styles.textLink} onClick={() => setExpanded((v) => !v)}>
              {expanded ? "Свернуть" : `Все группы · ${rows.length}`}
              <ArrowDownIcon className={expanded ? styles.flipped : undefined} />
            </button>
          )}
        </>
      )}
    </section>
  );
}
