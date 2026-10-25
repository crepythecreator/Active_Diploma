import { EventCard, EventCardSkeleton, useGetEventsQuery, usePrefetchEvent } from "@/entities/event";
import { useEventRegistration } from "@/features/event-register";
import { categoriesOf, filterEvents, filtersChanged, selectEventsFilters } from "@/features/events-search";
import { ALL_CATEGORIES, EventsCatalogHeader } from "@/widgets/events-filters";
import { eventPath, OPEN_AS_MODAL } from "@/shared/config";
import {
  formatMonthGenitive,
  monthOptions,
  monthRange,
  toMonthKey,
  useAppDispatch,
  useAppSelector,
} from "@/shared/lib";
import { Button, CheckCircleIcon } from "@/shared/ui";
import styles from "./EventsBoardPage.module.css";

const MONTHS = monthOptions(6);
/** Столько карточек-заглушек, пока события месяца не пришли */
const SKELETON_COUNT = 3;

/** Доска мероприятий: шапка каталога с фильтрами, список карточек, подсказка в конце */
export function EventsBoardPage() {
  const dispatch = useAppDispatch();
  const filters = useAppSelector(selectEventsFilters);

  // Месяц хранится в фильтрах как dateFrom/dateTo; по умолчанию — текущий
  const month = filters.dateFrom ? toMonthKey(new Date(filters.dateFrom)) : MONTHS[0].value;
  const range = monthRange(month);

  // С сервера — только события месяца (один запрос на месяц, дальше кэш);
  // категории для чипов, поиск и сортировка — по уже полученным карточкам, без запросов
  const monthEvents = useGetEventsQuery(range);
  const categories = categoriesOf(monthEvents.data ?? []);
  const sort = filters.sort ?? "date_asc";
  const items = filterEvents(monthEvents.data ?? [], { ...filters, sort });

  const { register, pendingEventId, errorEventId, errorMessage } = useEventRegistration();
  const prefetchEvent = usePrefetchEvent();

  const hasNarrowing = Boolean(filters.q || filters.categoryId);
  const resetNarrowing = () => dispatch(filtersChanged({ q: undefined, categoryId: undefined }));

  return (
    <div className={styles.page}>
      <EventsCatalogHeader
        query={filters.q ?? ""}
        onQueryChange={(q) => dispatch(filtersChanged({ q: q || undefined }))}
        month={month}
        months={MONTHS}
        // В другом месяце выбранной категории может не быть — сбрасываем её
        onMonthChange={(m) => dispatch(filtersChanged({ ...monthRange(m), categoryId: undefined }))}
        categories={categories}
        categoryId={filters.categoryId ?? ALL_CATEGORIES}
        onCategoryChange={(id) =>
          dispatch(filtersChanged({ categoryId: id === ALL_CATEGORIES ? undefined : id }))
        }
        totalCount={monthEvents.data?.length ?? 0}
        resultsCount={items.length}
        sort={sort}
        onSortChange={(next) => dispatch(filtersChanged({ sort: next }))}
        onRefresh={() => monthEvents.refetch()}
        refreshing={monthEvents.isFetching && !monthEvents.isLoading}
        loading={monthEvents.isLoading}
      />

      {monthEvents.isLoading ? (
        <ul className={styles.list} aria-busy="true" aria-label="Загружаем мероприятия">
          {Array.from({ length: SKELETON_COUNT }, (_, i) => (
            <li key={i}>
              <EventCardSkeleton />
            </li>
          ))}
        </ul>
      ) : monthEvents.isError ? (
        <div className={styles.state}>
          <p>Не удалось загрузить мероприятия.</p>
          <Button variant="outline" onClick={() => monthEvents.refetch()}>
            Повторить
          </Button>
        </div>
      ) : items.length === 0 ? (
        <div className={styles.state}>
          <p>
            {hasNarrowing ? "По вашему запросу ничего не нашлось." : "В этом месяце мероприятий пока нет."}
          </p>
          {hasNarrowing && (
            <Button variant="outline" onClick={resetNarrowing}>
              Сбросить поиск и категорию
            </Button>
          )}
        </div>
      ) : (
        <>
          <ul className={[styles.list, styles.appear].join(" ")}>
            {items.map((event) => (
              <li key={event.id}>
                <EventCard
                  event={event}
                  detailsHref={eventPath(event.id)}
                  detailsState={OPEN_AS_MODAL}
                  onParticipate={register}
                  participating={pendingEventId === event.id}
                  error={errorEventId === event.id ? errorMessage : undefined}
                  onDetailsIntent={prefetchEvent}
                />
              </li>
            ))}
          </ul>
          <p className={styles.end}>
            <CheckCircleIcon />
            {hasNarrowing
              ? "Это все события по вашему запросу."
              : `Это все события ${formatMonthGenitive(month)}. Новые встречи уже в планах.`}
          </p>
        </>
      )}
    </div>
  );
}
