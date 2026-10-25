import type { Decorator, Meta, StoryObj } from "@storybook/react-vite";
import { useState } from "react";
import type { EventsSort } from "@/entities/event";
import { monthOptions } from "@/shared/lib";
import { ALL_CATEGORIES, EventsCatalogHeader } from "./EventsCatalogHeader";

const CATEGORIES = [
  { id: "community", name: "Сообщество" },
  { id: "volunteer", name: "Волонтёрство" },
  { id: "science", name: "Наука" },
  { id: "career", name: "Карьера" },
  { id: "culture", name: "Культура" },
  { id: "sport", name: "Спорт" },
];
const MONTHS = monthOptions(6);

/** Состояние фильтров живёт в истории, чтобы всё кликалось */
function Stateful() {
  const [query, setQuery] = useState("");
  const [month, setMonth] = useState(MONTHS[0].value);
  const [categoryId, setCategoryId] = useState(ALL_CATEGORIES);
  const [sort, setSort] = useState<EventsSort>("date_asc");
  const [refreshing, setRefreshing] = useState(false);
  return (
    <EventsCatalogHeader
      query={query}
      onQueryChange={setQuery}
      month={month}
      months={MONTHS}
      onMonthChange={setMonth}
      categories={CATEGORIES}
      categoryId={categoryId}
      onCategoryChange={setCategoryId}
      totalCount={6}
      resultsCount={categoryId === ALL_CATEGORIES ? 6 : 1}
      sort={sort}
      onSortChange={setSort}
      refreshing={refreshing}
      onRefresh={() => {
        setRefreshing(true);
        setTimeout(() => setRefreshing(false), 1200);
      }}
    />
  );
}

const meta = {
  title: "Widgets/EventsCatalogHeader",
  component: EventsCatalogHeader,
  tags: ["autodocs"],
  parameters: { layout: "padded" },
  render: () => <Stateful />,
} satisfies Meta<typeof EventsCatalogHeader>;

export default meta;
type Story = StoryObj<typeof meta>;

const width = (w: number | string): Decorator => (Story) => <div style={{ width: w, maxWidth: "100%" }}><Story /></div>;

// args не используются (рендер со своим состоянием), но обязательны по типам
const args = {} as Story["args"];

export const Desktop: Story = { args, decorators: [width(1312)] };
export const Mobile: Story = { args, decorators: [width(350)] };
