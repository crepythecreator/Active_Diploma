import type { Decorator, Meta, StoryObj } from "@storybook/react-vite";
import { PassCard } from "./PassCard";

// Заглушка фото для историй (без внешних запросов)
const PHOTO =
  "data:image/svg+xml;utf8," +
  encodeURIComponent(
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 160 200"><rect width="160" height="200" fill="#d9d4cc"/><circle cx="80" cy="78" r="34" fill="#8a6a55"/><path d="M20 200c6-46 30-70 60-70s54 24 60 70z" fill="#f4f3ef"/></svg>`,
  );

const meta = {
  title: "Shared/PassCard",
  component: PassCard,
  tags: ["autodocs"],
  parameters: { layout: "padded" },
} satisfies Meta<typeof PassCard>;

export default meta;
type Story = StoryObj<typeof meta>;

const student = {
  organization: "Приволжский филиал",
  firstName: "Анна",
  lastName: "Смирнова",
  badge: "Активист · уровень 2",
  details: ["Факультет медиа и коммуникаций", "Реклама и связи с общественностью"],
  stats: [
    { label: "Группа", value: "РК-302" },
    { label: "Курс", value: "3 курс" },
  ],
  passLabel: "Пропуск активиста / 2026–2027",
  passValue: "СУ · 024 081",
};

const organizer = {
  organization: "Северный университет",
  firstName: "Елена",
  lastName: "Волкова",
  badge: "Организатор событий",
  details: ["Студсовет × Центр развития университета", "campus@severuni.ru"],
  stats: [
    { label: "Роль", value: "Координатор" },
    { label: "Сезон", value: "Осень 2026" },
  ],
  passLabel: "Организатор / 2026–2027",
  passValue: "Полномочия подтверждены",
  verified: true,
  code: "ORG-elena-volkova",
};

const desktop: Decorator = (Story) => <div style={{ maxWidth: 1080 }}><Story /></div>;
const mobile: Decorator = (Story) => <div style={{ width: 460 }}><Story /></div>;

export const StudentDesktop: Story = { args: student, decorators: [desktop] };
export const StudentMobile: Story = { args: student, decorators: [mobile] };
export const OrganizerDesktop: Story = { args: organizer, decorators: [desktop] };
export const OrganizerMobile: Story = { args: organizer, decorators: [mobile] };

/** Без фото - инициалы */
export const StudentNoPhoto: Story = { args: { ...student, photoUrl: null }, decorators: [desktop] };

/** Потяните за угол рамки: карточка перестраивается по своей ширине */
export const Resizable: Story = {
  args: student,
  decorators: [
    (Story) => (
      <div style={{ resize: "horizontal", overflow: "auto", width: 900, minWidth: 320, maxWidth: "100%", padding: 4, outline: "1px dashed #b9bab3" }}>
        <Story />
      </div>
    ),
  ],
};
