import type { Meta, StoryObj } from "@storybook/react-vite";
import { AchievementsCard } from "./AchievementsCard";

const meta = {
  title: "Widgets/AchievementsCard",
  component: AchievementsCard,
  tags: ["autodocs"],
  parameters: { layout: "padded" },
  args: { items: [], total: 10, moreHref: "/achievements" },
  decorators: [(Story) => <div style={{ width: 456 }}><Story /></div>],
} satisfies Meta<typeof AchievementsCard>;

export default meta;
type Story = StoryObj<typeof meta>;

/** Ещё ничего не получено */
export const Empty: Story = {};

const unlocked = { hidden: false, unlocked: true, progress: 1, target: 1 } as const;

/** Последние полученные - сверху */
export const WithAchievements: Story = {
  args: {
    items: [
      { ...unlocked, id: "first-step", icon: "flag", title: "Первый шаг", description: "Посети первое мероприятие", unlockedAt: "2026-09-05T15:00:00Z" },
      { ...unlocked, id: "volunteer", icon: "heart", title: "Доброе сердце", description: "Посети 3 волонтёрских мероприятия", unlockedAt: "2026-10-12T15:00:00Z" },
      { ...unlocked, id: "early-bird", icon: "sunrise", hidden: true, title: "Ранняя пташка", description: "Приди на мероприятие, которое начинается раньше 10 утра", unlockedAt: "2026-10-20T10:00:00Z" },
    ],
  },
};
