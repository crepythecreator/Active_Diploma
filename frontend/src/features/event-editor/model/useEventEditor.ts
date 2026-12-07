import { useCallback, useEffect, useRef, useState } from "react";
import { useBlocker, useNavigate, useSearchParams } from "react-router-dom";
import { useGetOrganizerCategoriesQuery } from "@/entities/category";
import {
  eventApi,
  useCreateEventMutation,
  useDiscardPendingChangesMutation,
  usePublishEventMutation,
  useSubmitEventForReviewMutation,
  useSavePendingChangesMutation,
  useUpdateEventMutation,
  type EventStatus,
  type EventType,
  type OrganizerEventDto,
} from "@/entities/event";
import { selectSessionUser } from "@/entities/session";
import { getErrorMessage, getFieldErrors } from "@/shared/api";
import { eventEditPath, ROUTES } from "@/shared/config";
import { useAppDispatch, useAppSelector } from "@/shared/lib";
import { emptyEventForm, formFromEvent, toEventInput, withPendingChanges, type EventForm } from "./form";
import { stepOfField, stepsFor } from "./steps";
import { hasErrors, validateDraft, validateStep, type EventFormErrors } from "./validate";

/** Поле формы → ключ ошибки (как в API): дата и время начала - одна ошибка startsAt */
const ERROR_KEY: Partial<Record<keyof EventForm, string>> = {
  startDate: "startsAt",
  startTime: "startsAt",
  endDate: "endsAt",
  endTime: "endsAt",
  paid: "price",
  pollQuestion: "poll.question",
  pollOptions: "poll.options",
};

/** Убрать ошибку поля и вложенных («program» → и «program.0.title») */
function withoutError(errors: EventFormErrors, key: string): EventFormErrors {
  const next = Object.fromEntries(Object.entries(errors).filter(([k]) => k !== key && !k.startsWith(`${key}.`)));
  return Object.keys(next).length === Object.keys(errors).length ? errors : next;
}

export type EventEditorPending = "draft" | "next" | "review" | "publish";

/**
 * Логика мастера создания и правки мероприятия.
 * - Шаг - в адресе (?step=2): обновление страницы не сбрасывает шаг, переходы между шагами не засоряют историю.
 * - «Далее» проверяет текущий шаг и сохраняет черновик; первое сохранение создаёт его (POST) и переводит
 *   редактор на адрес черновика - дальше PATCH. Вперёд - только на уже пройденные шаги, назад - всегда.
 * - «Сохранить черновик» требует только название и категорию.
 * - Готовый черновик отправляется на проверку или сразу публикуется владельцем, если это разрешено для направления.
 * - Опубликованное: «Далее» сохраняет правки в черновик правок (pendingChanges) - студенты их не видят;
 *   «Сохранить изменения» публикует их (PATCH, только полностью заполненное), записавшимся уходит уведомление.
 *   Изменилось ли что-то - сравнением с опубликованной версией, а не по флагу «были правки».
 * - Ошибки сервера ложатся на поля, мастер открывает шаг с первой из них.
 * - Несохранённые изменения: уход со страницы по ссылке и закрытие вкладки спрашивают подтверждение.
 */
