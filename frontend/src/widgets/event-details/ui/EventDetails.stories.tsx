import type { Decorator, Meta, StoryObj } from "@storybook/react-vite";
import { useState } from "react";
import type { EventDto } from "@/entities/event";
import cover from "@/shared/assets/story-cover.jpg";
import { EventDetails } from "./EventDetails";

// Даты в будущем относительно «сейчас», чтобы запись была открыта
const inDays = (days: number, hours: number) => {
  const d = new Date();
  d.setDate(d.getDate() + days);
  d.setHours(hours, 0, 0, 0);
  return d.toISOString();
};

const EVENT: EventDto = {
  id: "e1",
  type: "EVENT",
  prizes: [],
  title: "Университет, который мы создаём",
  tagline: "Университет начинается с нас",
  description:
    "Какой университет нужен тебе? Вместе со студсоветом и командой развития разберём, чего не хватает нашим пространствам: от тихих зон для учёбы до новых студенческих инициатив.\n\n" +
    "Ты пройдёшь путь от идеи до мини-проекта в команде. Лучшие решения получат поддержку университета, а авторы смогут присоединиться к их реализации.",
  location: "Коворкинг «Точка», корпус Б",
  locationDetails: "2-й этаж · вход со стороны парка",
  kind: "WORKSHOP",
  format: "OFFLINE",
  onlineUrl: null,
  coverUrl: cover,
  startsAt: inDays(10, 16),
  endsAt: inDays(10, 19),
  points: 40,
  capacity: 100,
  registeredCount: 72,
  status: "ACTIVE",
  registrationDeadline: null,
  price: 0,
  updatedAt: inDays(-1, 12),
  category: { id: "c1", name: "Сообщество" },
  organizer: {
    id: "o1",
    firstName: "Елена",
    lastName: "Волкова",
    department: "Студсовет × Центр развития университета",
    email: "students@example.com",
  },
      isOwner: false,
      canEdit: false,
      canReview: false,
  myRegistrationStatus: null,
  program: [
    { start: "16:00", end: "16:20", title: "Знакомство и карта университета", description: "Обсудим места, привычки и точки роста." },
    { start: "16:20", end: "17:20", title: "От наблюдения к идее", description: "Работа в командах с модератором." },
    { start: "17:20", end: "17:35", title: "Перерыв и кофе", description: "Время выдохнуть и познакомиться ближе." },
    { start: "17:35", end: "19:00", title: "Проектируем и презентуем", description: "Соберём решения и наметим следующие шаги." },
  ],
  requirements:
    "Участие бесплатное для студентов любого курса. Опыт не нужен - важны любопытство и желание менять университет.\n\n" +
    "Возьми студенческий билет и, по желанию, ноутбук. Материалы, стикеры и кофе будут на месте. Приходи за 10 минут до начала.",
};

const desktop: Decorator = (Story) => <div style={{ maxWidth: 960, borderRadius: 20, overflow: "clip" }}><Story /></div>;
const mobile: Decorator = (Story) => <div style={{ width: 390 }}><Story /></div>;

const meta = {
  title: "Widgets/EventDetails",
  component: EventDetails,
  tags: ["autodocs"],
  parameters: { layout: "padded" },
  args: { event: EVENT, onClose: () => {} },
  decorators: [desktop],
} satisfies Meta<typeof EventDetails>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Desktop: Story = {};

/** Узкий: одна колонка, запись под датой, снизу прилипающая панель с кнопкой */
export const Mobile: Story = { decorators: [mobile] };

/** Запись по нажатию: «Записываем…», потом «Вы записаны» */
export const Interactive: Story = {
  render: (args) => {
    const [event, setEvent] = useState(args.event);
    const [pending, setPending] = useState(false);
    return (
      <EventDetails
        {...args}
        event={event}
        participating={pending}
        onParticipate={() => {
          setPending(true);
          setTimeout(() => {
            setEvent((e) => ({ ...e, myRegistrationStatus: "REGISTERED", registeredCount: e.registeredCount + 1 }));
            setPending(false);
          }, 800);
        }}
      />
    );
  },
};

export const Full: Story = { args: { event: { ...EVENT, registeredCount: 100 } } };

export const Online: Story = {
  args: { event: { ...EVENT, format: "ONLINE", location: null, locationDetails: null, onlineUrl: "https://meet.example.com" } },
};

/** Минимум данных: без подзаголовка, программы и «Что нужно знать», организатор без подразделения */
export const Minimal: Story = {
  args: {
    event: {
      ...EVENT,
      tagline: null,
      program: [],
      requirements: null,
      locationDetails: null,
      organizer: { id: "o1", firstName: "Елена", lastName: "Волкова" },
    },
  },
};
