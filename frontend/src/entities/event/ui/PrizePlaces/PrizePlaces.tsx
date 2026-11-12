import { placeLabel } from "../../model/prizes";
import type { PrizePlace } from "../../model/types";
import styles from "./PrizePlaces.module.css";

export interface PrizePlacesProps {
  /** Призы ([0] - за 1 место); призёры - из places, если уже назначены */
  prizes: string[];
  places?: PrizePlace[];
  /** Призёров показывать (после мероприятия); до - только призы */
  showWinners?: boolean;
  className?: string;
}

/**
 * Призовые места: медаль с номером (золото, серебро, бронза - и текстом «1 место», не только цветом), приз и -
 * когда назначены - призёры. На одно место может быть команда.
 */
export function PrizePlaces({ prizes, places = [], showWinners = true, className }: PrizePlacesProps) {
  return (
    <ol className={[styles.list, className].filter(Boolean).join(" ")}>
      {prizes.map((prize, i) => {
        const place = i + 1;
        const winners = places.find((p) => p.place === place)?.winners ?? [];
        return (
          <li key={place} className={[styles.item, styles[`place${place}`]].join(" ")}>
            <span className={styles.medal} aria-hidden="true">
              {place}
            </span>
            <div className={styles.body}>
              <span className={styles.label}>{placeLabel(place)}</span>
              <span className={styles.prize}>{prize}</span>
              {showWinners && winners.length > 0 && (
                <ul className={styles.winners} aria-label={`Призёры: ${placeLabel(place)}`}>
                  {winners.map((w) => (
                    <li key={w.userId}>
                      {w.lastName} {w.firstName}
                      {w.groupName && <span className={styles.group}> · {w.groupName}</span>}
                    </li>
                  ))}
                </ul>
              )}
            </div>
          </li>
        );
      })}
    </ol>
  );
}
