import type { Meta, StoryObj } from "@storybook/react-vite";
import { useState } from "react";
import { SearchIcon } from "../icons";
import { DateInput } from "./DateInput";
import { Input, PasswordInput, Select, Textarea } from "./Field";

const meta = {
  title: "Shared/Field",
  component: Input,
  tags: ["autodocs"],
  parameters: { layout: "padded" },
  args: { label: "Вместимость", required: true, hint: "Количество мест для регистрации", defaultValue: "40" },
} satisfies Meta<typeof Input>;

export default meta;
type Story = StoryObj<typeof meta>;

const twoColumns = { display: "grid", gridTemplateColumns: "repeat(2, minmax(0, 1fr))", gap: 24, maxWidth: 1000 };

/** Как в макете: форма создания события */
export const EventForm: Story = {
  render: () => (
    <div style={twoColumns}>
      <Input label="Вместимость" required type="number" min={1} defaultValue={40} hint="Количество мест для регистрации" />
      <Input label="Запись до" required type="datetime-local" defaultValue="2026-11-06T23:59" />
      <Select
        label="Стоимость участия"
        required
        defaultValue="free"
        options={[
          { value: "free", label: "Бесплатно" },
          { value: "paid", label: "Платно" },
        ]}
      />
      <Input label="Баллы актива" type="number" min={0} defaultValue={30} hint="Начисляются после подтверждения участия организатором" />
      <div style={{ gridColumn: "1 / -1" }}>
        <Textarea
          label="Условия участия"
          required
          defaultValue="Для студентов любого курса. Опыт не нужен. Возьмите студенческий билет и, по желанию, ноутбук. Материалы будут на месте."
        />
      </div>
    </div>
  ),
};

/** Отдельное поле - все свойства на панели Controls */
export const Default: Story = {
  decorators: [(Story) => <div style={{ maxWidth: 480 }}><Story /></div>],
};

export const WithIcon: Story = {
  args: { label: undefined, required: false, hint: undefined, defaultValue: "", placeholder: "Название, тема или организатор", icon: <SearchIcon /> },
  decorators: Default.decorators,
};

export const WithError: Story = {
  args: { defaultValue: "0", error: "Вместимость должна быть больше нуля" },
  decorators: Default.decorators,
};

export const Disabled: Story = {
  args: { disabled: true },
  decorators: Default.decorators,
};

export const SelectWithPlaceholder: Story = {
  render: () => (
    <div style={{ maxWidth: 480 }}>
      <Select
        label="Категория"
        required
        placeholder="Выберите направление"
        defaultValue=""
        options={[
          { value: "science", label: "Наука" },
          { value: "sport", label: "Спорт" },
          { value: "volunteer", label: "Волонтерство" },
        ]}
      />
    </div>
  ),
};

/** Пароль: кнопка справа показывает и скрывает ввод */
export const Password: Story = {
  render: () => (
    <div style={{ maxWidth: 480 }}>
      <PasswordInput label="Пароль" required defaultValue="campus2026" hint="Не меньше 8 символов" autoComplete="new-password" />
    </div>
  ),
};

/** Дата как выпадающий список: «7 ноября 2026, суббота», по нажатию - календарь */
export const DateField: Story = {
  render: () => {
    const [value, setValue] = useState("2026-11-07");
    return (
      <div style={{ maxWidth: 320 }}>
        <DateInput label="Дата события" required value={value} onChange={setValue} />
      </div>
    );
  },
};
