import { useEffect, useState } from "react";
import { useLocation, useNavigate, useParams } from "react-router-dom";
import { useGetEventQuery } from "@/entities/event";
import { ROUTES } from "@/shared/config";
import { Modal } from "@/shared/ui";
import { EventDetailsView } from "./EventDetailsView";

/** Сколько ждём данные, прежде чем открыть окно с заглушкой: на быстрой сети окно сразу появляется заполненным */
const OPEN_WITHOUT_DATA_MS = 300;

/**
 * Событие поверх доски: открывается по «Подробнее»; после анимации скрытия - назад по истории.
 * Окно открывается, когда событие загрузилось (обычно оно уже подгружено при наведении на «Подробнее»),
 * - без пустого окна, которое вырастает при ответе; если ответ задерживается - открываем с заглушкой.
 */
export function EventDetailsModal() {
  const { id = "" } = useParams();
  const navigate = useNavigate();
  const location = useLocation();
  const { data: event, isLoading } = useGetEventQuery(id);
  const [waitedTooLong, setWaitedTooLong] = useState(false);
  useEffect(() => {
    const timer = setTimeout(() => setWaitedTooLong(true), OPEN_WITHOUT_DATA_MS);
    return () => clearTimeout(timer);
  }, []);

  // Модалку открыли переходом внутри приложения - назад по истории вернёт доску с её прокруткой
  const close = () => (location.key !== "default" ? navigate(-1) : navigate(ROUTES.events, { replace: true }));

  return (
    <Modal open={!isLoading || waitedTooLong} label={event?.title ?? "Мероприятие"} onClose={close}>
      {(animatedClose) => <EventDetailsView eventId={id} onClose={animatedClose} closeLabel="Закрыть" />}
    </Modal>
  );
}