export function useEventEditor(event?: OrganizerEventDto, newType: EventType = "EVENT") {
  const navigate = useNavigate();
  const dispatch = useAppDispatch();
  const user = useAppSelector(selectSessionUser);
  const [searchParams, setSearchParams] = useSearchParams();
  const [createEvent] = useCreateEventMutation();
  const [updateEvent] = useUpdateEventMutation();
  const [submitEventForReview] = useSubmitEventForReviewMutation();
  const [publishEvent] = usePublishEventMutation();
  const [savePending] = useSavePendingChangesMutation();
  const [discardPending] = useDiscardPendingChangesMutation();

  // Опубликованное с неопубликованными правками - продолжаем с правок
  const [form, setForm] = useState<EventForm>(() => (event ? formFromEvent(withPendingChanges(event)) : emptyEventForm(newType)));
  // Шаги - по типу (тип после создания не меняется)
  const steps = stepsFor(form.type);
  const LAST_STEP = steps.length - 1;
  const isPoll = form.type === "POLL";
  const [errors, setErrors] = useState<EventFormErrors>({});
  // Сохранённое мероприятие можно листать по всем шагам, новое - до самого дальнего пройденного
  const [reached, setReached] = useState(event ? LAST_STEP : 0);
  const [pending, setPending] = useState<EventEditorPending | null>(null);
  const [saveError, setSaveError] = useState<string>();
  const [savedAt, setSavedAt] = useState<Date | null>(null);
  // Опубликованное сохранили кнопкой «Сохранить изменения» - показать окно «Событие изменено»;
  // changed: false - сохранять было нечего
  const [savedNotice, setSavedNotice] = useState<{ changed: boolean; notified: number } | null>(null);
  // У опубликованного есть правки, которые студенты ещё не видят
  const [hasPending, setHasPending] = useState(Boolean(event?.pendingChanges));

  // id - сразу после создания, не дожидаясь, пока страница передаст сохранённое мероприятие
  const idRef = useRef(event?.id);
  // Номер правки: если пользователь печатал во время сохранения, изменения остаются несохранёнными
  const version = useRef(0);
  const savedVersion = useRef(0);
  const [dirty, setDirty] = useState(false);
  const isDirty = () => version.current !== savedVersion.current;

  const status: EventStatus = event?.status ?? "DRAFT";
  const published = status !== "DRAFT";
  const categories = useGetOrganizerCategoriesQuery(undefined, { refetchOnMountOrArgChange: true, refetchOnFocus: true });
  const category = categories.data?.find((item) => item.id === form.categoryId);
  const ownerId = event?.organizer.id ?? user?.id;
  const canPublishWithoutReview = Boolean(
    category?.canPublishWithoutReview || (ownerId && category?.responsibleId === ownerId),
  );

  const requested = Number(searchParams.get("step")) - 1;
  const step = Number.isInteger(requested) ? Math.min(Math.max(requested, 0), reached) : 0;

  // После неудачной проверки - фокус на первое поле с ошибкой (после того как шаг отрисуется)
  const [focusRequest, setFocusRequest] = useState(0);
  useEffect(() => {
    if (focusRequest) document.querySelector<HTMLElement>('[aria-invalid="true"]')?.focus();
  }, [focusRequest]);

  const goTo = useCallback(
    (index: number, savedId = idRef.current) => {
      const search = `?step=${index + 1}`;
      // Только что создали черновик - переходим на его адрес (replace: «Назад» в браузере уведёт из редактора)
      if (!event && savedId) navigate(`${eventEditPath(savedId)}${search}`, { replace: true });
      else setSearchParams(search, { replace: true });
      window.scrollTo({ top: 0 });
    },
    [event, navigate, setSearchParams],
  );

  const setField = <K extends keyof EventForm>(key: K, value: EventForm[K]) => {
    setForm((f) => ({ ...f, [key]: value }));
    setErrors((e) => withoutError(e, ERROR_KEY[key] ?? key));
    version.current += 1;
    setDirty(true);
  };

  const showErrors = (next: EventFormErrors, atStep: number) => {
    setErrors(next);
    if (atStep !== step) goTo(atStep);
    setFocusRequest((n) => n + 1);
  };

  /** Ошибка сервера: по полям - на поля и к шагу первой из них; иначе - общий текст над кнопками */
  const showServerError = (error: unknown, fallback: string) => {
    const fields = getFieldErrors(error);
    const keys = Object.keys(fields);
    if (keys.length > 0) {
      showErrors(fields, Math.min(...keys.map((k) => stepOfField(k, form.type))));
      setSaveError(getErrorMessage(error, {}, fallback));
    } else {
      setSaveError(getErrorMessage(error, {}, fallback));
    }
  };

  /** Сохранить, если есть что; вернёт id мероприятия или null при ошибке */
  const save = async (): Promise<string | null> => {
    const id = idRef.current;
    if (id && !isDirty()) return id;
    const saving = version.current;
    setSaveError(undefined);
    try {
      const input = toEventInput(form);
      // Опубликованное - в черновик правок, студенты увидят их только после «Сохранить изменения»
      const saved = !id
        ? await createEvent({ ...input, type: form.type }).unwrap()
        : published
          ? await savePending({ id, ...input }).unwrap()
          : await updateEvent({ id, ...input }).unwrap();
      if (published) setHasPending(true);
      if (!id) {
        idRef.current = saved.id;
        // Кладём в кэш до перехода на адрес черновика - страница не покажет загрузку и не пересоздаст форму
        await dispatch(eventApi.util.upsertQueryData("getEditableEvent", saved.id, saved));
      }
      savedVersion.current = saving;
      setDirty(isDirty());
      setSavedAt(new Date());
      return saved.id;
    } catch (error) {
      showServerError(error, "Не удалось сохранить. Попробуйте ещё раз.");
      return null;
    }
  };

  /** Первый шаг (с 0), где не проходит проверка; -1 - всё заполнено */
  const firstInvalidStep = () => steps.findIndex((_, i) => hasErrors(validateStep(i, form)));

  /** «Далее»: проверить шаг, сохранить, открыть следующий */
  const next = async () => {
    const stepErrors = validateStep(step, form);
    if (hasErrors(stepErrors)) return showErrors(stepErrors, step);

    setPending("next");
    const id = await save();
    setPending(null);
    if (!id) return;
    const target = Math.min(step + 1, LAST_STEP);
    setReached((r) => Math.max(r, target));
    goTo(target, id);
  };

  const back = () => step > 0 && goTo(step - 1);

  /**
   * «Сохранить изменения» опубликованного: если форма отличается от опубликованной версии - PATCH
   * (правки видны студентам, записавшимся - уведомление), иначе черновик правок просто убираем
   */
  const applyChanges = async () => {
    const id = idRef.current;
    if (!id || !event) return;
    const input = toEventInput(form);
    const changed = JSON.stringify(input) !== JSON.stringify(toEventInput(formFromEvent(event)));
    const saving = version.current;
    setPending("draft");
    setSaveError(undefined);
    try {
      let notified = 0;
      if (changed) notified = (await updateEvent({ id, ...input }).unwrap()).notifiedCount ?? 0;
      else if (hasPending) await discardPending(id).unwrap();
      savedVersion.current = saving;
      setDirty(isDirty());
      setHasPending(false);
      setSavedAt(new Date());
      setSavedNotice({ changed, notified });
    } catch (error) {
      showServerError(error, "Не удалось сохранить изменения. Попробуйте ещё раз.");
    } finally {
      setPending(null);
    }
  };

  /** Черновик - с минимумом полей; опубликованное - только целиком (оно уже на доске) */
  const saveDraft = async () => {
    if (published) {
      const invalid = firstInvalidStep();
      if (invalid >= 0) return showErrors(validateStep(invalid, form), invalid);
      return applyChanges();
    }
    const draftErrors = validateDraft(form);
    if (hasErrors(draftErrors)) return showErrors(draftErrors, 0);
    setPending("draft");
    const id = await save();
    setPending(null);
    // Новый черновик: адрес меняется на адрес сохранённого, шаг тот же
    if (id && !event) goTo(step, id);
  };

  /** Отменить неопубликованные правки опубликованного - вернуть версию, которую видят студенты */
  const discardChanges = async () => {
    const id = idRef.current;
    if (!id || !event) return;
    if (!window.confirm("Отменить неопубликованные изменения? Вернётся версия, которую видят студенты.")) return;
    setSaveError(undefined);
    try {
      if (hasPending) await discardPending(id).unwrap();
      setForm(formFromEvent(event));
      setErrors({});
      version.current += 1;
      savedVersion.current = version.current;
      setDirty(false);
      setHasPending(false);
    } catch (error) {
      showServerError(error, "Не удалось отменить изменения. Попробуйте ещё раз.");
    }
  };

  /** Проверить все шаги, сохранить и отправить ответственному за направление. */
  const submitForReview = async () => {
    const invalid = firstInvalidStep();
    if (invalid >= 0) return showErrors(validateStep(invalid, form), invalid);

    setPending("review");
    const id = await save();
    if (!id) return setPending(null);
    try {
      await submitEventForReview(id).unwrap();
      navigate(ROUTES.organizerEvents, { state: { reviewSubmittedId: id } });
    } catch (error) {
      void categories.refetch();
      showServerError(error, "Не удалось отправить на проверку. Попробуйте ещё раз.");
    } finally {
      setPending(null);
    }
  };

  /** Публикацию подтверждает владелец. */
  const publish = async () => {
    const invalid = firstInvalidStep();
    if (invalid >= 0) return showErrors(validateStep(invalid, form), invalid);

    setPending("publish");
    const id = await save();
    if (!id) return setPending(null);
    try {
      await publishEvent(id).unwrap();
      navigate(ROUTES.organizerEvents, { state: { publishedId: id } });
    } catch (error) {
      void categories.refetch();
      showServerError(error, "Не удалось опубликовать мероприятие. Попробуйте ещё раз.");
    } finally {
      setPending(null);
    }
  };

  // Уход из редактора с несохранёнными изменениями. Переход на адрес только что созданного черновика - не уход
  const blocker = useBlocker(
    ({ currentLocation, nextLocation }) =>
      isDirty() &&
      currentLocation.pathname !== nextLocation.pathname &&
      !(idRef.current && nextLocation.pathname === eventEditPath(idRef.current)),
  );
  useEffect(() => {
    if (blocker.state !== "blocked") return;
    if (window.confirm("Изменения не сохранены. Уйти со страницы?")) blocker.proceed();
    else blocker.reset();
  }, [blocker]);
  useEffect(() => {
    if (!dirty) return;
    const warn = (e: BeforeUnloadEvent) => e.preventDefault();
    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, [dirty]);

  return {
    steps,
    isPoll,
    /** В голосовании уже есть голоса: вопрос, варианты и режимы не меняются */
    pollLocked: isPoll && (event?.poll?.votersCount ?? 0) > 0,
    step,
    form,
    errors,
    setField,
    status,
    canPublishWithoutReview,
    loadingCategories: categories.isLoading,
    /** Ещё ни разу не сохраняли */
    isNew: !idRef.current,
    dirty,
    pending,
    saveError,
    savedAt,
    isAvailable: (index: number) => index <= reached,
    /** Пройденный шаг без ошибок - галочка в списке шагов */
    isDone: (index: number) => index < reached && !hasErrors(validateStep(index, form)),
    goTo,
    next,
    back,
    saveDraft,
    submitForReview,
    publish,
    /** id сохранённого мероприятия (после первого сохранения нового) */
    eventId: idRef.current,
    savedNotice,
    dismissSavedNotice: () => setSavedNotice(null),
    /** У опубликованного есть правки, которые студенты ещё не видят (сохранённые в черновик или несохранённые) */
    hasUnpublishedChanges: published && (hasPending || dirty),
    discardChanges,
  };
}

export type EventEditorModel = ReturnType<typeof useEventEditor>;
