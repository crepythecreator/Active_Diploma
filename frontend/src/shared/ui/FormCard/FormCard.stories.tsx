import type { Meta, StoryObj } from "@storybook/react-vite";
import { Button } from "../Button";
import { Input, PasswordInput } from "../Field";
import { FormCard } from "./FormCard";

const meta = {
  title: "Shared/FormCard",
  component: FormCard,
  tags: ["autodocs"],
  parameters: { layout: "padded" },
  args: {
    title: "Вход",
    description: "Войдите, чтобы записываться на мероприятия и копить баллы актива.",
    footer: (
      <>
        Нет аккаунта? <a href="#register">Зарегистрироваться</a>
      </>
    ),
    children: (
      <div style={{ display: "grid", gap: 20 }}>
        <Input label="Email или логин" />
        <PasswordInput label="Пароль" />
        <Button fullWidth>Войти</Button>
      </div>
    ),
  },
  decorators: [(Story) => <div style={{ background: "var(--color-page, #f4f3ef)", padding: 24 }}><Story /></div>],
} satisfies Meta<typeof FormCard>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {};
export const Wide: Story = { args: { size: "md", title: "Регистрация" } };
