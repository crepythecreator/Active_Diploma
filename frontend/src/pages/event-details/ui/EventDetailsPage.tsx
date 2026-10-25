import { useNavigate, useParams } from "react-router-dom";
import { ROUTES } from "@/shared/config";
import { EventDetailsView } from "./EventDetailsView";
import styles from "./EventDetailsPage.module.css";

/** Событие отдельной страницей — по прямой ссылке или из закладки; крестик ведёт на доску */
export function EventDetailsPage() {
  const { id = "" } = useParams();
  const navigate = useNavigate();

  return (
    <div className={styles.page}>
      <EventDetailsView eventId={id} onClose={() => navigate(ROUTES.events)} closeLabel="К доске мероприятий" />
    </div>
  );
}
