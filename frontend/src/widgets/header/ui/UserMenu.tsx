import { useState } from "react";
import {
  Avatar,
  ChevronDownIcon,
  InfoIcon,
  LogoutIcon,
  Menu,
  MenuDivider,
  MenuItem,
  Popover,
  SettingsIcon,
  UserIcon,
} from "@/shared/ui";
import styles from "./Header.module.css";

export interface UserMenuProps {
  firstName: string;
  lastName: string;
  photoUrl?: string | null;
  /** Подпись под именем в меню: «Студент · РК-302», «Организатор» */
  subtitle?: string;
  onLogout?: () => void;
}

/**
 * Аватар, имя и стрелка; по нажатию - меню: Профиль, Настройки, О сервисе, Выйти.
 * На телефоне видна только аватарка, имя показывается в шапке меню.
 */
export function UserMenu({ firstName, lastName, photoUrl, subtitle, onLogout }: UserMenuProps) {
  const [open, setOpen] = useState(false);
  const close = () => setOpen(false);
  const fullName = `${firstName} ${lastName}`;

  return (
    <Popover
      open={open}
      onOpenChange={setOpen}
      label="Меню профиля"
      kind="menu"
      className={styles.userPopover}
      width={260}
      trigger={(props) => (
        <button type="button" className={styles.userButton} aria-label={`Меню профиля: ${fullName}`} {...props}>
          <Avatar firstName={firstName} lastName={lastName} photoUrl={photoUrl} className={styles.avatar} />
          <span className={styles.userName}>{fullName}</span>
          <ChevronDownIcon className={[styles.chevron, open && styles.chevronOpen].filter(Boolean).join(" ")} />
        </button>
      )}
    >
      <div className={styles.menuHead}>
        <Avatar firstName={firstName} lastName={lastName} photoUrl={photoUrl} size={40} />
        <div className={styles.menuHeadText}>
          <span className={styles.menuName}>{fullName}</span>
          {subtitle && <span className={styles.menuSubtitle}>{subtitle}</span>}
        </div>
      </div>
      <MenuDivider />
      <Menu label="Меню профиля">
        <MenuItem to="/profile" icon={<UserIcon />} onSelect={close}>
          Профиль
        </MenuItem>
        <MenuItem to="/settings" icon={<SettingsIcon />} onSelect={close}>
          Настройки
        </MenuItem>
        <MenuItem to="/about" icon={<InfoIcon />} onSelect={close}>
          О сервисе
        </MenuItem>
        {onLogout && (
          <>
            <MenuDivider />
            <MenuItem
              icon={<LogoutIcon />}
              danger
              onSelect={() => {
                close();
                onLogout();
              }}
            >
              Выйти
            </MenuItem>
          </>
        )}
      </Menu>
    </Popover>
  );
}
