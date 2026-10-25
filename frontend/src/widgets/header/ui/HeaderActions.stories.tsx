import type { Meta, StoryObj } from "@storybook/react-vite";
import { useState } from "react";
import { MemoryRouter } from "react-router-dom";
import type { AppNotification } from "@/entities/notification";
import { HeaderActions } from "./HeaderActions";

const minutesAgo = (m: number) => new Date(Date.now() - m * 60000).toISOString();

const NOTIFICATIONS: AppNotification[] = [
  { id: "1", type: "ATTENDANCE_MARKED", title: "Посещение подтверждено", body: "«День донора» — начислено 60 баллов", createdAt: minutesAgo(5), isRead: false },
  { id: "2", type: "EVENT_UPDATED", title: "Изменилось время мероприятия", body: "«Осенний субботник» перенесён на 10:00", createdAt: minutesAgo(180), isRead: false },
  { id: "3", type: "REGISTRATION_CONFIRMED", title: "Вы записаны на мероприятие", body: "«Медиалаб: рассказываем об университете»", createdAt: minutesAgo(60 * 26), isRead: true },
  { id: "4", type: "ROLE_CHANGED", title: "Вам выданы права организатора", createdAt: minutesAgo(60 * 24 * 9), isRead: true },
];

const meta = {
  title: "Widgets/Header/HeaderActions",
  component: HeaderActions,
  tags: ["autodocs"],
  parameters: { layout: "padded" },
  decorators: [
    (Story) => (
      <MemoryRouter>
        <div style={{ display: "flex", justifyContent: "flex-end", alignItems: "flex-start", minHeight: 560 }}>
          <Story />
        </div>
      </MemoryRouter>
    ),
  ],
} satisfies Meta<typeof HeaderActions>;

export default meta;
type Story = StoryObj<typeof meta>;

/** Нажмите на колокольчик или на имя. Узкое окно (≤640px) — вид для телефона, панели выезжают снизу */
export const Interactive: Story = {
  args: {
    user: { firstName: "Аня", lastName: "Смирнова", subtitle: "Студент · РК-302" },
    notifications: { notifications: NOTIFICATIONS },
  },
  render: (args) => {
    const [items, setItems] = useState(NOTIFICATIONS);
    const read = (id: string) => setItems((list) => list.map((n) => (n.id === id ? { ...n, isRead: true } : n)));
    return (
      <HeaderActions
        user={{ ...args.user, onLogout: () => alert("Выход") }}
        notifications={{
          notifications: items,
          onItemClick: (n) => read(n.id),
          onReadAll: () => setItems((list) => list.map((n) => ({ ...n, isRead: true }))),
        }}
      />
    );
  },
};

export const Organizer: Story = {
  args: {
    user: { firstName: "Елена", lastName: "Волкова", subtitle: "Организатор · Координатор" },
    notifications: { notifications: [] },
  },
};
