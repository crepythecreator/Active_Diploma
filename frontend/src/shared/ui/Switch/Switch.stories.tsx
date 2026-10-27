import type { Meta, StoryObj } from "@storybook/react-vite";
import { useState } from "react";
import { Switch } from "./Switch";

const meta = {
  title: "Shared/Switch",
  component: Switch,
  tags: ["autodocs"],
  parameters: { layout: "padded" },
  args: {
    checked: true,
    onChange: () => {},
    label: "Сообщения организаторов",
    description: "Напоминания и новости от организаторов мероприятий, на которые вы записаны",
  },
  decorators: [(Story) => <div style={{ maxWidth: 520 }}><Story /></div>],
} satisfies Meta<typeof Switch>;

export default meta;
type Story = StoryObj<typeof meta>;

/** Нажатие переключает */
export const Default: Story = {
  render: (args) => {
    const [checked, setChecked] = useState(args.checked);
    return <Switch {...args} checked={checked} onChange={setChecked} />;
  },
};

export const Off: Story = { args: { checked: false } };

export const Disabled: Story = { args: { disabled: true, label: "Аккаунт", description: "Смена ролей - приходит всегда" } };
