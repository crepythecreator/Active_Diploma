import type { Meta, StoryObj } from "@storybook/react-vite";
import { useState } from "react";
import { Button } from "../Button";
import { Modal } from "./Modal";

const meta = {
  title: "Shared/Modal",
  component: Modal,
  tags: ["autodocs"],
  args: { open: false, label: "Пример окна", onClose: () => {}, children: null },
} satisfies Meta<typeof Modal>;

export default meta;
type Story = StoryObj<typeof meta>;

/** Esc, клик по фону или close() из содержимого закрывают с анимацией; на узком экране (≤640px) — шторка снизу */
export const Default: Story = {
  render: (args) => {
    const [open, setOpen] = useState(false);
    return (
      <>
        <Button onClick={() => setOpen(true)}>Открыть окно</Button>
        <Modal {...args} open={open} onClose={() => setOpen(false)}>
          {(close) => (
            <div style={{ padding: 32, display: "grid", gap: 16, justifyItems: "start" }}>
              <h2 style={{ margin: 0 }}>Заголовок окна</h2>
              <p style={{ margin: 0 }}>Содержимое прокручивается внутри окна, страница под ним — нет.</p>
              <Button variant="outline" onClick={close}>
                Закрыть
              </Button>
            </div>
          )}
        </Modal>
      </>
    );
  },
};
