import { useRef, useState } from "react";
import { useUploadCoverMutation } from "@/entities/event";
import { getErrorMessage } from "@/shared/api";
import { ArrowUpIcon, Button } from "@/shared/ui";
import styles from "./DesignStep.module.css";

const MAX_BYTES = 10 * 1024 * 1024;
const ACCEPT = ["image/jpeg", "image/png", "image/webp"];

export interface CoverUploaderProps {
  coverUrl: string;
  onChange: (url: string) => void;
  disabled?: boolean;
}

/** Загрузка своей обложки: выбор файла, проверка типа и размера до отправки, «Убрать» - вернуть «билет» */
export function CoverUploader({ coverUrl, onChange, disabled = false }: CoverUploaderProps) {
  const input = useRef<HTMLInputElement>(null);
  const [upload, { isLoading }] = useUploadCoverMutation();
  const [error, setError] = useState<string>();

  const pick = async (file: File | undefined) => {
    if (!file) return;
    setError(undefined);
    if (!ACCEPT.includes(file.type)) return setError("Нужен файл JPG, PNG или WebP");
    if (file.size > MAX_BYTES) return setError("Файл больше 10 МБ");
    try {
      const { url } = await upload(file).unwrap();
      onChange(url);
    } catch (e) {
      setError(getErrorMessage(e, { 413: "Файл больше 10 МБ" }, "Не удалось загрузить обложку"));
    }
  };

  return (
    <div className={styles.uploader}>
      <input
        ref={input}
        type="file"
        accept={ACCEPT.join(",")}
        hidden
        onChange={(e) => {
          void pick(e.target.files?.[0]);
          e.target.value = ""; // тот же файл ещё раз - снова onChange
        }}
      />
      <Button variant="outline" fullWidth rightIcon={<ArrowUpIcon />} disabled={disabled || isLoading} onClick={() => input.current?.click()}>
        {isLoading ? "Загружаем…" : coverUrl ? "Заменить обложку" : "Загрузить свою обложку"}
      </Button>
      {error ? (
        <p className={styles.uploadError} role="alert">
          {error}
        </p>
      ) : (
        <p className={styles.uploadHint}>{disabled ? "Обложка зафиксирована после проверки" : "JPG или PNG · до 10 МБ · рекомендуем 1600 × 900"}</p>
      )}
      {coverUrl && !disabled && !isLoading && (
        <button type="button" className={styles.removeCover} onClick={() => onChange("")}>
          Убрать обложку - показывать «билет»
        </button>
      )}
    </div>
  );
}
