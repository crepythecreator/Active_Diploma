import type { ComponentProps } from "react";
import styles from "./Card.module.css";

/** Белый контейнер со скруглением и обводкой; растягивается на ширину родителя */
export function Card({ className, ...rest }: ComponentProps<"div">) {
  return <div className={[styles.card, className].filter(Boolean).join(" ")} {...rest} />;
}
