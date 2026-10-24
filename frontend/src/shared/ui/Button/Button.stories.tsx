import type { Meta, StoryObj } from "@storybook/react-vite";
import { ArrowUpRightIcon } from "../icons";
import { Button } from "./Button";

const meta = {
  title: "Shared/Button",
  component: Button,
  tags: ["autodocs"],
  args: { children: "Опубликовать событие", variant: "primary", disabled: false, fullWidth: false },
  argTypes: {
    variant: { control: "inline-radio", options: ["primary", "outline", "ghost"] },
    rightIcon: { control: false },
  },
} satisfies Meta<typeof Button>;

export default meta;
type Story = StoryObj<typeof meta>;

/** Синяя заливка */
export const Primary: Story = {};

/** Прозрачная с обводкой */
export const Outline: Story = {
  args: { variant: "outline", children: "Сохранить черновик" },
};

/** Полностью прозрачная */
export const Ghost: Story = {
  args: { variant: "ghost", children: "Отмена" },
};

/** С иконкой справа */
export const WithIcon: Story = {
  args: { rightIcon: <ArrowUpRightIcon /> },
};

export const Disabled: Story = {
  args: { disabled: true },
};

export const FullWidth: Story = {
  args: { fullWidth: true },
  parameters: { layout: "padded" },
};

/** Как в макете: пара кнопок рядом */
export const Pair: Story = {
  render: (args) => (
    <div style={{ display: "flex", gap: 16 }}>
      <Button {...args} variant="outline">Сохранить черновик</Button>
      <Button {...args} variant="primary" rightIcon={<ArrowUpRightIcon />}>
        Опубликовать событие
      </Button>
    </div>
  ),
};
