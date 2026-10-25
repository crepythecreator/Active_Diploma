import { useId, useLayoutEffect, useRef, useState } from "react";
import { ParticipationRow, type ParticipationItem } from "@/entities/registration";
import { ArrowDownIcon, Card } from "@/shared/ui";
import styles from "./ParticipationHistory.module.css";

export interface ParticipationHistoryProps {
  /** Загруженные записи (могут быть все или только первая порция) */
  items: ParticipationItem[];
  /** Всего записей у студента; по умолчанию — items.length */
  total?: number;
  /** Сколько строк видно в свёрнутом виде */
  collapsedCount?: number;
  /** Вызывается при разворачивании, если загружено меньше, чем total (догрузить с сервера) */
  onExpand?: () => void;
  /** Начальное состояние */
  defaultExpanded?: boolean;
  /** Максимальная высота развёрнутого списка, px; дальше — прокрутка внутри карточки */
  maxListHeight?: number;
  /** Текст, когда записей нет */
  emptyText?: string;
  className?: string;
}

/**
 * История участия студента: шапка таблицы, строки и подвал «Показано N из M».
 * Разворачивание/сворачивание работает внутри виджета; кнопки нет, если всё помещается.
 */
export function ParticipationHistory({
  items,
  total = items.length,
  collapsedCount = 5,
  onExpand,
  defaultExpanded = false,
  maxListHeight = 720,
  emptyText = "Здесь появятся мероприятия, в которых ты участвуешь",
  className,
}: ParticipationHistoryProps) {
  const [expanded, setExpanded] = useState(defaultExpanded);
  const [heights, setHeights] = useState<{ full: number; collapsed: number } | null>(null);
  // До первого замера анимации нет, чтобы список не «выезжал» при загрузке страницы
  const [animated, setAnimated] = useState(false);
  const [atEnd, setAtEnd] = useState(false);
  const rootRef = useRef<HTMLDivElement>(null);
  const viewportRef = useRef<HTMLDivElement>(null);
  const listRef = useRef<HTMLUListElement>(null);
  const listId = useId();

  const shownCount = expanded ? items.length : Math.min(collapsedCount, items.length);
  const canToggle = total > collapsedCount;

  // Замер высоты всего списка и первых collapsedCount строк; пересчёт при изменении ширины
  // (строки перестраиваются container query) и при догрузке записей
  useLayoutEffect(() => {
    const list = listRef.current;
    if (!list) return;

    const measure = () => {
      const rows = list.children;
      const last = rows[Math.min(collapsedCount, rows.length) - 1] as HTMLElement | undefined;
      setHeights({
        full: list.offsetHeight,
        collapsed: last ? last.offsetTop + last.offsetHeight : 0,
      });
    };

    measure();
    const frame = requestAnimationFrame(() => setAnimated(true));
    const observer = new ResizeObserver(measure);
    observer.observe(list);
    return () => {
      cancelAnimationFrame(frame);
      observer.disconnect();
    };
  }, [items.length, collapsedCount]);

  const toggle = () => {
    if (expanded) {
      viewportRef.current?.scrollTo({ top: 0 });
      setAtEnd(false);
      setExpanded(false);
      // Если начало блока ушло за верх экрана — вернуть его в поле зрения
      const top = rootRef.current?.getBoundingClientRect().top ?? 0;
      if (top < 0) rootRef.current?.scrollIntoView({ block: "start", behavior: "smooth" });
      return;
    }
    setExpanded(true);
    if (items.length < total) onExpand?.();
  };

  const scrollable = expanded && heights !== null && heights.full > maxListHeight;

  // Затухание внизу показывает, что список прокручивается дальше; пропадает в самом конце
  const onScroll = () => {
    const el = viewportRef.current;
    if (el) setAtEnd(el.scrollTop + el.clientHeight >= el.scrollHeight - 2);
  };
  const viewportHeight =
    heights === null ? undefined : expanded ? Math.min(heights.full, maxListHeight) : heights.collapsed;

  return (
    <Card ref={rootRef} className={[styles.root, className].filter(Boolean).join(" ")}>
      <div className={styles.head} aria-hidden="true">
        <span>Дата</span>
        <span>Мероприятие / роль</span>
        <span className={styles.headRight}>Участие</span>
      </div>

      {items.length === 0 ? (
        <div className={styles.empty}>{emptyText}</div>
      ) : (
        <div className={[styles.frame, scrollable && !atEnd && styles.fade].filter(Boolean).join(" ")}>
          <div
            ref={viewportRef}
            onScroll={scrollable ? onScroll : undefined}
            className={[styles.viewport, animated && styles.animated, scrollable && styles.scrollable]
              .filter(Boolean)
              .join(" ")}
            style={{ height: viewportHeight }}
          >
            <ul ref={listRef} id={listId} className={styles.list}>
              {items.map((item, index) => (
                // Скрытые строки недоступны с клавиатуры и для скринридеров
                <li key={item.id} className={styles.item} inert={!expanded && index >= collapsedCount}>
                  <ParticipationRow item={item} />
                </li>
              ))}
            </ul>
          </div>
        </div>
      )}

      {total > 0 && (
        <div className={styles.footer}>
          <span>
            Показано {shownCount} из {total}
          </span>
          {canToggle && (
            <button
              type="button"
              className={styles.more}
              aria-expanded={expanded}
              aria-controls={listId}
              onClick={toggle}
            >
              {expanded ? "Свернуть" : "Вся история"}
              <ArrowDownIcon className={expanded ? styles.arrowUp : undefined} />
            </button>
          )}
        </div>
      )}
    </Card>
  );
}
