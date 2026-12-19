import { Link } from "react-router-dom";
import { EventTicketCover } from "@/entities/event";
import { selectSessionUser } from "@/entities/session";
import { useGetAboutQuery } from "@/entities/stats";
import { useGetProfileQuery } from "@/entities/user";
import { APP_NAME, ROUTES, SUPPORT_URL } from "@/shared/config";
import { plural, useAppSelector } from "@/shared/lib";
import {
  ArrowRightIcon,
  ArrowUpRightIcon,
  BellIcon,
  ButtonLink,
  CalendarIcon,
  CheckIcon,
  FlagIcon,
  HeartHandIcon,
  MapPinIcon,
  PassCard,
  SearchIcon,
  Skeleton,
  SparkleIcon,
  UserIcon,
} from "@/shared/ui";
import styles from "./AboutPage.module.css";

/** Демо-билет для обложки страницы: мероприятие через неделю */
const DEMO_TICKET = (() => {
  const start = new Date();
  start.setDate(start.getDate() + 7);
  start.setHours(15, 0, 0, 0);
  const end = new Date(start);
  end.setHours(17, 30);
  return {
    title: "Мастер-класс по публичным выступлениям",
    kind: "MASTERCLASS" as const,
    format: "OFFLINE" as const,
    coverUrl: null,
    startsAt: start.toISOString(),
    endsAt: end.toISOString(),
  };
})();

const STEPS = [
  {
    icon: <SearchIcon />,
    title: "Найди мероприятие",
    text: "Лекции, хакатоны, волонтёрство, спорт - всё на одной доске с поиском и фильтрами по направлениям.",
  },
  {
    icon: <CalendarIcon />,
    title: "Запишись в один клик",
    text: "Место закрепится за тобой, а подтверждение придёт в уведомления. Планы изменились - отмени запись.",
  },
  {
    icon: <MapPinIcon />,
    title: "Приходи",
    text: "Время, место и программа - на странице мероприятия. Организатор отметит твоё посещение.",
  },
  {
    icon: <SparkleIcon />,
    title: "Получай баллы",
    text: "Баллы за участие копятся в пропуске активиста и поднимают уровень. История участия - в профиле.",
  },
];

const ORGANIZER_FEATURES = [
  "Мастер создания в 5 шагов: от описания до программы и обложки, черновик сохраняется сам",
  "Правки опубликованного - без спешки: студенты видят прежнюю версию до «Сохранить», а потом получают уведомление",
  "Отметка посещения списком: пришли или не пришли, массово для всех оставшихся",
  "Итоги после мероприятия: явка, как шла запись, разрез по курсам и группам",
  "Сообщение всем участникам - уведомлением на сайте",
];

const ROLES = [
  {
    icon: <UserIcon />,
    name: "Студент",
    text: "Записывается на мероприятия, копит баллы и уровни, собирает историю участия.",
    how: "Есть у всех после регистрации",
  },
  {
    icon: <FlagIcon />,
    name: "Организатор",
    text: "Создаёт и ведёт мероприятия, отмечает посещение, смотрит итоги своих событий.",
    how: "Выдаёт администратор",
  },
  {
    icon: <HeartHandIcon />,
    name: "Администратор",
    text: "Выдаёт права, смотрит статистику университета: по месяцам, направлениям и группам.",
    how: "Выдаёт администратор",
  },
];

const FAQ = [
  {
    q: "Когда начисляются баллы?",
    a: "Когда организатор отмечает твоё посещение. Обычно - в день мероприятия или сразу после. Баллы видны в профиле, а об отметке придёт уведомление.",
  },
  {
    q: "Можно ли отменить запись?",
    a: "Да, до начала мероприятия - кнопкой «Отменить запись» на его странице или в «Моих записях». Место освободится для других.",
  },
  {
    q: "Мне не начислили баллы - что делать?",
    a: "Проверь отметку на странице мероприятия. Если там «Отмечено отсутствие» по ошибке - напиши организатору: он может исправить отметку, и баллы начислятся.",
  },
  {
    q: "Как стать организатором?",
    a: "Права выдаёт администратор сервиса. Напиши в студсовет, от какого подразделения или объединения ты будешь проводить мероприятия.",
  },
  {
    q: "Слишком много уведомлений",
    a: "Лишние разделы можно отключить в настройках: сообщения организаторов, записи и посещения, изменения мероприятий.",
    link: { to: `${ROUTES.settings}?section=notifications`, label: "Открыть настройки уведомлений" },
  },
];

