import { useEffect, useRef, type ReactNode } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { useGetProfileQuery } from "@/entities/user";
import { NotificationSettings } from "@/features/notification-settings";
import { AvatarUploader } from "@/features/profile-avatar";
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

const isSection = (value: string | null): value is SectionId => SECTIONS.some((s) => s.id === value);

function Section({ id, active, lead, children }: { id: SectionId; active: boolean; lead: string; children: ReactNode }) {
  const label = SECTIONS.find((s) => s.id === id)!.label;
  return (
    // Неактивные разделы скрыты, но не размонтируются: несохранённый ввод переживает переключение
    <section id={`${id}-panel`} className={styles.section} aria-labelledby={`${id}-title`} hidden={!active}>
      <h2 id={`${id}-title`} className={styles.sectionTitle}>
        {label}
      </h2>
      <p className={styles.sectionLead}>{lead}</p>
      <div className={styles.sectionBody}>{children}</div>
    </section>
  );
}

/**
 * Настройки по разделам: личные данные, безопасность, уведомления. Открыт один раздел, он же - в адресе
 * (`?section=security`, без параметра - первый). На ПК разделы слева столбиком, на телефоне - строкой над карточкой.
 */
export function SettingsPage() {
  const { data: profile, isLoading, isError, refetch } = useGetProfileQuery();
  const [params] = useSearchParams();
  const requested = params.get("section");
  const active: SectionId = isSection(requested) ? requested : SECTIONS[0].id;

  // Телефон: строка разделов шире экрана - докручиваем её до открытого (страницу не трогаем)
  const navRef = useRef<HTMLElement>(null);
  useEffect(() => {
    const nav = navRef.current;
    const link = nav?.querySelector<HTMLElement>("[aria-current=page]");
    if (!nav || !link || nav.scrollWidth <= nav.clientWidth) return;
    const left = link.offsetLeft - nav.offsetLeft;
    if (left < nav.scrollLeft || left + link.offsetWidth > nav.scrollLeft + nav.clientWidth) {
      nav.scrollTo({ left: left - (nav.clientWidth - link.offsetWidth) / 2, behavior: "smooth" });
    }
  }, [active]);

  return (
    <div className={styles.root}>
      <PageTitle eyebrow="Личный кабинет" title="Настройки" description="Данные профиля, пароль и уведомления." />

      <div className={styles.layout}>
        <nav ref={navRef} className={styles.nav} aria-label="Разделы настроек">
          {SECTIONS.map((s) => (
            <Link
              key={s.id}
              to={{ search: s.id === SECTIONS[0].id ? "" : `?section=${s.id}` }}
              replace
              className={styles.navLink}
              aria-current={s.id === active ? "page" : undefined}
              aria-controls={`${s.id}-panel`}
            >
              {s.icon}
              {s.label}
            </Link>
          ))}
        </nav>

        <div className={styles.content}>
          {isLoading ? (
            <div aria-busy="true" aria-label="Загружаем настройки">
              <Skeleton height={420} radius={16} />
            </div>
          ) : isError || !profile ? (
            <Alert>
              Не удалось загрузить профиль.{" "}
              <Button variant="text" onClick={() => refetch()}>
                Повторить
              </Button>
            </Alert>
          ) : (
            <>
              <Section id="profile" active={active === "profile"} lead="Так вас видят организаторы и другие участники.">
                <AvatarUploader profile={profile} />
                <ProfileForm profile={profile} />
              </Section>
              <Section
                id="security"
                active={active === "security"}
                lead="Для смены пароля нужен текущий. Сессия на этом устройстве сохранится."
              >
                <ChangePasswordForm />
              </Section>
              <Section
                id="notifications"
                active={active === "notifications"}
                lead="Выберите, о чём сообщать. Отключённые уведомления не приходят."
              >
                <NotificationSettings profile={profile} />
              </Section>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
