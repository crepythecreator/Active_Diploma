import type { Meta, StoryObj } from "@storybook/react-vite";
import { StatusLabel } from "./StatusLabel";

const meta = {
  title: "Shared/StatusLabel",
  component: StatusLabel,
  tags: ["autodocs"],
  args: { status: "confirmed" },
  argTypes: { status: { control: "inline-radio", options: ["confirmed", "pending", "rejected"] } },
} satisfies Meta<typeof StatusLabel>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Confirmed: Story = {};
export const Pending: Story = { args: { status: "pending" } };
export const Rejected: Story = { args: { status: "rejected" } };

export const All: Story = {
  render: () => (
    <div style={{ display: "flex", flexDirection: "column", gap: 12, fontSize: 14 }}>
      <StatusLabel status="confirmed" />
      <StatusLabel status="pending" />
      <StatusLabel status="rejected" />
    </div>
  ),
};
