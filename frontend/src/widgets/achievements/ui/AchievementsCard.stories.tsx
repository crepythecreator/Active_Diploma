import type { Meta, StoryObj } from "@storybook/react-vite";
import { AchievementsCard } from "./AchievementsCard";

const meta = {
  title: "Widgets/AchievementsCard",
  component: AchievementsCard,
  tags: ["autodocs"],
  parameters: { layout: "padded" },
  args: { items: [] },
  decorators: [(Story) => <div style={{ width: 456 }}><Story /></div>],
} satisfies Meta<typeof AchievementsCard>;

export default meta;
type Story = StoryObj<typeof meta>;

/** Сейчас: логики достижений ещё нет */
export const Empty: Story = {};

/** Как в макете — когда появится выдача достижений */
export const WithAchievements: Story = {
  args: {
    total: 8,
    items: [
      { id: "1", icon: "heart", title: "На тебя можно положиться", description: "36 часов волонтёрской помощи" },
      { id: "2", icon: "flag", title: "Первый проект", description: "Организовал(а) посвящение" },
      { id: "3", icon: "flame", title: "В ритме университета", description: "5 событий за один месяц" },
    ],
  },
};
