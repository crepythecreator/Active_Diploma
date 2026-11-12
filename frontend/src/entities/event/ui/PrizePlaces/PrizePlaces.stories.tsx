import type { Meta, StoryObj } from "@storybook/react-vite";
import { PrizePlaces } from "./PrizePlaces";

const PRIZES = ["Грант 50 000 ₽ на развитие проекта", "Сертификат в книжный магазин", "Мерч университета"];

const meta = {
  title: "Entities/Event/PrizePlaces",
  component: PrizePlaces,
  tags: ["autodocs"],
  parameters: { layout: "padded" },
  args: { prizes: PRIZES },
  decorators: [(Story) => <div style={{ maxWidth: 560 }}><Story /></div>],
} satisfies Meta<typeof PrizePlaces>;

export default meta;
type Story = StoryObj<typeof meta>;

/** До мероприятия - только призы */
export const Prizes: Story = {};

export const OnlyFirst: Story = { args: { prizes: PRIZES.slice(0, 1) } };

const winner = (id: string, lastName: string, firstName: string, groupName: string) => ({
  userId: id, firstName, lastName, groupName, avatarUrl: null, course: 2,
});

/** После - с призёрами; на 1 место - команда */
export const WithWinners: Story = {
  args: {
    places: [
      { place: 1, prize: PRIZES[0], winners: [winner("1", "Попов", "Денис", "ПИ-201"), winner("2", "Виноградов", "Кирилл", "ЭК-301")] },
      { place: 2, prize: PRIZES[1], winners: [winner("3", "Голубева", "Елена", "ЮР-101")] },
      { place: 3, prize: PRIZES[2], winners: [] },
    ],
  },
};
