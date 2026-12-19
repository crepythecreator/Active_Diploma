import type { Meta, StoryObj } from "@storybook/react-vite";
import { ParticipationRow } from "./ParticipationRow";

const meta = {
  title: "Entities/Registration/ParticipationRow",
  component: ParticipationRow,
  tags: ["autodocs"],
  args: {
    item: {
      id: "1",
      date: "2026-10-14",
      title: "День донора",
      role: "Волонтёр",
      place: "Медицинский центр",
      status: "ATTENDED",
      points: 60,
    },
  },
  parameters: { layout: "padded" },
} satisfies Meta<typeof ParticipationRow>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Desktop: Story = {
  decorators: [(Story) => <div style={{ width: 900, background: "#fff" }}><Story /></div>],
};

export const Mobile: Story = {
  decorators: [(Story) => <div style={{ width: 360, background: "#fff" }}><Story /></div>],
};

export const Registered: Story = {
  args: { item: { id: "2", date: "2026-11-02", title: "Студенческий хакатон", role: "Участник", place: "Главный корпус", status: "REGISTERED", points: 40 } },
  decorators: Desktop.decorators,
};

export const Canceled: Story = {
  args: { item: { id: "3", date: "2026-09-12", title: "Турслёт", role: "Участник", place: null, status: "CANCELED", points: 30 } },
  decorators: Desktop.decorators,
};
