import type { Meta, StoryObj } from "@storybook/react-vite";
import cover from "@/shared/assets/story-cover.jpg";
import { EventTicketCover } from "./EventTicketCover";

const meta = {
  title: "Entities/EventTicketCover",
  component: EventTicketCover,
  tags: ["autodocs"],
  args: {
    event: {
      title: "Лаборатория студенческих идей",
      kind: "PRACTICUM",
      format: "OFFLINE",
      coverUrl: null,
      startsAt: "2026-11-07T12:00:00.000Z",
      endsAt: "2026-11-07T14:00:00.000Z",
    },
  },
  decorators: [(Story) => <div style={{ width: 350, height: 220, borderRadius: 14, overflow: "hidden" }}><Story /></div>],
} satisfies Meta<typeof EventTicketCover>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Generated: Story = {};
export const WithCover: Story = { args: { event: { ...meta.args.event, coverUrl: cover } } };
/** Как в карточке каталога */
export const Compact: Story = {
  decorators: [(Story) => <div style={{ width: 228, height: 196, borderRadius: 8, overflow: "hidden" }}><Story /></div>],
};
