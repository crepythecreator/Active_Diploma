import { useEffect, useRef, useState, type KeyboardEvent, type PointerEvent } from "react";
import type { AvatarCrop } from "@/entities/user";
import { useElementWidth } from "@/shared/lib";
import { Button, Modal, PlusIcon } from "@/shared/ui";
import { clampCrop, cropSide, MAX_ZOOM } from "../model/avatarImage";
import styles from "./AvatarCropDialog.module.css";

export interface AvatarCropDialogProps {
  open: boolean;
  /** Исходник; null - ещё грузится */
  image: HTMLImageElement | null;
  initialCrop: AvatarCrop;
  saving: boolean;
  error: string | null;
  onSave: (crop: AvatarCrop) => void;
  onPickAnother: () => void;
  onClose: () => void;
}

/** Шаг стрелок, px экрана; шаг масштаба кнопками и клавишами */
const KEY_STEP = 12;
const ZOOM_STEP = 1.15;

/**
 * Кадрирование фото: круг - то, что попадёт в аватар. Фото двигается мышью или пальцем (шторку на телефоне
 * при этом не тянем - data-no-swipe), масштаб - ползунком, колёсиком, щипком или клавишами +/−, сдвиг - стрелками.
 */
export function AvatarCropDialog({ open, image, initialCrop, saving, error, onSave, onPickAnother, onClose }: AvatarCropDialogProps) {
  const stage = useRef<HTMLDivElement>(null);
  const size = useElementWidth(stage);
  const [crop, setCrop] = useState(initialCrop);
  const pointers = useRef(new Map<number, { x: number; y: number }>());

  const w = image?.naturalWidth ?? 1;
  const h = image?.naturalHeight ?? 1;
  // Пикселей экрана на пиксель исходника: кадр (cropSide) занимает всю сцену
  const scale = size / cropSide(w, h, crop.zoom);

  useEffect(() => {
    if (open && image) setCrop(clampCrop(initialCrop, image.naturalWidth, image.naturalHeight));
  }, [open, image, initialCrop]);

  const update = (next: (c: AvatarCrop) => AvatarCrop) => setCrop((c) => clampCrop(next(c), w, h));
  const move = (dx: number, dy: number) => update((c) => ({ ...c, cx: c.cx - dx / (w * scale), cy: c.cy - dy / (h * scale) }));
  const zoomBy = (factor: number) => update((c) => ({ ...c, zoom: c.zoom * factor }));

  // Колёсико - масштаб; слушатель не passive, чтобы не прокручивать окно
  useEffect(() => {
    const el = stage.current;
    if (!el) return;
    const onWheel = (e: WheelEvent) => {
      e.preventDefault();
      setCrop((c) => clampCrop({ ...c, zoom: c.zoom * Math.exp(-e.deltaY * 0.002) }, w, h));
    };
    el.addEventListener("wheel", onWheel, { passive: false });
    return () => el.removeEventListener("wheel", onWheel);
  }, [w, h, image]);

  const distance = () => {
    const [a, b] = [...pointers.current.values()];
    return Math.hypot(a.x - b.x, a.y - b.y);
  };

  const onPointerDown = (e: PointerEvent<HTMLDivElement>) => {
    e.currentTarget.setPointerCapture(e.pointerId);
    pointers.current.set(e.pointerId, { x: e.clientX, y: e.clientY });
  };

  const onPointerMove = (e: PointerEvent<HTMLDivElement>) => {
    const prev = pointers.current.get(e.pointerId);
    if (!prev) return;
    if (pointers.current.size === 2) {
      // Щипок: масштаб - по изменению расстояния между пальцами
      const before = distance();
      pointers.current.set(e.pointerId, { x: e.clientX, y: e.clientY });
      if (before > 0) zoomBy(distance() / before);
      return;
    }
    pointers.current.set(e.pointerId, { x: e.clientX, y: e.clientY });
    move(e.clientX - prev.x, e.clientY - prev.y);
  };

  const onPointerUp = (e: PointerEvent<HTMLDivElement>) => pointers.current.delete(e.pointerId);

  const onKeyDown = (e: KeyboardEvent<HTMLDivElement>) => {
    const moves: Record<string, [number, number]> = {
      ArrowLeft: [KEY_STEP, 0],
      ArrowRight: [-KEY_STEP, 0],
      ArrowUp: [0, KEY_STEP],
      ArrowDown: [0, -KEY_STEP],
    };
    if (moves[e.key]) move(...moves[e.key]);
    else if (e.key === "+" || e.key === "=") zoomBy(ZOOM_STEP);
    else if (e.key === "-") zoomBy(1 / ZOOM_STEP);
    else return;
    e.preventDefault();
  };

  return (
    <Modal open={open} onClose={onClose} label="Кадрирование фото" width={460}>
      {(close) => (
        <div className={styles.body}>
          <h2 className={styles.title}>Фото профиля</h2>
          <p className={styles.lead}>Перетащите фото и выберите масштаб - в круге то, что увидят другие.</p>

          <div
            ref={stage}
            className={styles.stage}
            data-no-swipe
            tabIndex={0}
            role="application"
            aria-label="Кадр фото: стрелки - сдвинуть, плюс и минус - масштаб"
            onPointerDown={onPointerDown}
            onPointerMove={onPointerMove}
            onPointerUp={onPointerUp}
            onPointerCancel={onPointerUp}
            onKeyDown={onKeyDown}
          >
            {image && size > 0 && (
              <img
                src={image.src}
                alt=""
                draggable={false}
                className={styles.image}
                style={{
                  width: w * scale,
                  height: h * scale,
                  transform: `translate(${size / 2 - crop.cx * w * scale}px, ${size / 2 - crop.cy * h * scale}px)`,
                }}
              />
            )}
            <div className={styles.mask} aria-hidden="true" />
          </div>

          <div className={styles.zoom}>
            <button type="button" className={styles.zoomButton} onClick={() => zoomBy(1 / ZOOM_STEP)} aria-label="Уменьшить">
              <span className={styles.minus} aria-hidden="true" />
            </button>
            <input
              type="range"
              min={1}
              max={MAX_ZOOM}
              step={0.01}
              value={crop.zoom}
              onChange={(e) => update((c) => ({ ...c, zoom: Number(e.target.value) }))}
              className={styles.slider}
              aria-label="Масштаб"
              // Фокус при открытии - на ползунке, а не на сцене (иначе сразу видна рамка вокруг фото).
              // <dialog> смотрит на HTML-атрибут autofocus, а React-проп autoFocus его не ставит
              ref={(el) => el?.setAttribute("autofocus", "")}
            />
            <button type="button" className={styles.zoomButton} onClick={() => zoomBy(ZOOM_STEP)} aria-label="Увеличить">
              <PlusIcon />
            </button>
          </div>

          {error && (
            <p className={styles.error} role="alert">
              {error}
            </p>
          )}

          <Button variant="text" className={styles.another} onClick={onPickAnother} disabled={saving}>
            Выбрать другое фото
          </Button>

          <div className={styles.actions}>
            <Button variant="outline" onClick={close} disabled={saving}>
              Отмена
            </Button>
            <Button onClick={() => onSave(crop)} disabled={saving || !image}>
              {saving ? "Сохраняем…" : "Сохранить"}
            </Button>
          </div>
        </div>
      )}
    </Modal>
  );
}
