import type { ReactNode } from "react";
import { useGetProfileQuery } from "@/entities/user";
import { NotificationSettings } from "@/features/notification-settings";
import { ChangePasswordForm } from "@/features/password-change";
import { ProfileForm } from "@/features/profile-edit";
import { Alert, BellIcon, Button, LockIcon, PageTitle, Skeleton, UserIcon } from "@/shared/ui";
import styles from "./SettingsPage.module.css";

const SECTIONS = [
  { id: "profile", label: "Личные данные", icon: <UserIcon width={20} height={20} /> },
  { id: "security", label: "Безопасность", icon: <LockIcon width={20} height={20} /> },
  { id: "notifications", label: "Уведомления", icon: <BellIcon width={20} height={20} /> },
] as const;

type SectionId = (typeof SECTIONS)[number]["id"];

function Section({ id, lead, children }: { id: SectionId; lead: string; children: ReactNode }) {
  const label = SECTIONS.find((s) => s.id === id)!.label;
  return (
    <section id={id} className={styles.section} aria-labelledby={`${id}-title`}>
      <h2 id={`${id}-title`} className={styles.sectionTitle}>
        {label}
      </h2>
      <p className={styles.sectionLead}>{lead}</p>
      <div className={styles.sectionBody}>{children}</div>
    </section>
  );
}

/**
 * Настройки: личные данные, смена пароля, разделы уведомлений. На ПК слева — оглавление по разделам
 * (якоря), справа — карточки; на телефоне — карточки друг под другом.
 */
export function SettingsPage() {
  const { data: profile, isLoading, isError, refetch } = useGetProfileQuery();

  return (
    <div className={styles.root}>
      <PageTitle eyebrow="Личный кабинет" title="Настройки" description="Данные профиля, пароль и уведомления." />

      <div className={styles.layout}>
        <nav className={styles.nav} aria-label="Разделы настроек">
          {SECTIONS.map((s) => (
            <a key={s.id} href={`#${s.id}`} className={styles.navLink}>
              {s.icon}
              {s.label}
            </a>
          ))}
        </nav>

        <div className={styles.content}>
          {isLoading ? (
            <div className={styles.sections} aria-busy="true" aria-label="Загружаем настройки">
              <Skeleton height={420} radius={16} />
              <Skeleton height={300} radius={16} />
            </div>
          ) : isError || !profile ? (
            <Alert>
              Не удалось загрузить профиль.{" "}
              <Button variant="text" onClick={() => refetch()}>
                Повторить
              </Button>
            </Alert>
          ) : (
            <div className={[styles.sections, styles.appear].join(" ")}>
              <Section id="profile" lead="Так вас видят организаторы и другие участники.">
                <ProfileForm profile={profile} />
              </Section>
              <Section id="security" lead="Для смены пароля нужен текущий. Сессия на этом устройстве сохранится.">
                <ChangePasswordForm />
              </Section>
              <Section id="notifications" lead="Выберите, о чём сообщать. Отключённые уведомления не приходят.">
                <NotificationSettings profile={profile} />
              </Section>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
