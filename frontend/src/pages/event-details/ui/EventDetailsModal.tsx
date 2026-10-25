import { useLocation, useNavigate, useParams } from "react-router-dom";
import { useGetEventQuery } from "@/entities/event";
import { ROUTES } from "@/shared/config";
import { Modal } from "@/shared/ui";
import { EventDetailsView } from "./EventDetailsView";

/** Событие поверх доски: открывается по «Подробнее»; после анимации скрытия — назад по истории */
export function EventDetailsModal() {
  const { id = "" } = useParams();
  const navigate = useNavigate();
  const location = useLocation();
  const { data: event } = useGetEventQuery(id);

  // Модалку открыли переходом внутри приложения — назад по истории вернёт доску с её прокруткой
  const close = () => (location.key !== "default" ? navigate(-1) : navigate(ROUTES.events, { replace: true }));

  return (
    <Modal open label={event?.title ?? "Мероприятие"} onClose={close}>
      {(animatedClose) => <EventDetailsView eventId={id} onClose={animatedClose} closeLabel="Закрыть" />}
    </Modal>
  );
}
