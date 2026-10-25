import { useLocation, useNavigate, useParams } from "react-router-dom";
import { ROUTES } from "@/shared/config";
import { EventDetailsView } from "./EventDetailsView";
import styles from "./EventDetailsPage.module.css";

/**
 * Событие отдельной страницей — по прямой ссылке, из закладки или из «Моих записей».
 * Крестик — назад, откуда пришли; если страницу открыли первой — на доску.
 */
export function EventDetailsPage() {
  const { id = "" } = useParams();
  const navigate = useNavigate();
  const location = useLocation();
  const close = () => (location.key !== "default" ? navigate(-1) : navigate(ROUTES.events));

  return (
    <div className={styles.page}>
      <EventDetailsView eventId={id} onClose={close} closeLabel="Назад" />
    </div>
  );
}
