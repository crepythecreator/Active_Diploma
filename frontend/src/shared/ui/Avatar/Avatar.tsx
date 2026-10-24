import styles from "./Avatar.module.css";

export interface AvatarProps {
  firstName: string;
  lastName: string;
  photoUrl?: string | null;
  /** Диаметр, px */
  size?: number;
  className?: string;
}

/** Круглый аватар: фото или инициалы на светло-синем фоне */
export function Avatar({ firstName, lastName, photoUrl, size = 48, className }: AvatarProps) {
  const initials = `${firstName.charAt(0)}${lastName.charAt(0)}`.toUpperCase();
  return (
    <span
      className={[styles.avatar, className].filter(Boolean).join(" ")}
      style={{ width: size, height: size, fontSize: Math.round(size * 0.33) }}
    >
      {photoUrl ? <img src={photoUrl} alt="" /> : <span aria-hidden="true">{initials}</span>}
    </span>
  );
}
