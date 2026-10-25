import type { Decorator, Meta, StoryObj } from "@storybook/react-vite";
import { useState } from "react";
import { MemoryRouter } from "react-router-dom";
import cover from "@/shared/assets/story-cover.jpg";
import { EventCard, type EventCardData } from "./EventCard";

// Даты в будущем относительно «сейчас», чтобы запись была открыта
const inDays = (days: number, hours: number) => {
  const d = new Date();
  d.setDate(d.getDate() + days);
  d.setHours(hours, 0, 0, 0);
  return d.toISOString();
};

const EVENT: EventCardData = {
  id: "e1",
  title: "Университет, который мы создаём",
  description: "Воркшоп о том, как сделать университет удобнее. Соберём идеи и превратим лучшие в реальные проекты.",
  coverUrl: cover,
  startsAt: inDays(10, 16),
  endsAt: inDays(10, 19),
  location: "Коворкинг «Точка», корпус Б",
  capacity: 100,
  registrationDeadline: null,
  kind: "WORKSHOP",
  format: "OFFLINE",
  registeredCount: 72,
  category: { id: "c1", name: "Сообщество" },
  myRegistrationStatus: null,
};

const desktop: Decorator = (Story) => <div style={{ maxWidth: 1300 }}><Story /></div>;
const mobile: Decorator = (Story) => <div style={{ width: 350 }}><Story /></div>;

const meta = {
  title: "Entities/Event/EventCard",
  component: EventCard,
  tags: ["autodocs"],
  parameters: { layout: "padded" },
  args: { event: EVENT, detailsHref: "/events/e1" },
  decorators: [(Story) => <MemoryRouter><Story /></MemoryRouter>],
} satisfies Meta<typeof EventCard>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Desktop: Story = { decorators: [desktop] };
export const Mobile: Story = { decorators: [mobile] };

/** «Участвовать» → запрос → «Вы записаны» */
export const Interactive: Story = {
  decorators: [desktop],
  render: (args) => {
    const [event, setEvent] = useState(args.event);
    const [busy, setBusy] = useState(false);
    return (
      <EventCard
        {...args}
        event={event}
        participating={busy}
        onParticipate={() => {
          setBusy(true);
          setTimeout(() => {
            setEvent((e) => ({ ...e, myRegistrationStatus: "REGISTERED", registeredCount: e.registeredCount + 1 }));
            setBusy(false);
          }, 600);
        }}
      />
    );
  },
};

export const Registered: Story = { args: { event: { ...EVENT, myRegistrationStatus: "REGISTERED" } }, decorators: [desktop] };
export const Full: Story = { args: { event: { ...EVENT, registeredCount: 100 } }, decorators: [desktop] };
export const NoCover: Story = { args: { event: { ...EVENT, coverUrl: null } }, decorators: [mobile] };
export const Unlimited: Story = { args: { event: { ...EVENT, capacity: null } }, decorators: [desktop] };

/** Потяните за угол: карточка перестраивается при 720px */
export const Resizable: Story = {
  decorators: [
    (Story) => (
      <div style={{ resize: "horizontal", overflow: "auto", width: 1000, minWidth: 320, maxWidth: "100%", padding: 4, outline: "1px dashed #b9bab3" }}>
        <Story />
      </div>
    ),
  ],
};
