import type { Decorator, Meta, StoryObj } from "@storybook/react-vite";
import { MemoryRouter } from "react-router-dom";
import { NavTab, NavTabs } from "./NavTabs";

const meta = {
  title: "Shared/NavTabs",
  component: NavTabs,
  tags: ["autodocs"],
  args: { height: 56, children: null },
  argTypes: { height: { control: { type: "range", min: 40, max: 120, step: 4 } }, children: { control: false } },
  parameters: { layout: "padded" },
} satisfies Meta<typeof NavTabs>;

export default meta;
type Story = StoryObj<typeof meta>;

const withRoute = (path: string): Decorator => (Story) => (
  <MemoryRouter initialEntries={[path]}>
    <Story />
  </MemoryRouter>
);

const tabs = (
  <>
    <NavTab to="/pass">Пропуск активиста</NavTab>
    <NavTab to="/events">Мероприятия</NavTab>
    <NavTab to="/ev">Мероприятия дважды</NavTab>
  </>
);

/** Как в макете: активна вкладка «Мероприятия» */
export const Default: Story = {
  args: { children: tabs },
  decorators: [withRoute("/events")],
};

export const FirstActive: Story = {
  args: { children: tabs },
  decorators: [withRoute("/pass")],
};

/** Подчёркивание всегда у нижней границы, текст — по центру высоты */
export const TallBar: Story = {
  args: { height: 96, children: tabs },
  decorators: [withRoute("/events")],
};

export const ThreeTabs: Story = {
  args: {
    children: (
      <>
        <NavTab to="/pass">Пропуск активиста</NavTab>
        <NavTab to="/events">Мероприятия</NavTab>
        <NavTab to="/rating">Рейтинг</NavTab>
      </>
    ),
  },
  decorators: [withRoute("/rating")],
};

/** Кликайте по пунктам: подчёркивание плавно переезжает */
export const Interactive: Story = {
  args: { children: null },
  render: (args) => (
    <NavTabs {...args}>
      <NavTab to="/pass">Пропуск активиста</NavTab>
      <NavTab to="/events">Мероприятия</NavTab>
      <NavTab to="/rating">Рейтинг</NavTab>
    </NavTabs>
  ),
  decorators: [withRoute("/events")],
};
