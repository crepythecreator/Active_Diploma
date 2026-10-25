import type { Meta, StoryObj } from "@storybook/react-vite";
import { Tag } from "./Tag";

const meta = {
  title: "Shared/Tag",
  component: Tag,
  tags: ["autodocs"],
  args: { children: "Сообщество", variant: "accent" },
  argTypes: { variant: { control: "inline-radio", options: ["accent", "light", "muted"] } },
} satisfies Meta<typeof Tag>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Accent: Story = {};
export const Muted: Story = { args: { variant: "muted", children: "Воркшоп · 3 часа" } };
export const Light: Story = {
  args: { variant: "light", children: "Воркшоп · 3 часа" },
  decorators: [(Story) => <div style={{ padding: 16, background: "#888" }}><Story /></div>],
};
