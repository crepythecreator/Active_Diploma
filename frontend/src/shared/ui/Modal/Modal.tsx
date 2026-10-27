import { useCallback, useEffect, useRef, useState, type CSSProperties, type ReactNode } from "react";
import { createPortal } from "react-dom";
import { useMediaQuery, useScrollLock, useSwipeToClose } from "@/shared/lib";
import styles from "./Modal.module.css";

/** Длительность скрытия - с запасом, если animationend не придёт (например, анимации отключены) */
const CLOSE_FALLBACK_MS = 400;

export interface ModalProps {
  open: boolean;
  /** Вызывается после анимации скрытия: Esc, клик по фону или close() из содержимого */
  onClose: () => void;
  /** Название окна для скринридеров */
  label: string;
  /** Содержимое; функция получает close - закрыть окно с анимацией (например, крестиком) */
  children: ReactNode | ((close: () => void) => ReactNode);
  /** Ширина окна на ПК, px (по умолчанию 960); на телефоне - шторка во всю ширину */
  width?: number;
  className?: string;
}

/**
 * Модальное окно на нативном <dialog>, рендерится порталом в body: фокус остаётся внутри,
 * Esc и клик по фону закрывают, страница под окном не прокручивается.
 * ПК - по центру (до 960px), телефон (≤640px) - шторка снизу. Появление и скрытие анимированы.
 */
export function Modal({ open, onClose, label, children, width, className }: ModalProps) {
  const ref = useRef<HTMLDialogElement>(null);
  // Закрываем по фону, только если и нажали, и отпустили на фоне - выделение текста с уходом за край не закрывает
  const pressedOnBackdrop = useRef(false);
  const [closing, setClosing] = useState(false);
  const onCloseRef = useRef(onClose);
  onCloseRef.current = onClose;
  // onClose вызывается один раз на открытие: и animationend, и запасной таймер, и нативный close
  // могут прийти вместе - иначе, например, navigate(-1) уйдёт на два шага назад
  const finished = useRef(false);
  const finish = useCallback(() => {
    if (finished.current) return;
    finished.current = true;
    onCloseRef.current();
  }, []);

  useEffect(() => {
    const dialog = ref.current;
    if (!dialog) return;
    if (open && !dialog.open) {
      finished.current = false;
      setClosing(false);
      dialog.showModal();
    }
    if (!open && dialog.open) {
      finished.current = true; // закрыли снаружи - сообщать некому
      dialog.close();
    }
  }, [open]);

  // Страница под окном не прокручивается (и на iOS - см. useScrollLock)
  useScrollLock(open);

  // Скрытие: проигрываем анимацию, потом сообщаем наружу
  const close = useCallback(() => setClosing(true), []);

  // Телефон: окно - шторка снизу, закрывается и свайпом вниз (анимация закрытия продолжится с места, где отпустили)
  const isSheet = useMediaQuery("(max-width: 640px)");
  useSwipeToClose(ref, { enabled: open && isSheet, onClose: close });

  useEffect(() => {
    if (!closing) return;
    const dialog = ref.current;
    // Анимация фона (::backdrop) тоже присылает animationend на dialog - ждём само окно
    const onEnd = (e: AnimationEvent) => e.target === dialog && !e.pseudoElement && finish();
    dialog?.addEventListener("animationend", onEnd);
    const timer = setTimeout(finish, CLOSE_FALLBACK_MS);
    return () => {
      dialog?.removeEventListener("animationend", onEnd);
      clearTimeout(timer);
    };
  }, [closing, finish]);

  return createPortal(
    <dialog
      ref={ref}
      aria-label={label}
      style={width ? ({ "--modal-width": `${width}px` } as CSSProperties) : undefined}
      className={[styles.modal, closing && styles.closing, className].filter(Boolean).join(" ")}
      // Esc ловим сами: отмену cancel браузер может проигнорировать (без недавнего действия пользователя)
      // и закрыть окно мгновенно, без анимации
      onKeyDown={(e) => {
        if (e.key !== "Escape") return;
        e.preventDefault();
        close();
      }}
      onCancel={(e) => {
        e.preventDefault();
        close();
      }}
      // Если браузер всё же закрыл окно сам - сразу сообщаем, чтобы не осталось невидимой «открытой» модалки
      onClose={finish}
      onPointerDown={(e) => {
        pressedOnBackdrop.current = e.target === e.currentTarget;
      }}
      onClick={(e) => {
        if (pressedOnBackdrop.current && e.target === e.currentTarget) close();
      }}
    >
      <div className={styles.handle} aria-hidden="true" />
      {typeof children === "function" ? children(close) : children}
    </dialog>,
    document.body,
  );
}
