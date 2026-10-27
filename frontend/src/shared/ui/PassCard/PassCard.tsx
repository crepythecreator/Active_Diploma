import { CheckIcon } from "../icons";
import { Barcode } from "./Barcode";
import styles from "./PassCard.module.css";

export interface PassCardStat {
  label: string;
  value: string;
}

export interface PassCardProps {
  /** Вуз в шапке: «Северный университет» */
  organization: string;
  firstName: string;
  lastName: string;
  /** Фото; без него показываются инициалы */
  photoUrl?: string | null;
  /** Метка с точкой: «Активист · уровень 2», «Организатор событий» */
  badge?: string;
  /** Строки под именем; первая - основная, остальные приглушённые */
  details?: string[];
  /** Пары справа (ПК) / внизу (телефон): Группа, Курс или Роль, Сезон */
  stats?: PassCardStat[];
  /** Подпись нижней части: «Пропуск активиста / 2026–2027» */
  passLabel: string;
  /** Крупный текст внизу: номер пропуска или «Полномочия подтверждены» */
  passValue: string;
  /** Галочка перед passValue */
  verified?: boolean;
  /** Строка для рисунка штрихкода; по умолчанию passValue */
  code?: string;
  className?: string;
}

/**
 * Карточка-пропуск студента или организатора. Растягивается на ширину родителя;
 * раскладка ПК / телефон переключается по ширине самой карточки (container query, 640px).
 */
export function PassCard({
  organization,
  firstName,
  lastName,
  photoUrl,
  badge,
  details = [],
  stats = [],
  passLabel,
  passValue,
  verified = false,
  code,
  className,
}: PassCardProps) {
  const initials = `${firstName.charAt(0)}${lastName.charAt(0)}`.toUpperCase();

  return (
    <article className={[styles.root, className].filter(Boolean).join(" ")}>
      <div className={styles.card}>
        <div className={styles.top}>
          <div className={styles.org}>{organization}</div>

          {badge && (
            <div className={styles.badge}>
              <span className={styles.dot} aria-hidden="true" />
              {badge}
            </div>
          )}

          <div className={styles.avatar}>
            {photoUrl ? (
              <img src={photoUrl} alt={`${firstName} ${lastName}`} />
            ) : (
              <span className={styles.initials} aria-hidden="true">
                {initials}
              </span>
            )}
          </div>

          <h2 className={styles.name}>
            <span>{firstName}</span> <span>{lastName}</span>
          </h2>

          {details.length > 0 && (
            <div className={styles.details}>
              {details.map((line, i) => (
                <div key={i} className={i === 0 ? styles.detailMain : styles.detailMuted}>
                  {line}
                </div>
              ))}
            </div>
          )}

          {stats.length > 0 && (
            <dl className={styles.stats}>
              {stats.map((s) => (
                <div key={s.label} className={styles.stat}>
                  <dt>{s.label}</dt>
                  <dd>{s.value}</dd>
                </div>
              ))}
            </dl>
          )}
        </div>

        <div className={styles.bottom}>
          <div className={styles.pass}>
            <div className={styles.passLabel}>{passLabel}</div>
            <div className={styles.passValue}>
              {verified && <CheckIcon className={styles.check} />}
              {passValue}
            </div>
          </div>
          <Barcode className={styles.barcode} value={code ?? passValue} />
        </div>
      </div>
    </article>
  );
}
