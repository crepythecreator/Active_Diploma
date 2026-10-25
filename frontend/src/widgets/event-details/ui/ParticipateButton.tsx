import { PARTICIPATION_LABEL, type Participation } from "@/entities/event";
import { Button, CheckIcon } from "@/shared/ui";

export interface ParticipateButtonProps {
  participation: Participation;
  /** Запрос записи выполняется */
  pending?: boolean;
  onClick?: () => void;
  className?: string;
}

/** Кнопка участия на всю ширину: активна только когда запись открыта и есть места */
export function ParticipateButton({ participation, pending = false, onClick, className }: ParticipateButtonProps) {
  const done = participation === "registered" || participation === "attended";
  return (
    <Button
      className={className}
      fullWidth
      variant={participation === "available" ? "primary" : "outline"}
      rightIcon={done ? <CheckIcon width={16} height={16} /> : undefined}
      disabled={participation !== "available" || pending}
      onClick={onClick}
    >
      {pending ? "Записываем…" : PARTICIPATION_LABEL[participation]}
    </Button>
  );
}
