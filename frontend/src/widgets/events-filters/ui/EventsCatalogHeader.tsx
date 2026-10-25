import type { EventsSort } from "@/entities/event";
import { plural, seasonOf } from "@/shared/lib";
import {
  ArrowUpRightIcon,
  CalendarIcon,
  ChipGroup,
  Input,
  RefreshIcon,
  SearchIcon,
  Select,
  Skeleton,
  SortIcon,
} from "@/shared/ui";
import styles from "./EventsCatalogHeader.module.css";

/** Значение чипа «Все события» */
export const ALL_CATEGORIES = "all";

/** Ширины чипов-заглушек, пока категории месяца не пришли */
const CHIP_PLACEHOLDERS = [128, 96, 112, 84];

export interface EventsCatalogHeaderProps {
  /** Строка поиска */
  query: string;
  onQueryChange: (query: string) => void;

  /** Выбранный месяц «2026-10» и варианты для списка */
  month: string;
  months: { value: string; label: string }[];
  onMonthChange: (month: string) => void;

  /** Категории-направления; выбранная — id или ALL_CATEGORIES */
  categories: { id: string; name: string }[];
  categoryId: string;
  onCategoryChange: (categoryId: string) => void;

  /** Сколько событий за месяц во всех категориях (для «Все события · 6») */
  totalCount: number;
  /** Сколько показано после фильтров (для «6 событий») */
  resultsCount: number;

  sort: EventsSort;
  onSortChange: (sort: EventsSort) => void;

  /** «Обновить» — перезапросить список с сервера; без обработчика кнопка не показывается */
  onRefresh?: () => void;
  /** Идёт обновление: кнопка неактивна, иконка крутится */
  refreshing?: boolean;
  /** Список ещё не пришёл: вместо чипов и счётчика — заглушки того же размера */
  loading?: boolean;

  className?: string;
}

/**
 * Шапка каталога мероприятий: вступление, промо сезона, поиск, месяц, категории, заголовок списка и сортировка.
 * Раскладка зависит от ширины самого виджета (container query, 720px).
 */
export function EventsCatalogHeader({
  query,
  onQueryChange,
  month,
  months,
  onMonthChange,
  categories,
  categoryId,
  onCategoryChange,
  totalCount,
  resultsCount,
  sort,
  onSortChange,
  onRefresh,
  refreshing = false,
  loading = false,
  className,
}: EventsCatalogHeaderProps) {
  const season = seasonOf();

  return (
    <section
      className={[styles.root, className].filter(Boolean).join(" ")}
      aria-labelledby="events-catalog-title"
    >
      {/* container query не меняет стили самого контейнера — раскладка во внутренней обёртке */}
      <div className={styles.layout}>
        <div className={styles.intro}>
          <div className={styles.text}>
            <p className={styles.eyebrow}>
              Студенческая жизнь / {season.name} {season.year}
            </p>
            <h1 id="events-catalog-title" className={styles.title}>
              Мероприятия
            </h1>
            <p className={styles.lead}>Найди своих. Попробуй новое. Стань частью университета.</p>
          </div>

          <div className={styles.promo} aria-hidden="true">
            <ArrowUpRightIcon className={styles.promoArrow} />
            <div>
              <div className={styles.promoTitle}>Твоя {season.name.toLowerCase()}</div>
              <div className={styles.promoText}>за пределами пар</div>
            </div>
          </div>
        </div>

        <div className={styles.controls}>
          <Input
            className={styles.search}
            size="lg"
            type="search"
            icon={<SearchIcon />}
            placeholder="Название, тема или организатор"
            aria-label="Поиск мероприятий"
            value={query}
            onChange={(e) => onQueryChange(e.target.value)}
          />
          <Select
            className={styles.month}
            size="lg"
            icon={<CalendarIcon />}
            aria-label="Месяц"
            value={month}
            options={months}
            onChange={(e) => onMonthChange(e.target.value)}
          />
        </div>

        {loading ? (
          <div className={styles.chipsLoading} aria-hidden="true">
            {CHIP_PLACEHOLDERS.map((width, i) => (
              <Skeleton key={i} width={width} height={36} radius={18} />
            ))}
          </div>
        ) : (
          <ChipGroup
            label="Категории"
            value={categoryId}
            onChange={onCategoryChange}
            options={[
              { value: ALL_CATEGORIES, label: `Все события · ${totalCount}` },
              ...categories.map((c) => ({ value: c.id, label: c.name })),
            ]}
          />
        )}

        <div className={styles.results}>
          <div className={styles.resultsHead}>
            <h2 className={styles.resultsTitle}>Скоро в университете</h2>
            {loading ? (
              <Skeleton width={72} height={18} />
            ) : (
              <span className={styles.count} aria-live="polite">
                {resultsCount} {plural(resultsCount, ["событие", "события", "событий"])}
              </span>
            )}
          </div>
          <div className={styles.tools}>
            {onRefresh && (
              <button type="button" className={styles.tool} onClick={onRefresh} disabled={refreshing}>
                <RefreshIcon className={refreshing ? styles.spin : undefined} />
                {refreshing ? "Обновляем…" : "Обновить"}
              </button>
            )}
            <button
              type="button"
              className={styles.tool}
              onClick={() => onSortChange(sort === "date_asc" ? "date_desc" : "date_asc")}
            >
              По дате: {sort === "date_asc" ? "сначала ближайшие" : "сначала поздние"}
              <SortIcon className={sort === "date_desc" ? styles.sortFlipped : undefined} />
            </button>
          </div>
        </div>
      </div>
    </section>
  );
}
