import type { KeyboardEvent, ReactNode } from "react";
import { Link } from "react-router-dom";
import styles from "./Menu.module.css";

/** Список действий; стрелки ↑/↓ переводят фокус между пунктами */
export function Menu({ children, label }: { children: ReactNode; label: string }) {
  const onKeyDown = (e: KeyboardEvent<HTMLDivElement>) => {
    if (e.key !== "ArrowDown" && e.key !== "ArrowUp") return;
    e.preventDefault();
    const items = Array.from(e.currentTarget.querySelectorAll<HTMLElement>('[role="menuitem"]'));
    const index = items.indexOf(document.activeElement as HTMLElement);
    const next = e.key === "ArrowDown" ? (index + 1) % items.length : (index - 1 + items.length) % items.length;
    items[next]?.focus();
  };

  return (
    <div role="menu" aria-label={label} className={styles.menu} onKeyDown={onKeyDown}>
      {children}
    </div>
  );
}

interface MenuItemBase {
  icon?: ReactNode;
  children: ReactNode;
  danger?: boolean;
  onSelect?: () => void;
}

export type MenuItemProps = MenuItemBase & ({ to: string } | { to?: undefined });

/** Пункт меню: ссылка (to) или кнопка */
export function MenuItem({ icon, children, danger, onSelect, to }: MenuItemProps) {
  const className = [styles.item, danger && styles.danger].filter(Boolean).join(" ");
  const content = (
    <>
      {icon && <span className={styles.icon}>{icon}</span>}
      {children}
    </>
  );

  return to ? (
    <Link role="menuitem" to={to} className={className} onClick={onSelect}>
      {content}
    </Link>
  ) : (
    <button role="menuitem" type="button" className={className} onClick={onSelect}>
      {content}
    </button>
  );
}

export function MenuDivider() {
  return <div role="separator" className={styles.divider} />;
}
