import type { Meta, StoryObj } from "@storybook/react-vite";
import { Alert } from "./Alert";

const meta = {
  title: "Shared/Alert",
  component: Alert,
  tags: ["autodocs"],
  args: { variant: "error", children: "Неверный логин или пароль" },
  argTypes: { variant: { control: "inline-radio", options: ["error", "info"] } },
  decorators: [(Story) => <div style={{ maxWidth: 440 }}><Story /></div>],
} satisfies Meta<typeof Alert>;

export default meta;
type Story = StoryObj<typeof meta>;

export const ErrorMessage: Story = {};
export const InfoMessage: Story = { args: { variant: "info", children: "Права организатора выдаёт администратор." } };