const formatNumber = (n: number) => n.toLocaleString("ru-RU");

/**
 * «О сервисе»: что такое Актив и как он работает - обложка с пропуском и билетом, живые цифры, путь студента,
 * уровни активиста (с отметкой «Ты здесь»), возможности организатора, роли, частые вопросы.
 * Цифры и уровни - с сервера (GET /about): уровни те же, что в профиле.
 */
export function AboutPage() {
  const user = useAppSelector(selectSessionUser);
  const { data: about, isLoading } = useGetAboutQuery();
  const profile = useGetProfileQuery(undefined, { skip: !user?.roles.includes("STUDENT") });
  const myLevel = profile.data?.studentProfile?.level.name;
  const isOrganizer = user?.roles.includes("ORGANIZER");

  const numbers = about && [
    { value: about.totals.events, label: plural(about.totals.events, ["мероприятие проведено", "мероприятия проведено", "мероприятий проведено"]) },
    { value: about.totals.attendances, label: plural(about.totals.attendances, ["посещение", "посещения", "посещений"]) },
    { value: about.totals.students, label: plural(about.totals.students, ["студент участвует", "студента участвуют", "студентов участвуют"]) },
    { value: about.totals.points, label: plural(about.totals.points, ["балл начислен", "балла начислено", "баллов начислено"]) },
  ];
  const maxPoints = about ? Math.max(...about.levels.map((l) => l.minPoints), 1) : 1;

  return (
    <div className={styles.page}>
      {/* ---------- Обложка ---------- */}
      <section className={styles.hero} aria-labelledby="about-title">
        <div className={styles.heroText}>
          <p className={styles.eyebrow}>О сервисе</p>
          <h1 id="about-title" className={styles.heroTitle}>
            Студенческая жизнь университета - <span className={styles.accent}>в одном месте</span>
          </h1>
          <p className={styles.heroLead}>
            «{APP_NAME}» собирает мероприятия университета на одной доске: записывайся, приходи, копи баллы
            и уровни активиста. Организаторам - удобный способ провести событие и увидеть его итоги.
          </p>
          <div className={styles.heroActions}>
            <ButtonLink to={ROUTES.events} rightIcon={<ArrowRightIcon width={18} height={18} />}>
              К мероприятиям
            </ButtonLink>
            {isOrganizer ? (
              <ButtonLink to={ROUTES.eventNew} variant="white">
                Создать мероприятие
              </ButtonLink>
            ) : (
              <ButtonLink to={ROUTES.profile} variant="white">
                Мой пропуск
              </ButtonLink>
            )}
          </div>
        </div>

        <div className={styles.collage} aria-hidden="true">
          <div className={styles.collagePass}>
            <PassCard
              organization={APP_NAME}
              firstName="Анна"
              lastName="Смирнова"
              badge="Активист · уровень 3"
              stats={[
                { label: "Группа", value: "ЮР-201" },
                { label: "Курс", value: "2 курс" },
              ]}
              passLabel="Пропуск активиста"
              passValue={`${APP_NAME} · 024 081`}
            />
          </div>
          <div className={styles.collageTicket}>
            <EventTicketCover event={DEMO_TICKET} />
          </div>
          <div className={styles.collageBadge}>
            <SparkleIcon width={18} height={18} />
            +40 баллов
          </div>
        </div>
      </section>

      {/* ---------- Живые цифры ---------- */}
      <section className={styles.numbers} aria-label="Актив в цифрах">
        {isLoading || !numbers
          ? [0, 1, 2, 3].map((i) => <Skeleton key={i} height={72} radius={12} className={styles.numberSkeleton} />)
          : numbers.map((n) => (
              <div key={n.label} className={styles.number}>
                <span className={styles.numberValue}>{formatNumber(n.value)}</span>
                <span className={styles.numberLabel}>{n.label}</span>
              </div>
            ))}
      </section>

      {/* ---------- Как это работает ---------- */}
      <section className={styles.section} aria-labelledby="steps-title">
        <header className={styles.sectionHead}>
          <p className={styles.eyebrow}>Как это работает</p>
          <h2 id="steps-title" className={styles.sectionTitle}>
            Четыре шага от афиши до баллов
          </h2>
        </header>
        <ol className={styles.steps}>
          {STEPS.map((s, i) => (
            <li key={s.title} className={styles.step}>
              <span className={styles.stepTop}>
                <span className={styles.stepIcon}>{s.icon}</span>
                <span className={styles.stepNumber}>{String(i + 1).padStart(2, "0")}</span>
              </span>
              <h3 className={styles.stepTitle}>{s.title}</h3>
              <p className={styles.stepText}>{s.text}</p>
            </li>
          ))}
        </ol>
      </section>

      {/* ---------- Уровни ---------- */}
      <section className={styles.section} aria-labelledby="levels-title">
        <header className={styles.sectionHead}>
          <p className={styles.eyebrow}>Пропуск активиста</p>
          <h2 id="levels-title" className={styles.sectionTitle}>
            Шесть уровней - от новичка до легенды университета
          </h2>
          <p className={styles.sectionLead}>
            Каждое посещение приносит баллы - их число организатор указывает на странице мероприятия. Баллы только копятся,
            поэтому уровень не понижается.
          </p>
        </header>
        {about ? (
          <ol className={styles.levels}>
            {about.levels.map((level, i) => {
              const current = level.name === myLevel;
              return (
                <li key={level.name} className={[styles.level, current && styles.levelCurrent].filter(Boolean).join(" ")}>
                  {/* Ступень растёт с порогом баллов (на ПК); подписи - в общей строке под ступенями */}
                  <span className={styles.levelTop}>
                    {current && <span className={styles.levelHere}>Ты здесь</span>}
                    <span
                      className={styles.levelBar}
                      style={{ height: 56 + (level.minPoints / maxPoints) * 150 }}
                      aria-hidden="true"
                    >
                      <span className={styles.levelNumber}>{i + 1}</span>
                    </span>
                  </span>
                  <span className={styles.levelInfo}>
                    <span className={styles.levelName}>{level.name}</span>
                    <span className={styles.levelPoints}>
                      {level.minPoints === 0 ? "с первого дня" : `от ${formatNumber(level.minPoints)} баллов`}
                    </span>
                    <span className={styles.levelText}>{level.description}</span>
                  </span>
                </li>
              );
            })}
          </ol>
        ) : (
          <Skeleton height={260} radius={16} />
        )}
      </section>

      {/* ---------- Организаторам ---------- */}
      <section className={[styles.section, styles.organizers].join(" ")} aria-labelledby="organizers-title">
        <div className={styles.organizersText}>
          <p className={styles.eyebrow}>Организаторам</p>
          <h2 id="organizers-title" className={styles.sectionTitle}>
            Провести мероприятие и увидеть результат
          </h2>
          <ul className={styles.features}>
            {ORGANIZER_FEATURES.map((f) => (
              <li key={f}>
                <span className={styles.featureIcon}>
                  <CheckIcon width={14} height={14} />
                </span>
                {f}
              </li>
            ))}
          </ul>
          {isOrganizer ? (
            <Link to={ROUTES.organizerEvents} className={styles.textLink}>
              Мои события <ArrowRightIcon width={16} height={16} />
            </Link>
          ) : SUPPORT_URL && (
            <a href={SUPPORT_URL} className={styles.textLink} target="_blank" rel="noreferrer">
              Хочу стать организатором <ArrowUpRightIcon width={16} height={16} />
            </a>
          )}
        </div>

        {/* Иллюстрация итогов: цифры и столбики - не данные, а пример */}
        <div className={styles.mock} aria-hidden="true">
          <div className={styles.mockHead}>
            <span className={styles.mockTitle}>Итоги · Хакатон</span>
            <span className={styles.mockBadge}>Завершено</span>
          </div>
          <div className={styles.mockTiles}>
            <span>
              <b>35</b>пришли
            </span>
            <span>
              <b>81%</b>явка
            </span>
            <span>
              <b>2 100</b>баллов
            </span>
          </div>
          <div className={styles.mockChart}>
            {[38, 52, 46, 70, 64, 88, 100].map((h, i) => (
              <span key={i} style={{ height: `${h}%` }} />
            ))}
          </div>
          <div className={styles.mockRows}>
            {["Смирнова Анна", "Орлов Иван", "Волкова Мария"].map((name, i) => (
              <span key={name} className={styles.mockRow}>
                <i>{name.split(" ").map((p) => p[0]).join("")}</i>
                {name}
                <em className={i === 2 ? styles.mockMissed : styles.mockAttended}>{i === 2 ? "✕" : "✓"}</em>
              </span>
            ))}
          </div>
        </div>
      </section>

      {/* ---------- Роли ---------- */}
      <section className={styles.section} aria-labelledby="roles-title">
        <header className={styles.sectionHead}>
          <p className={styles.eyebrow}>Роли</p>
          <h2 id="roles-title" className={styles.sectionTitle}>
            Кто что делает
          </h2>
        </header>
        <ul className={styles.roles}>
          {ROLES.map((r) => (
            <li
              key={r.name}
              className={[styles.role, user?.roles.some((mine) => ROLE_KEY[mine] === r.name) && styles.roleMine]
                .filter(Boolean)
                .join(" ")}
            >
              <span className={styles.roleIcon}>{r.icon}</span>
              <h3 className={styles.roleName}>{r.name}</h3>
              <p className={styles.roleText}>{r.text}</p>
              <span className={styles.roleHow}>
                {user?.roles.some((mine) => ROLE_KEY[mine] === r.name) ? "Твоя роль" : r.how}
              </span>
            </li>
          ))}
        </ul>
      </section>

      {/* ---------- Вопросы ---------- */}
      <section className={[styles.section, styles.faqSection].join(" ")} aria-labelledby="faq-title">
        <header className={styles.sectionHead}>
          <p className={styles.eyebrow}>Вопросы</p>
          <h2 id="faq-title" className={styles.sectionTitle}>
            Частые вопросы
          </h2>
        </header>
        <div className={styles.faq}>
          {FAQ.map((item) => (
            <details key={item.q} className={styles.faqItem}>
              <summary className={styles.faqQuestion}>
                {item.q}
                <span className={styles.faqToggle} aria-hidden="true" />
              </summary>
              <p className={styles.faqAnswer}>
                {item.a}
                {item.link && (
                  <>
                    {" "}
                    <Link to={item.link.to} className={styles.inlineLink}>
                      {item.link.label}
                    </Link>
                  </>
                )}
              </p>
            </details>
          ))}
        </div>
      </section>

      {/* ---------- Финал ---------- */}
      <section className={styles.cta} aria-labelledby="cta-title">
        <div>
          <h2 id="cta-title" className={styles.ctaTitle}>
            Остались вопросы?
          </h2>
          <p className={styles.ctaText}>
            Студсовет поможет с правами организатора, ошибками в отметках и идеями для новых мероприятий.
          </p>
        </div>
        <div className={styles.ctaActions}>
          {SUPPORT_URL && (
            <a href={SUPPORT_URL} className={styles.ctaButton} target="_blank" rel="noreferrer">
              Написать в студсовет <ArrowUpRightIcon width={16} height={16} />
            </a>
          )}
          <Link to={ROUTES.notifications} className={styles.ctaLink}>
            <BellIcon width={18} height={18} /> Мои уведомления
          </Link>
        </div>
      </section>
    </div>
  );
}

const ROLE_KEY = { STUDENT: "Студент", ORGANIZER: "Организатор", ADMIN: "Администратор" } as const;
