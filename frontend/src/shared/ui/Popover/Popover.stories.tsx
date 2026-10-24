import type { Meta, StoryObj } from "@storybook/react-vite";
import { useState } from "react";
import { MemoryRouter } from "react-router-dom";
import { InfoIcon, SettingsIcon, UserIcon } from "../icons";
import { Menu, MenuItem } from "../Menu";
import { Popover } from "./Popover";

const meta = {
  title: "Shared/Popover",
  component: Popover,
  tags: ["autodocs"],
  parameters: { layout: "padded" },
  decorators: [
    (Story) => (
      <MemoryRouter>
        <div style={{ display: "flex", justifyContent: "flex-end", alignItems: "flex-start", minHeight: 320 }}>
          <Story />
        </div>
      </MemoryRouter>
    ),
  ],
} satisfies Meta<typeof Popover>;

export default meta;

/** Нажмите кнопку; на узком экране панель выезжает снизу */
export const WithMenu: StoryObj = {
  render: () => {
    const [open, setOpen] = useState(true);
    return (
      <Popover
        open={open}
        onOpenChange={setOpen}
        label="Меню"
        kind="menu"
        width={240}
        trigger={(props) => (
          <button type="button" {...props}>
            Открыть меню
          </button>
        )}
      >
        <Menu label="Меню">
          <MenuItem to="/profile" icon={<UserIcon />}>Профиль</MenuItem>
          <MenuItem to="/settings" icon={<SettingsIcon />}>Настройки</MenuItem>
          <MenuItem to="/about" icon={<InfoIcon />}>О сервисе</MenuItem>
        </Menu>
      </Popover>
    );
  },
};
