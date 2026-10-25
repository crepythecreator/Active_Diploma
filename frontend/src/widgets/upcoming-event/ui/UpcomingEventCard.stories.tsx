import type { Meta, StoryObj } from "@storybook/react-vite";
import { MemoryRouter } from "react-router-dom";
import { UpcomingEventCard } from "./UpcomingEventCard";

const meta = {
  title: "Widgets/UpcomingEventCard",
  component: UpcomingEventCard,
  tags: ["autodocs"],
  parameters: { layout: "padded" },
  args: {
    event: {
      id: "e1",
      title: "Медиакоманда: первая встреча",
      description: "Знакомимся с командой и выбираем проекты на семестр. Ждём тебя!",
      startsAt: "2026-10-20T17:00:00+03:00",
      endsAt: "2026-10-20T18:30:00+03:00",
      location: "Медиацентр, аудитория 204",
    },
  },
  decorators: [
    (Story) => (
      <MemoryRouter>
        <div style={{ width: 456 }}>
          <Story />
        </div>
      </MemoryRouter>
    ),
  ],
} satisfies Meta<typeof UpcomingEventCard>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {};
export const Empty: Story = { args: { event: null } };
