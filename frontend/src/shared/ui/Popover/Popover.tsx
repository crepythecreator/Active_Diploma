import { useEffect, useId, useRef, type ReactNode, type Ref } from "react";
import { useMediaQuery, useScrollLock, useSwipeToClose } from "@/shared/lib";
import styles from "./Popover.module.css";

export interface PopoverTriggerProps {
  ref: Ref<HTMLButtonElement>;
  onClick: () => void;
  "aria-expanded": boolean;
  "aria-controls": string;
  "aria-haspopup": "dialog" | "menu";
}

export interface PopoverProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  /** Кнопка-триггер: получает ref, onClick и aria-атрибуты */
  trigger: (props: PopoverTriggerProps) => ReactNode;
  children: ReactNode;
  /** Ширина панели на ПК, px */
  width?: number;
  /** Подпись панели для скринридеров */
  label: string;
  /** menu - для списков действий, dialog - для произвольного содержимого */
  kind?: "dialog" | "menu";
  className?: string;
}

/**
 * Всплывающая панель под кнопкой (выравнивание по правому краю).
 * На телефоне (≤640px) превращается в шторку снизу экрана с затемнением фона.
 * Закрывается кликом вне панели, Escape (фокус возвращается на кнопку).
 */
export function Popover({
  open,
  onOpenChange,
  trigger,
  children,
  width = 320,
  label,
  kind = "dialog",
  className,
}: PopoverProps) {
  const rootRef = useRef<HTMLDivElement>(null);
  const triggerRef = useRef<HTMLButtonElement>(null);
  const panelRef = useRef<HTMLDivElement>(null);
  const panelId = useId();
  // На телефоне панель - шторка с затемнением: страницу под ней не прокручиваем (на ПК - обычное выпадающее меню)
  const isSheet = useMediaQuery("(max-width: 640px)");
  useScrollLock(open && isSheet);
  // Шторку можно смахнуть вниз; своей анимации закрытия у панели нет - доезжает вниз сама
  useSwipeToClose(panelRef, { enabled: open && isSheet, onClose: () => onOpenChange(false), animateOut: true });

  useEffect(() => {
    if (!open) return;

    const onPointerDown = (e: PointerEvent) => {
      if (!rootRef.current?.contains(e.target as Node)) onOpenChange(false);
    };
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        onOpenChange(false);
        triggerRef.current?.focus();
      }
    };

    document.addEventListener("pointerdown", onPointerDown);
    document.addEventListener("keydown", onKeyDown);
    return () => {
      document.removeEventListener("pointerdown", onPointerDown);
      document.removeEventListener("keydown", onKeyDown);
    };
  }, [open, onOpenChange]);

  return (
    <div ref={rootRef} className={[styles.root, className].filter(Boolean).join(" ")}>
      {trigger({
        ref: triggerRef,
        onClick: () => onOpenChange(!open),
        "aria-expanded": open,
        "aria-controls": panelId,
        "aria-haspopup": kind,
      })}

      {open && (
        <>
          <div className={styles.backdrop} onClick={() => onOpenChange(false)} aria-hidden="true" />
          <div
            ref={panelRef}
            id={panelId}
            role={kind === "dialog" ? "dialog" : undefined}
            aria-label={label}
            className={styles.panel}
            style={{ width }}
          >
            <div className={styles.handle} aria-hidden="true" />
            {children}
          </div>
        </>
      )}
    </div>
  );
}
