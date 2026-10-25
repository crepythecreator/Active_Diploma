import type { Meta, StoryObj } from "@storybook/react-vite";
import { PageLoader } from "./PageLoader";

const meta = {
  title: "Shared/PageLoader",
  component: PageLoader,
  tags: ["autodocs"],
} satisfies Meta<typeof PageLoader>;

export default meta;
type Story = StoryObj<typeof meta>;

/** Появляется через 0,4 с */
export const Default: Story = {};
