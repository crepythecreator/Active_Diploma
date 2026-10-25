import type { Meta, StoryObj } from "@storybook/react-vite";
import { MemoryRouter } from "react-router-dom";
import { NotificationCard } from "./NotificationCard";

const meta = {
  title: "Entities/NotificationCard",
  component: NotificationCard,
  tags: ["autodocs"],
  args: {
    notification: {
      id: "n1",
      type: "ORGANIZER_MESSAGE",
      title: "Сообщение организатора · Лаборатория студенческих идей",
      body: "Встречаемся у входа в корпус Б в 15:50.\nНе забудьте студенческий!",
      eventId: "e1",
      createdAt: new Date(Date.now() - 20 * 60 * 1000).toISOString(),
      isRead: false,
    },
    eventHref: "/events/e1",
    onRead: () => {},
  },
  decorators: [(Story) => <MemoryRouter><div style={{ maxWidth: 720 }}><Story /></div></MemoryRouter>],
} satisfies Meta<typeof NotificationCard>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Unread: Story = {};
export const Read: Story = { args: { notification: { ...meta.args.notification, isRead: true } } };
export const Registration: Story = {
  args: {
    notification: { ...meta.args.notification, type: "REGISTRATION_CONFIRMED", title: "Вы записаны на мероприятие", body: "«Лаборатория студенческих идей»", isRead: true },
  },
};
