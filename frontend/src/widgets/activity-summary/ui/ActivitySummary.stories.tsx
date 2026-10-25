import type { Decorator, Meta, StoryObj } from "@storybook/react-vite";
import { ActivitySummary } from "./ActivitySummary";

const width =
  (px: number): Decorator =>
  (Story) => (
    <div style={{ width: px }}>
      <Story />
    </div>
  );

const meta = {
  title: "Widgets/ActivitySummary",
  component: ActivitySummary,
  tags: ["autodocs"],
  parameters: { layout: "padded" },
  args: {
    firstName: "Аня",
    eventsCount: 12,
    helpHours: 36,
    points: 480,
    nextLevel: { name: "Лидер", minPoints: 600, number: 4 },
  },
  decorators: [width(462)],
} satisfies Meta<typeof ActivitySummary>;

export default meta;
type Story = StoryObj<typeof meta>;

/** Как в макете */
export const Default: Story = {};

export const Mobile: Story = { decorators: [width(343)] };

/** Ещё не участвовал */
export const NewStudent: Story = {
  args: { eventsCount: 0, helpHours: 0, points: 0, nextLevel: { name: "Участник", minPoints: 100, number: 2 } },
};

/** Максимальный уровень: шкала заполнена, баллов до уровня нет */
export const MaxLevel: Story = {
  args: { eventsCount: 41, helpHours: 128, points: 1620, nextLevel: null },
};
