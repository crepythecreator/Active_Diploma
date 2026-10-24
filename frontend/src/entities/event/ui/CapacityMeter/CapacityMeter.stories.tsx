import type { Meta, StoryObj } from "@storybook/react-vite";
import { CapacityMeter, type CapacityMeterProps } from "./CapacityMeter";

// unlimited — переключатель только для Storybook: подменяет capacity на null
type Args = Omit<CapacityMeterProps, "capacity"> & { capacity: number; unlimited: boolean };

const meta = {
  title: "Entities/Event/CapacityMeter",
  component: CapacityMeter,
  tags: ["autodocs"],
  args: { registered: 72, capacity: 100, unlimited: false },
  argTypes: {
    registered: { control: { type: "number", min: 0 } },
    capacity: { control: { type: "number", min: 1 }, if: { arg: "unlimited", truthy: false } },
    unlimited: { control: "boolean", name: "Без ограничения мест" },
  },
  render: ({ unlimited, capacity, ...props }) => (
    <CapacityMeter {...props} capacity={unlimited ? null : capacity} />
  ),
  decorators: [(Story) => <div style={{ width: 360 }}><Story /></div>],
} satisfies Meta<Args>;

export default meta;
type Story = StoryObj<typeof meta>;

/** Как в макете. Переключатель «Без ограничения мест» — на панели Controls */
export const Default: Story = {};
export const AlmostFull: Story = { args: { registered: 99 } };
export const Full: Story = { args: { registered: 100 } };
export const Empty: Story = { args: { registered: 0 } };

/** Без лимита: шкала всегда полностью заполнена */
export const Unlimited: Story = { args: { registered: 42, unlimited: true } };
