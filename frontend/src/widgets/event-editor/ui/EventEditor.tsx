import type { ComponentType } from "react";
import type { EventType, OrganizerEventDto } from "@/entities/event";
import {
  BasicsStep,
  DesignStep,
  ParticipationStep,
  PeriodStep,
  PollStep,
  ScheduleStep,
  WhenStep,
  useEventEditor,
  type EditorStepProps,
  type EventEditorStepKey,
} from "@/features/event-editor";
import { StudentOrganizersCard } from "@/features/event-student-organizers";
import { EventEditorsCard } from "@/features/event-editors";
import { Alert, Button, StepProgress, Stepper } from "@/shared/ui";
import { EditorFooter } from "./EditorFooter";
import { EditorHeader } from "./EditorHeader";
import { SavedDialog } from "./SavedDialog";
import styles from "./EventEditor.module.css";

/** Поля каждого шага (features/event-editor) */
const STEP_FIELDS: Record<EventEditorStepKey, ComponentType<EditorStepProps>> = {
  basics: BasicsStep,
  when: WhenStep,
  schedule: ScheduleStep,
  participation: ParticipationStep,
  question: PollStep,
  period: PeriodStep,
  design: DesignStep,
};

export interface EventEditorProps {
  /** Сохранённое мероприятие (черновик или опубликованное); нет - создаём новое */
  event?: OrganizerEventDto;
  /** Что создаём, если event нет: мероприятие или голосование */
  type?: EventType;
}

/**
 * Мастер создания и правки мероприятия: шапка со статусом, этапы (ПК - список слева, телефон - полоски сверху),
 * карточка текущего шага с кнопками. Логика - в features/event-editor (useEventEditor).
 * Раскладка - по ширине самого виджета (container query, 960px).
 */
export function EventEditor({ event, type }: EventEditorProps) {
  const editor = useEventEditor(event, type);
  const { steps, step, status } = editor;
  const current = steps[step];
  const Fields = STEP_FIELDS[current.key];
  const published = status !== "DRAFT";
  const reviewApproved = event?.reviewStatus === "APPROVED";
  const reviewPending = !editor.canPublishWithoutReview && event?.reviewStatus === "PENDING" && !editor.dirty;
  const publishOnSubmit = reviewApproved || editor.canPublishWithoutReview;
  const isOwner = event?.isOwner ?? true;
  const isLast = step === steps.length - 1;
  const submit = () => {
    if (!isLast) return editor.next();
    if (published) return editor.saveDraft();
    if (reviewPending || (!reviewApproved && editor.loadingCategories)) return;
    if (publishOnSubmit) return isOwner ? editor.publish() : undefined;
    return editor.submitForReview();
  };
  const stepsNav = { steps, current: step, isAvailable: editor.isAvailable, isDone: editor.isDone, onSelect: editor.goTo };

  return (
    <div className={styles.root}>
      <div className={styles.layout}>
        <EditorHeader
          status={status}
          isNew={editor.isNew}
          isPoll={editor.isPoll}
          savedAt={editor.savedAt}
          hasUnpublishedChanges={editor.hasUnpublishedChanges}
          onDiscard={editor.discardChanges}
          reviewStatus={editor.canPublishWithoutReview && !reviewApproved ? undefined : event?.reviewStatus}
          reviewComment={event?.reviewComment}
        />

        <StepProgress className={styles.progress} {...stepsNav} />

        <aside className={styles.aside}>
          <Stepper label="Этапы создания" {...stepsNav} />
          <div className={styles.asideFooter}>
            <Button variant="text" onClick={editor.saveDraft} disabled={editor.pending !== null}>
              {editor.pending === "draft" ? "Сохраняем…" : published || reviewApproved ? "Сохранить изменения" : "Сохранить черновик"}
            </Button>
          </div>
        </aside>

        <section className={styles.card} aria-labelledby="event-editor-step">
          <p className={styles.stepEyebrow}>
            {String(step + 1).padStart(2, "0")} / {current.title}
          </p>
          <h2 id="event-editor-step" className={styles.stepTitle}>
            {current.heading}
          </h2>
          <p className={styles.stepLead}>{current.lead}</p>

          <form
            className={styles.form}
            noValidate
            onSubmit={(e) => {
              e.preventDefault();
              void submit();
            }}
          >
            <Fields
              form={editor.form}
              errors={editor.errors}
              setField={editor.setField}
              goToStep={editor.goTo}
              published={published}
              pollLocked={editor.pollLocked}
              lockedAfterApproval={reviewApproved}
              reviewApproved={reviewApproved && !published}
            />

            {/* Команда сохраняется сразу, отдельно от формы шага; появляется, когда у события уже есть id */}
            {(current.key === "participation" || (editor.isPoll && current.key === "design")) && event && (
              <EventEditorsCard
                eventId={event.id}
                owner={event.organizer}
                isOwner={event.isOwner}
                plain
              />
            )}
            {current.key === "participation" && !editor.isPoll && editor.eventId && (
              <StudentOrganizersCard eventId={editor.eventId} plain />
            )}

            {editor.saveError && <Alert className={styles.saveError}>{editor.saveError}</Alert>}

            <EditorFooter
              step={step}
              total={steps.length}
              prevTitle={steps[step - 1]?.title}
              nextTitle={steps[step + 1]?.title}
              published={published}
              isPoll={editor.isPoll}
              pending={editor.pending}
              onBack={editor.back}
              onSave={editor.saveDraft}
              reviewPending={reviewPending}
              reviewApproved={reviewApproved}
              publishOnSubmit={!published && publishOnSubmit}
              isOwner={isOwner}
              loadingCategories={editor.loadingCategories}
            />
          </form>
        </section>
      </div>

      <SavedDialog
        open={editor.savedNotice !== null}
        changed={editor.savedNotice?.changed ?? true}
        notified={editor.savedNotice?.notified ?? 0}
        eventId={editor.eventId}
        onClose={editor.dismissSavedNotice}
      />
    </div>
  );
}
