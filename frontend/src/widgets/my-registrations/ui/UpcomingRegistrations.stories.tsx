import type { Meta, StoryObj } from "@storybook/react-vite";
import { useState } from "react";
import { MemoryRouter } from "react-router-dom";
import { UpcomingRegistrations } from "./UpcomingRegistrations";

const ITEMS = [
  { id: "e1", title: "Университет, который мы создаём", startsAt: "2026-10-28T16:00:00+03:00", endsAt: "2026-10-28T19:00:00+03:00", location: "Коворкинг «Точка», корпус Б" },
  { id: "e2", title: "Мастер-класс по видеомонтажу", startsAt: "2026-10-31T15:00:00+03:00", endsAt: "2026-10-31T17:30:00+03:00", location: "Медиацентр" },
];

const meta = {
  title: "Widgets/UpcomingRegistrations",
  component: UpcomingRegistrations,
  tags: ["autodocs"],
  parameters: { layout: "padded" },
  args: { items: ITEMS },
  decorators: [
    (Story) => (
      <MemoryRouter>
        <div style={{ width: 464 }}>
          <Story />
        </div>
      </MemoryRouter>
    ),
  ],
} satisfies Meta<typeof UpcomingRegistrations>;

export default meta;
type Story = StoryObj<typeof meta>;

/** Отмена убирает мероприятие из списка */
export const Default: Story = {
  render: (args) => {
    const [items, setItems] = useState(args.items);
    return <UpcomingRegistrations {...args} items={items} onCancel={(id) => setItems((list) => list.filter((i) => i.id !== id))} />;
  },
};

export const CancelError: Story = {
  args: { onCancel: () => {}, error: { eventId: "e1", message: "Мероприятие уже началось — отменить запись нельзя" } },
};

export const Empty: Story = { args: { items: [] } };
