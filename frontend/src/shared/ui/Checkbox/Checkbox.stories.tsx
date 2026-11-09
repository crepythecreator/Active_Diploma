import type { Meta, StoryObj } from "@storybook/react-vite";
import { useState } from "react";
import { Checkbox } from "./Checkbox";

const meta = {
  title: "Shared/Checkbox",
  component: Checkbox,
  tags: ["autodocs"],
  parameters: { layout: "padded" },
  args: {
    checked: false,
    onChange: () => {},
    required: true,
    label: "Даю согласие на обработку персональных данных",
  },
  decorators: [(Story) => <div style={{ maxWidth: 420 }}><Story /></div>],
} satisfies Meta<typeof Checkbox>;

export default meta;
type Story = StoryObj<typeof meta>;

/** Нажатие на отметку или текст переключает */
export const Default: Story = {
  render: (args) => {
    const [checked, setChecked] = useState(args.checked);
    return <Checkbox {...args} checked={checked} onChange={setChecked} />;
  },
};

export const Checked: Story = { args: { checked: true } };

export const WithError: Story = { args: { error: "Нужно согласие на обработку персональных данных" } };

export const Disabled: Story = { args: { disabled: true, checked: true, required: false, label: "Недоступно" } };
