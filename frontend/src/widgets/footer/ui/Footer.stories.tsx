import type { Meta, StoryObj } from "@storybook/react-vite";
import { MemoryRouter } from "react-router-dom";
import { Footer } from "./Footer";

const meta = {
  title: "Widgets/Footer",
  component: Footer,
  tags: ["autodocs"],
  parameters: { layout: "fullscreen" },
  decorators: [
    (Story) => (
      <MemoryRouter>
        <Story />
      </MemoryRouter>
    ),
  ],
} satisfies Meta<typeof Footer>;

export default meta;

/** Сузьте окно до 640px и меньше — мобильная раскладка в три строки */
export const Default: StoryObj<typeof meta> = {};
