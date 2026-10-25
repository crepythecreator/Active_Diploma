import type { Meta, StoryObj } from "@storybook/react-vite";
import { useState } from "react";
import { Chip, ChipGroup } from "./Chip";

const meta = {
  title: "Shared/Chip",
  component: Chip,
  tags: ["autodocs"],
  args: { children: "Сообщество", selected: false },
} satisfies Meta<typeof Chip>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {};
export const Selected: Story = { args: { selected: true, children: "Все события · 6" } };

/** Выбор категории: один активный чип */
export const Group: Story = {
  render: () => {
    const [value, setValue] = useState("all");
    return (
      <div style={{ maxWidth: 520 }}>
        <ChipGroup
          label="Категории"
          value={value}
          onChange={setValue}
          options={[
            { value: "all", label: "Все события · 6" },
            { value: "community", label: "Сообщество" },
            { value: "volunteer", label: "Волонтёрство" },
            { value: "science", label: "Наука" },
            { value: "career", label: "Карьера" },
            { value: "culture", label: "Культура" },
            { value: "sport", label: "Спорт" },
          ]}
        />
      </div>
    );
  },
};
