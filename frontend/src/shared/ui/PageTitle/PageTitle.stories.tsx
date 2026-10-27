import type { Meta, StoryObj } from "@storybook/react-vite";
import { Button } from "../Button";
import { PageTitle } from "./PageTitle";

const meta = {
  title: "Shared/PageTitle",
  component: PageTitle,
  tags: ["autodocs"],
  parameters: { layout: "padded" },
  args: {
    eyebrow: "Личный кабинет / Осень 2026",
    title: "Карта / пропуск активиста",
    description: "Твой вклад в жизнь университета - в одном месте.",
    actions: <Button variant="white">Настройки профиля</Button>,
  },
} satisfies Meta<typeof PageTitle>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {};
export const Narrow: Story = { decorators: [(Story) => <div style={{ width: 350 }}><Story /></div>] };
