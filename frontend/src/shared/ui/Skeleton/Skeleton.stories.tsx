import type { Meta, StoryObj } from "@storybook/react-vite";
import { Skeleton } from "./Skeleton";

const meta = {
  title: "Shared/Skeleton",
  component: Skeleton,
  tags: ["autodocs"],
  args: { width: 240, height: 16 },
} satisfies Meta<typeof Skeleton>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Line: Story = {};
export const Chip: Story = { args: { width: 120, height: 36, radius: 18 } };
export const Text: Story = {
  render: () => (
    <div style={{ display: "flex", flexDirection: "column", gap: 10, width: 360 }}>
      <Skeleton width="70%" height={28} />
      <Skeleton />
      <Skeleton />
      <Skeleton width="40%" />
    </div>
  ),
};
