import type { Meta, StoryObj } from "@storybook/react-vite";
import { MemoryRouter } from "react-router-dom";
import { Header } from "./Header";

const minutesAgo = (m: number) => new Date(Date.now() - m * 60000).toISOString();

const meta = {
  title: "Widgets/Header/Header",
  component: Header,
  tags: ["autodocs"],
  parameters: { layout: "fullscreen" },
  args: {
    user: { firstName: "Аня", lastName: "Смирнова", subtitle: "Студент · РК-302", onLogout: () => {} },
    notifications: {
      notifications: [
        { id: "1", type: "ATTENDANCE_MARKED", title: "Посещение подтверждено", body: "«День донора» - начислено 60 баллов", createdAt: minutesAgo(5), isRead: false },
        { id: "2", type: "REGISTRATION_CONFIRMED", title: "Вы записаны на мероприятие", body: "«Медиалаб»", createdAt: minutesAgo(1500), isRead: true },
      ],
    },
  },
  decorators: [
    (Story) => (
      <MemoryRouter initialEntries={["/events"]}>
        <div style={{ minHeight: 600, background: "var(--color-page, #f4f3ef)" }}>
          <Story />
        </div>
      </MemoryRouter>
    ),
  ],
} satisfies Meta<typeof Header>;

export default meta;
type Story = StoryObj<typeof meta>;

/** Сузьте окно до 640px и меньше - шапка перестроится в мобильный вид. Вкладки переключаются по клику */
export const Default: Story = {};

export const Organizer: Story = {
  args: {
    user: { firstName: "Елена", lastName: "Волкова", subtitle: "Организатор", onLogout: () => {} },
    tabs: [
      { to: "/events", label: "Мероприятия" },
      { to: "/registrations", label: "Мои записи" },
      { to: "/organizer/events", label: "Мои события" },
    ],
    notifications: { notifications: [] },
  },
};

/** Максимальный набор вкладок: на телефоне строка прокручивается горизонтально без сжатия подписей. */
export const AllRoles: Story = {
  args: {
    user: { firstName: "Александр", lastName: "Смирнов", subtitle: "Студент · Организатор · Администратор", onLogout: () => {} },
    tabs: [
      { to: "/events", label: "Мероприятия" },
      { to: "/registrations", label: "Мои записи" },
      { to: "/organizer/events", label: "Мои события" },
      { to: "/admin", label: "Админ" },
    ],
    notifications: { notifications: [] },
  },
};

/** Пользователь не вошёл - кнопка «Войти» вместо колокольчика и профиля */
export const Guest: Story = {
  args: { user: undefined, notifications: { notifications: [] } },
};
