import type { Meta, StoryObj } from "@storybook/react-vite";
import { useState } from "react";
import type { ParticipationItem } from "@/entities/registration";
import { ParticipationHistory } from "./ParticipationHistory";

const ITEMS: ParticipationItem[] = [
  { id: "1", date: "2026-10-14", title: "День донора", role: "Волонтёр", place: "Медицинский центр", status: "ATTENDED", points: 60 },
  { id: "2", date: "2026-10-09", title: "Медиалаб: рассказываем об университете", role: "Участник", place: "Медиацентр", status: "ATTENDED", points: 30 },
  { id: "3", date: "2026-10-03", title: "Осенний субботник", role: "Волонтёр", place: "Университетский парк", status: "ATTENDED", points: 50 },
  { id: "4", date: "2026-09-25", title: "Посвящение в студенты", role: "Организатор", place: "Большой зал", status: "ATTENDED", points: 100 },
  { id: "5", date: "2026-09-18", title: "Ярмарка студенческих объединений", role: "Участник", place: "Главный корпус", status: "ATTENDED", points: 30 },
];

const MORE: ParticipationItem[] = Array.from({ length: 7 }, (_, i) => ({
  id: `m${i}`,
  date: `2026-09-${String(15 - i * 2).padStart(2, "0")}`,
  title: `Мероприятие ${i + 6}`,
  role: "Участник",
  place: "Главный корпус",
  status: "ATTENDED" as const,
  points: 20,
}));

const meta = {
  title: "Widgets/ParticipationHistory",
  component: ParticipationHistory,
  tags: ["autodocs"],
  args: { items: [...ITEMS, ...MORE] },
  parameters: { layout: "padded"},
} satisfies Meta<typeof ParticipationHistory>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Desktop: Story = {
  decorators: [(Story) => <div style={{ maxWidth: 960 }}><Story /></div>],
};

export const Mobile: Story = {
  decorators: [(Story) => <div style={{ width: 360 }}><Story /></div>],
};

/** Потяните за правый нижний угол рамки: раскладка переключается по ширине блока */
export const Resizable: Story = {
  decorators: [
    (Story) => (
      <div style={{ resize: "horizontal", overflow: "auto", width: 720, minWidth: 300, maxWidth: "100%", padding: 4, outline: "1px dashed #b9bab3" }}>
        <Story />
      </div>
    ),
  ],
};

/** Сразу развёрнутый список: внизу «Свернуть ↑» */
export const Expanded: Story = {
  args: { defaultExpanded: true },
  decorators: Desktop.decorators,
};

/** Записей не больше, чем помещается в свёрнутом виде: кнопки нет */
export const FitsWithoutButton: Story = {
  args: { items: ITEMS.slice(0, 3) },
  decorators: Desktop.decorators,
};

/** Загружено 5 из 12: при разворачивании догружаются остальные (имитация запроса) */
export const LazyLoad: Story = {
  args: { items: ITEMS, total: 12 },
  render: (args) => {
    const [items, setItems] = useState(ITEMS);
    return (
      <ParticipationHistory
        {...args}
        items={items}
        onExpand={() => setTimeout(() => setItems([...ITEMS, ...MORE]), 500)}
      />
    );
  },
  decorators: Desktop.decorators,
};

/** 30 записей: развёрнутый список ограничен по высоте и прокручивается внутри */
export const ThirtyItems: Story = {
  args: {
    items: Array.from({ length: 30 }, (_, i) => ({
      id: `t${i}`,
      date: new Date(2026, 9, 28 - i).toISOString(),
      title: `Мероприятие ${i + 1}`,
      role: i % 3 === 0 ? "Волонтёр" : "Участник",
      place: "Главный корпус",
      status: "ATTENDED" as const,
      points: 10 + (i % 5) * 10,
    })),
    defaultExpanded: true,
  },
  decorators: Desktop.decorators,
};

export const Empty: Story = { args: { items: [], total: 0 }, decorators: Desktop.decorators };
