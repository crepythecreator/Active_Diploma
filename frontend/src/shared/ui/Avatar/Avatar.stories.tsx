import type { Meta, StoryObj } from "@storybook/react-vite";
import { Avatar } from "./Avatar";

const meta = {
  title: "Shared/Avatar",
  component: Avatar,
  tags: ["autodocs"],
  args: { firstName: "Аня", lastName: "Смирнова", size: 48 },
  argTypes: { size: { control: { type: "range", min: 24, max: 96, step: 4 } } },
} satisfies Meta<typeof Avatar>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Initials: Story = {};
export const Small: Story = { args: { size: 40 } };
