import { useRef, useState } from "react";
import { useRemoveAvatarMutation, useUploadAvatarMutation, type AvatarCrop, type Profile } from "@/entities/user";
import { getErrorMessage } from "@/shared/api";
import { Avatar, Button } from "@/shared/ui";
import { AvatarError, CENTER_CROP, loadImage, originalFromImage, readOriginal, renderCrop } from "../model/avatarImage";
import { AvatarCropDialog } from "./AvatarCropDialog";
import styles from "./AvatarUploader.module.css";

export interface AvatarUploaderProps {
  profile: Pick<Profile, "firstName" | "lastName" | "avatarUrl" | "avatarOriginalUrl" | "avatarCrop">;
}

/** Что сейчас кадрируем: новый файл (original - его исходник) или уже загруженное фото */
interface Editing {
  image: HTMLImageElement;
  crop: AvatarCrop;
  /** Исходник, который нужно отправить: новый файл или старое фото без сохранённого исходника */
  original?: Blob;
  /** Object URL нового файла - освободить после закрытия */
  objectUrl?: string;
}

const errorText = (e: unknown, fallback: string) => (e instanceof AvatarError ? e.message : getErrorMessage(e, {}, fallback));

/**
 * Фото профиля в настройках: загрузить или заменить (сразу открывается кадрирование), «Изменить» - перекадрировать
 * текущее по сохранённому исходнику, «Удалить». Фото видно в шапке, на пропуске и в списках участников.
 */
export function AvatarUploader({ profile }: AvatarUploaderProps) {
  const input = useRef<HTMLInputElement>(null);
  const [upload, uploading] = useUploadAvatarMutation();
  const [remove, removing] = useRemoveAvatarMutation();
  const [editing, setEditing] = useState<Editing | null>(null);
  const [dialogOpen, setDialogOpen] = useState(false);
  const [opening, setOpening] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [dialogError, setDialogError] = useState<string | null>(null);
  const busy = uploading.isLoading || removing.isLoading || opening;

  const startEditing = (next: Editing) => {
    setEditing((prev) => {
      if (prev?.objectUrl) URL.revokeObjectURL(prev.objectUrl);
      return next;
    });
    setDialogError(null);
    setDialogOpen(true);
  };

  const choose = async (file: File | undefined) => {
    if (!file) return;
    setError(null);
    setOpening(true);
    try {
      const original = await readOriginal(file);
      const objectUrl = URL.createObjectURL(original);
      startEditing({ image: await loadImage(objectUrl), crop: CENTER_CROP, original, objectUrl });
    } catch (e) {
      const text = errorText(e, "Не удалось открыть фото.");
      if (dialogOpen) setDialogError(text);
      else setError(text);
    } finally {
      setOpening(false);
    }
  };

  // Старые фото без исходника кадрируем по самому фото - и отправляем его как исходник
  const edit = async () => {
    const source = profile.avatarOriginalUrl ?? profile.avatarUrl;
    if (!source) return;
    setError(null);
    setOpening(true);
    try {
      const image = await loadImage(source);
      const hasOriginal = Boolean(profile.avatarOriginalUrl);
      startEditing({
        image,
        crop: (hasOriginal && profile.avatarCrop) || CENTER_CROP,
        original: hasOriginal ? undefined : await originalFromImage(image),
      });
    } catch (e) {
      setError(errorText(e, "Не удалось открыть фото."));
    } finally {
      setOpening(false);
    }
  };

  const save = async (crop: AvatarCrop) => {
    if (!editing) return;
    setDialogError(null);
    try {
      const file = await renderCrop(editing.image, crop);
      await upload({ file, original: editing.original, crop }).unwrap();
      setDialogOpen(false);
    } catch (e) {
      setDialogError(errorText(e, "Не удалось сохранить фото. Попробуйте ещё раз."));
    }
  };

  const closeDialog = () => {
    setDialogOpen(false);
    setEditing((prev) => {
      if (prev?.objectUrl) URL.revokeObjectURL(prev.objectUrl);
      return null;
    });
  };

  const clear = async () => {
    setError(null);
    try {
      await remove().unwrap();
    } catch (e) {
      setError(errorText(e, "Не удалось удалить фото. Попробуйте ещё раз."));
    }
  };

  return (
    <div className={styles.root}>
      <div className={[styles.photo, busy && styles.busy].filter(Boolean).join(" ")}>
        <Avatar firstName={profile.firstName} lastName={profile.lastName} photoUrl={profile.avatarUrl} size={88} />
      </div>
      <div className={styles.body}>
        <p className={styles.title}>Фото профиля</p>
        <p className={styles.hint}>Видно в шапке, на пропуске и организаторам в списках участников. JPG, PNG или WebP.</p>
        <div className={styles.actions}>
          <Button variant="outline" onClick={() => input.current?.click()} disabled={busy}>
            {opening && !editing ? "Открываем…" : profile.avatarUrl ? "Заменить фото" : "Загрузить фото"}
          </Button>
          {profile.avatarUrl && (
            <>
              <Button variant="text" onClick={edit} disabled={busy}>
                Изменить
              </Button>
              <Button variant="text" className={styles.danger} onClick={clear} disabled={busy}>
                {removing.isLoading ? "Удаляем…" : "Удалить"}
              </Button>
            </>
          )}
        </div>
        {error && (
          <p className={styles.error} role="alert">
            {error}
          </p>
        )}
        <input
          ref={input}
          type="file"
          accept="image/jpeg,image/png,image/webp"
          hidden
          onChange={(e) => {
            void choose(e.target.files?.[0]);
            // Тот же файл ещё раз - тоже событие change
            e.target.value = "";
          }}
        />
      </div>

      {editing && (
        <AvatarCropDialog
          open={dialogOpen}
          image={editing.image}
          initialCrop={editing.crop}
          saving={uploading.isLoading}
          error={dialogError}
          onSave={save}
          onPickAnother={() => input.current?.click()}
          onClose={closeDialog}
        />
      )}
    </div>
  );
}
