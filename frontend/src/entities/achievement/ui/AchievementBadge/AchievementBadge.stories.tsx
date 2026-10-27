import type { Meta, StoryObj } from "@storybook/react-vite";
import { AchievementBadge } from "./AchievementBadge";

const meta = {
  title: "Entities/AchievementBadge",
  component: AchievementBadge,
  tags: ["autodocs"],
  parameters: { layout: "padded" },
  decorators: [(Story) => <div style={{ width: 280 }}><Story /></div>],
  args: {
    achievement: {
      id: "regular",
      title: "Завсегдатай",
      description: "Посети 5 мероприятий",
      icon: "calendar",
      hidden: false,
      unlocked: true,
      unlockedAt: "2026-10-24T18:00:00Z",
      progress: 5,
      target: 5,
    },
  },
} satisfies Meta<typeof AchievementBadge>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Unlocked: Story = {};

export const InProgress: Story = {
  args: { achievement: { ...meta.args.achievement, unlocked: false, unlockedAt: null, progress: 3 } },
};

export const Secret: Story = {
  args: {
    achievement: {
      id: "early-bird",
      title: "Секретное достижение",
      description: "Условие откроется вместе с наградой",
      icon: "secret",
      hidden: true,
      unlocked: false,
      unlockedAt: null,
      progress: 0,
      target: 1,
    },
  },
};

export const SecretUnlocked: Story = {
  args: {
    achievement: {
      id: "early-bird",
      title: "Ранняя пташка",
      description: "Приди на мероприятие, которое начинается раньше 10 утра",
      icon: "sunrise",
      hidden: true,
      unlocked: true,
      unlockedAt: "2026-10-20T10:00:00Z",
      progress: 1,
      target: 1,
    },
  },
};
