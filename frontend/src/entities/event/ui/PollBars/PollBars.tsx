import { plural } from "@/shared/lib";
import { CheckIcon } from "@/shared/ui";
import { votePercent } from "../../model/poll";
import styles from "./PollBars.module.css";

export interface PollBarsProps {
  options: { id: string; text: string; votes: number | null }[];
  /** Проголосовавших - доля варианта считается от них */
  voters: number;
  /** Свой выбор - отмечается галочкой */
  myOptionIds?: string[];
  /** lg - главный блок страницы голосования: крупнее текст и полосы */
  size?: "md" | "lg";
  className?: string;
}

/**
 * Результаты голосования полосами: вариант, голоса и доля; лидер (лидеры) - цветом, свой выбор - галочкой.
 * Подписи - текстом, а не только цветом; полоса - для глаза (aria-hidden), числа читаются рядом.
 */
export function PollBars({ options, voters, myOptionIds = [], size = "md", className }: PollBarsProps) {
  const max = Math.max(0, ...options.map((o) => o.votes ?? 0));
  return (
    <ul className={[styles.list, size === "lg" && styles.lg, className].filter(Boolean).join(" ")}>
      {options.map((option) => {
        const votes = option.votes ?? 0;
        const percent = votePercent(votes, voters);
        const mine = myOptionIds.includes(option.id);
        const leader = max > 0 && votes === max;
        return (
          <li key={option.id} className={[styles.item, leader && styles.leader].filter(Boolean).join(" ")}>
            <div className={styles.head}>
              <span className={styles.text}>
                {option.text}
                {mine && (
                  <span className={styles.mine}>
                    <CheckIcon width={12} height={12} aria-hidden="true" /> ваш выбор
                  </span>
                )}
              </span>
              <span className={styles.value}>
                {percent}% · {votes} {plural(votes, ["голос", "голоса", "голосов"])}
              </span>
            </div>
            <div className={styles.track} aria-hidden="true">
              <div className={styles.fill} style={{ width: `${percent}%` }} />
            </div>
          </li>
        );
      })}
    </ul>
  );
}
