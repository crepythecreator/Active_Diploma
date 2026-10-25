import type { Meta, StoryObj } from "@storybook/react-vite";
import { useState } from "react";
import { StepProgress, Stepper } from "./Stepper";

const STEPS = [
  { title: "Основное", description: "Название, описание, категория" },
  { title: "Когда и где", description: "Дата, время, место" },
  { title: "Расписание", description: "Программа события" },
  { title: "Участие", description: "Места, запись, условия" },
  { title: "Оформление", description: "Обложка и публикация" },
];

const meta = {
  title: "Shared/Stepper",
  component: Stepper,
  tags: ["autodocs"],
  args: { steps: STEPS, current: 0, label: "Этапы создания" },
  decorators: [(Story) => <div style={{ width: 300 }}><Story /></div>],
} satisfies Meta<typeof Stepper>;

export default meta;
type Story = StoryObj<typeof meta>;

export const FirstStep: Story = { args: { isAvailable: (i) => i === 0 } };

export const Interactive: Story = {
  render: (args) => {
    const [current, setCurrent] = useState(2);
    return <Stepper {...args} current={current} onSelect={setCurrent} isDone={(i) => i < 2} isAvailable={(i) => i <= 3} />;
  },
};

export const Progress: StoryObj<typeof StepProgress> = {
  render: () => {
    const [current, setCurrent] = useState(0);
    return (
      <div style={{ width: 350 }}>
        <StepProgress steps={STEPS} current={current} onSelect={setCurrent} />
      </div>
    );
  },
};
