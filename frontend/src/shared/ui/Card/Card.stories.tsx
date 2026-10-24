import type { Meta, StoryObj } from "@storybook/react-vite";
import { Card } from "./Card";

const meta = {
  title: "Shared/Card",
  component: Card,
  tags: ["autodocs"],
  args: { children: <div style={{ padding: 24 }}>Содержимое карточки</div> },
  parameters: { layout: "padded"},
} satisfies Meta<typeof Card>;

export default meta;
export const Default: StoryObj<typeof meta> = {};
