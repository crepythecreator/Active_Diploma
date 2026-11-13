# RGUP Active - личный кабинет с публикацией мероприятий

Веб-сервис вуза. Организаторы создают и ведут мероприятия, студенты смотрят доску мероприятий,
записываются и получают баллы за участие. Администратор выдаёт права и смотрит статистику.

## Концепция
- **Студент** - профиль (имя, фамилия, курс, группа, баллы за участие, посещённые мероприятия,
  записи на будущие), доска мероприятий, запись/отмена записи.
- **Организатор** - профиль (имя, фамилия, подразделение), свои мероприятия
  (черновики, активные, завершённые), создание и ведение, статистика по своим мероприятиям.
- **Студент + организатор** - пользователь с обеими ролями сразу, доступно всё вышеперечисленное.
- **Администратор** - выдаёт права, статистика по группам и по конкретному студенту.
- **Голосование** - второй тип события (`Event.type = POLL`): организатор задаёт один вопрос и 2-10 вариантов,
  студенты голосуют (без баллов) и могут переголосовать до окончания; итоги - у организатора.

## Принятые решения
- Регистрация открыта всем и создаёт `STUDENT`; роли `ORGANIZER`/`ADMIN` выдаёт только админ.
- Баллы задаёт организатор при создании мероприятия (`Event.points`), только копятся (списания нет).
- Запись: лимит мест `Event.capacity` (null - без лимита), очереди ожидания нет,
  записаться на уже начавшееся мероприятие (`startsAt` в прошлом) нельзя.
- Посещение отмечает организатор вручную; баллы начисляются при отметке. QR-код - в планах (не сейчас).
- Завершение автоматическое: планировщик (`services/scheduler.service.ts`, node-cron, запускается в `server.ts`
  сразу и раз в минуту) переводит `ACTIVE → COMPLETED`, когда прошёл `endsAt` (поэтому `endsAt` обязателен),
  и очищает `pendingChanges`.
- Мероприятия: категория-направление (одна, обязательна), обложка, формат (OFFLINE/ONLINE/HYBRID), ссылка для онлайна,
  фильтры и поиск на доске.
- Вход: email **или** логин + пароль. Двухфакторка - позже, не сейчас.
- Уведомления только внутри сайта (таблица `notifications`), email/push не нужны.
- Статистика: админ - по группам и по конкретному студенту; организатор - только по своим мероприятиям.
- Деплой на сторонний сервер через Docker.
- Дизайн есть в Figma, но MCP пока недоступен (лимит) - UI-библиотека не выбрана.
- Не уточнено: доп. поля студента (факультет, номер билета, аватар) и справочник групп -
  пока группа и курс вводятся свободно.

## Стек
- **Frontend:** React + Vite + React Router + TypeScript, архитектура FSD - `frontend`
- **Backend:** Node.js + Express + TypeScript, MVC - `backend`
- **БД:** PostgreSQL + TypeORM (модели в `backend/src/models`, миграции в `backend/src/migrations`)
- **Auth:** JWT (httpOnly cookie), пароли - нативный `bcrypt` (пул потоков libuv, не главный поток)
- **Валидация:** zod (`backend/src/validators`)
- **Состояние:** Redux Toolkit + RTK Query (`@reduxjs/toolkit`, `react-redux`); HTTP - axios
- **UI-каталог:** Storybook 10 (`frontend/.storybook`), истории лежат рядом с компонентом: `*.stories.tsx`
- **Прочее:** node-cron (автозавершение), multer (загрузка обложек в `UPLOAD_DIR`)
- **Деплой:** Docker (`docker-compose.yml`: db + backend + frontend/nginx); образы собирает GitHub Actions
  (`.github/workflows/docker.yml`) при пуше в main/dev → `ghcr.io/crepythecreator/rgup-backend|frontend:<ветка|sha-…>`,
  сервер - `docker compose pull && docker compose up -d` (тег - `IMAGE_TAG` в `.env`; README, «Деплой»)

## Структура
```
frontend/                   React + Vite + Feature-Sliced Design
  public/                   иконки сайта: favicon.svg/.ico, apple-touch-icon.png, icon-192/512.png, site.webmanifest («/А» на синем)
  index.html, vite.config.ts (dev-прокси /api → :4000, меняется через VITE_DEV_API_TARGET в .env.local), Dockerfile, nginx.conf
  src/
    main.tsx                точка входа
    app/                    App (AppProviders + RouterProvider), router, layouts (SessionRoot - проверка сессии; AuthLayout - вход/регистрация
                            без шапки и подвала; RootLayout - шапка + Outlet + подвал для вошедших),
                            providers (StoreProvider), store, styles
    pages/                  events-board (главная), profile (пропуск, итоги, история), my-registrations, event-details, about,
                            not-found, forbidden, login, register, notifications, settings,
                            organizer-events, event-editor,
                            admin-overview, admin-stats-groups (группы и группа), admin-stats-students (карточка), admin-users
    widgets/                header (Header = логотип + NavTabs + HeaderActions = NotificationsBell + UserMenu), footer, sidebar, profile-student,
                            profile-organizer (OrganizedEvents - «Проведено тобой» в профиле),
                            event-editor (мастер создания/правки: шапка со статусом, этапы, карточка шага, кнопки),
                            events-board, events-filters (EventsCatalogHeader), event-details (EventDetails), my-registrations, participation-history,
                            activity-summary (итоги активности), my-registrations («Ты в списке» с отменой), achievements,
                            participation-history (ParticipationHistory, ParticipationOverview, PortfolioNote),
                            organizer-events-tabs, event-stats (итоги завершённого: цифры, графики, отметка посещения),
                            stats-charts (плитки, по месяцам, по направлениям), admin-users-table,
                            admin-header (вкладки «Обзор / Группы / Пользователи» и период - useStatsPeriod)
    features/               auth-login, auth-register, auth-logout, events-search,
                            event-editor (форма, шаги, проверки, useEventEditor; поля шагов), event-publish, event-complete,
                            event-register, event-cancel-registration, event-mark-attendance,
                            event-notify-participants, profile-edit, password-change, notification-settings,
                            user-roles-manage, event-student-organizers (команда мероприятия), event-report (скачать отчёт),
                            profile-avatar (фото профиля), poll-vote (голос и переголосование - PollVoteCard),
                            event-winners (призёры и призы в итогах - WinnersCard)
    entities/               user (+ adminUsersApi), event, category, registration, notification, session, achievement,
                            stats (статистика админа, периоды)
    shared/                 api (клиент), config, lib, ui, assets (картинки для историй Storybook)
backend/                    Express, MVC
  Dockerfile, .env.example
  src/
    app.ts, server.ts       приложение и запуск
    config/                 env, data-source.ts (TypeORM)
    models/                 User, StudentProfile, OrganizerProfile, Event, EventRegistration,
                            EventStudentOrganizer, EventWinner, PollVote, Category, Notification - «M»
    controllers/            auth, profile, events, registrations, categories, notifications,
                            stats, uploads, admin - «C», только HTTP (req/res)
    services/               бизнес-логика и работа с БД (+ scheduler.service.ts)
    routes/                 index.ts + по одному файлу на контроллер
    middleware/             auth (JWT), roles, validate, upload, error
    validators/             zod-схемы
    migrations/             миграции TypeORM
    seeds/                  справочные данные (категории), `npm run seed`
    utils/                  jwt, password
  «V» отсутствует: API отдаёт JSON
docs/                       architecture.md, api.md
docker-compose.yml          прод: db + backend + frontend (nginx проксирует /api)
docker-compose.dev.yml      только PostgreSQL для локальной разработки
```

### Правила FSD (frontend)
- Слои: `app → pages → widgets → features → entities → shared`; слой импортирует только нижележащие.
- Слайсы одного слоя не импортируют друг друга.
- Сегменты слайса: `ui/`, `model/`, `api/`; публичный API слайса - только через `index.ts`.
- Алиасы: `@/pages/*`, `@/widgets/*`, `@/features/*`, `@/entities/*`, `@/shared/*`.
- Роуты настраиваются в `src/app/router` (`createBrowserRouter`, страницы через `lazy`); адреса - `ROUTES`
  из `@/shared/config`. `/` → `/events`; старый `/pass` → `/profile`.
- Вкладки шапки - по ролям (`navTabs` в `RootLayout`): всем «Мероприятия», студенту «Мои записи» (`/registrations`),
  организатору «Мои события» (`/organizer/events`), администратору «Админ» (`/admin`). Пропуск - в профиле (меню у аватара).
  На телефоне вкладки шапки - 15px, чтобы помещались все четыре.
- Администрирование: `/admin` (обзор), `/admin/groups` → `/admin/groups/:group` (студенты) → `/admin/students/:id`
  (карточка), `/admin/users` (пользователи и права, окно `EditUserDialog` из features/user-roles-manage). Разделы -
  вкладками `AdminHeader`; период (семестр по умолчанию / учебный год / всё время) - в адресе `?period=`, переносится
  между разделами. Поиск, роль и страница пользователей - тоже в адресе.
- Редактор мероприятия (`pages/event-editor` → `widgets/event-editor` → `features/event-editor`): `/organizer/events/new`
  и `/organizer/events/:id/edit` - одна страница; шаг в адресе (`?step=2`, replace). 5 шагов: Основное, Когда и где,
  Расписание, Участие, Оформление (`EVENT_EDITOR_STEPS`, у шага `fields` - ключи ошибок как в API). «Далее» проверяет шаг
  и сохраняет: первое сохранение - POST (черновик), ответ кладётся в кэш `getEditableEvent`, адрес меняется на `/:id/edit`;
  дальше PATCH всей формы. Вперёд - только на пройденные шаги. «Сохранить черновик» - нужны название и категория.
  Опубликованное: «Далее» сохраняет правки в черновик правок (`PUT /events/:id/pending` → `Event.pendingChanges`),
  студенты видят прежнюю версию; редактор при открытии продолжает с правок (`withPendingChanges`). «Сохранить
  изменения» сравнивает форму с опубликованной версией: есть отличия - PATCH (только полностью заполненное,
  записавшимся - уведомление), нет - черновик правок удаляется; затем окно «Событие изменено» / «Изменений нет»
  с «Перейти к событию». «Отменить изменения» - вернуть опубликованную версию (`DELETE /events/:id/pending`). Последний шаг - «Опубликовать» (проверка всех
  шагов → сохранение → `POST /publish` → «Мои события»). Ошибки сервера по полям открывают шаг с первой ошибкой.
  Несохранённое: уход по ссылке (`useBlocker`) и закрытие вкладки спрашивают подтверждение.
  Поля шагов - `STEP_FIELDS` в виджете (Basics, When, Schedule, Participation, Design из features/event-editor).
  «Формат» в макете - тип встречи (`kind`: Лекция, Практикум…), а очно/онлайн (`format`) - чипами на шаге «Когда и где».
  Шаг 2: дата (`DateInput` - «7 ноября 2026, суббота», внутри системный календарь), начало и окончание в один день
  (списки с шагом 15 мин; при смене начала длительность сохраняется), место (подсказки - места прошлых событий
  организатора) и «Как найти», для онлайна - ссылка. Шаг 3 (необязательный): пункты программы `{ start, end, title, host }`
  должны уложиться во время события (`eventWindow`, списки с шагом 5 мин). Время программы следует за событием:
  перенос начала на шаге 2 сдвигает все пункты (`shiftProgram`), перестановка пересчитывает время - длительность едет
  с пунктом, расписание начинается там же, перерывы остаются на местах (`reorderProgram`, entities/event; так же
  на странице события). Порядок - перетаскиванием за ручку
  (`useDragReorder` из shared/lib: pointer events на window + стрелки с клавиатуры); у пунктов в форме клиентский `id`.
  Форма пункта - не `<form>` (вложена в форму шага): Enter в её поле добавляет пункт, а не отправляет шаг.
  Шаг 4: вместимость (обязательна), «Запись до» (до начала или за 1/2/3/7 дней в 23:59; перенос начала раньше срока
  сбрасывает его), стоимость (бесплатно/платно + сумма), баллы, условия участия (обязательны), пояснение про автозапись.
  Шаг 5: превью - `EventTicketCover` (entities/event: «билет» с названием, датой, типом и временем или своя обложка),
  загрузка обложки (`useUploadCoverMutation`, JPG/PNG/WebP до 10 МБ), сводка шагов 1–4 со ссылками «Изменить»
  (незаполненный - красный с причиной), карточка организатора (из `GET /profile`), «Опубликовать событие».
  В каталоге (`EventCard`) событие без своей обложки показывается тем же «билетом».
- Событие `/events/:id` (`app/router/EventsRoutes.tsx`): «Подробнее» на доске ведёт туда со state `OPEN_AS_MODAL` -
  модалка поверх доски (доска не перемонтируется, закрытие - `navigate(-1)`, содержимое - `EventDetails`); по прямой
  ссылке state нет - отдельная страница (`EventDetailsPage`): слева `EventArticle` (widgets/event-details), справа -
  у студента запись и баллы (+ `MobileRegisterBar` на телефоне), у организатора своего события - `OrganizerEventAside`
  (widgets/event-management: управление, регистрация с закрытием/открытием, посещаемость, участники с поиском,
  фильтром «Не отмечены» и меню «⋯» - отметка посещения, CSV, «Написать всем» - уведомление участникам), программа - с перестановкой
  (`EditableProgram`, сохраняется сама; при черновике правок - только в редакторе, иначе сохранение его затрёт). `?view=student` - своё событие глазами студента. На телефоне у организатора
  колонка управления - первой. «Мои события»: черновик - в редактор, остальное - на эту страницу.
  Завершённое у организатора открывается вкладкой «Итоги» (`widgets/event-stats` → `EventResults`), `?tab=page` -
  «Страница мероприятия» (описание и управление, как раньше). Итоги считаются на клиенте по списку участников
  (`eventStats`; тот же кэш, что у отметки - цифры и графики меняются сразу): плитки (пришли, явка, записались/мест,
  не пришли, начислено баллов, отменили), «Как шла запись» (накопительно по дням, SVG с подсказкой при наведении и скрытой
  таблицей), «Явка по курсам» (полосы пришли / не пришли / без отметки), «По группам» (таблица). Справа (на телефоне - после
  плиток) - «Отметка посещения»: у строки кнопки ✓ «пришли» и ✕ «не пришли», нажатие на выбранную снимает отметку;
  сохраняется сразу (отметка в кэше оптимистичная, при ошибке откатывается), поиск, фильтры «Без отметки» / «Пришли» /
  «Не пришли», массово для найденных без отметки - «Пришли все» и «Остальные не пришли» с подтверждением.
  На ПК список прокручивается внутри прилипающей карточки, на узком - первые 8 и «Показать всех». Модалки - `Modal`
  из shared/ui (нативный `<dialog>`, портал в body, анимация скрытия; ≤640px - шторка снизу).
- Доступ - вложенностью маршрутов в `app/router/index.tsx`, страницы сами ничего не проверяют:
  `GuestRoute` - только гости (`/login`, `/register`; вошедшего - на `state.from` или главную);
  `ProtectedRoute` - всё остальное, только после входа (гостя - на `/login` с `state.from` = путь + query + hash;
  истёкшая сессия (401) → тот же редирект); внутри него `RoleRoute roles={[…]}` - группы организатора и админа
  (без роли - «Нет доступа» на том же адресе, `pages/forbidden`). Новую страницу кладём в нужную группу.
  Макет тоже по группе: гостям `AuthLayout` (название и форма по центру), вошедшим `RootLayout`.
  Пока `/auth/me` не ответил - `PageLoader` на весь экран (без шапки).
  Это только интерфейс: права всё равно проверяет сервер (middleware `roles`).
- `getRedirectFrom(state)` принимает только внутренние пути (не `//evil.example`). Явный выход ведёт на `/login` без `from`.
- `SessionRoot` (корень роутера) вызывает `useMeQuery`; `RootLayout` связывает шапку со store: уведомления с опросом, logout.
- Смена страниц - плавная: `usePageFadeIn` (app/layouts) проявляет `<main>` RootLayout при переходе на другую
  страницу (`pageKey`: путь; смена ?параметров и событие модалкой - та же страница; replace - без анимации),
  только opacity через Web Animations. View Transitions не используем: в iOS Safari ломали прокрутку и мигали шапкой.
  Прокрутка - `ScrollRestoration getKey={pageKey}` в `SessionRoot` (новая страница сверху, «назад» - на прежнее место).
- API-клиент ходит на относительный `/api` (dev - прокси Vite, прод - nginx), CORS не нужен.

### Состояние (frontend)
- Серверные данные - только через RTK Query: `shared/api/baseApi.ts` (единый `createApi`,
  401 → экшен `unauthorized`), эндпоинты - `injectEndpoints` в `entities/*/api/*Api.ts`.
  Не копировать ответы сервера в обычные слайсы.
- Все запросы идут через axios: экземпляр `http` (`shared/api/http.ts`: baseURL `/api`, `withCredentials`,
  таймаут 15 с) и `axiosBaseQuery`. В эндпоинтах аргументы в терминах axios: `{ url, method, data, params }`
  (не `body`). Ошибка в RTK Query - `HttpError { status, data, message }`
  (status: HTTP-код | `NETWORK_ERROR` | `TIMEOUT`). Не вызывать `fetch` напрямую.
- Кэш: неиспользуемые данные живут 5 мин (`keepUnusedDataFor: 300`), категории - сутки.
  Ключ кэша доски - очищенные фильтры (`serializeQueryArgs`): `{ q: "" }` и `{}` - один запрос.
- Теги: `Session`, `Profile`, `Event` (+ `LIST`, `MINE`, id), `Registration`, `Notification`, `Category`,
  `AdminUser`, `Stats`, `StudentOrganizer` (id мероприятия).
  Мутация обязана инвалидировать всё, что меняет (запись → `Event:id` + `Registration`;
  отметка посещения → ещё и `Profile`, т.к. меняются баллы).
- Уведомления: прочтение оптимистичное (`updateQueryData` + откат), опрос раз в 60 с
  (`NOTIFICATIONS_POLLING_MS` → `pollingInterval`).
- Доска мероприятий: с сервера - только события месяца (`useGetEventsQuery({ dateFrom, dateTo })`,
  один запрос на месяц); поиск, категория и сортировка - на клиенте (`filterEvents` из features/events-search),
  без запросов. Чипы категорий - только категории событий месяца (`categoriesOf`), `GET /categories` доска не вызывает;
  при смене месяца категория сбрасывается. Свежие данные - кнопка «Обновить» (`refetch`). Если событий в месяце станет много
  (сотни+) - вернуть фильтры на сервер с пагинацией (API их уже принимает).
- Загрузка без рывков: вместо текста «Загружаем…» - заглушки в размер содержимого (`Skeleton` из shared/ui,
  `EventCardSkeleton`, `EventDetailsSkeleton`), данные и обложки проявляются плавно. Событие подгружается заранее
  при наведении/фокусе на «Подробнее» (`usePrefetchEvent`), код модалки - пока открыта доска; модалка открывается
  уже с данными, а если ответа нет 300 мс - с заглушкой.
- Клиентские слайсы: `session` (entities/session: пользователь, статус unknown/authenticated/guest),
  `eventsFilters` (features/events-search: фильтры доски - переживают переход между страницами).
- Store: `app/store` (`combineSlices`); `RootState`/`AppDispatch` объявлены глобально, типизированные
  хуки - `useAppDispatch`/`useAppSelector` из `@/shared/lib`. Logout → `resetApiState()`.

## Роли
Роли хранятся массивом `User.roles`: `STUDENT`, `ORGANIZER`, `ADMIN` (можно сочетать).
- `STUDENT` - профиль студента (`StudentProfile`: курс, группа `groupName`, баллы), запись на мероприятия
- `ORGANIZER` - профиль организатора (`OrganizerProfile`: подразделение), CRUD своих мероприятий
- `ADMIN` - управление пользователями и ролями, общая статистика

## Модель данных
- `User` (email, login, passwordHash, firstName, lastName, roles[], isBlocked, avatarUrl, avatarOriginalUrl, avatarCrop,
  notificationSettings, personalDataConsentAt) - `avatarUrl` - фото профиля `/uploads/avatars/<uuid>.jpg` (null - инициалы), исходник и кадр - для
  перекадрирования;
  `notificationSettings` (jsonb): отключённые разделы уведомлений `{ messages: false }`, нет ключа - включено
- `StudentProfile` 1:1 User (course 1–6, groupName, points ≥ 0)
- `OrganizerProfile` 1:1 User (department)
- `Event` (title, description, location, kind, format, onlineUrl, coverUrl, startsAt, endsAt, points,
  capacity, registrationDeadline, price, status, organizer, category). `registrationDeadline` - до какого момента запись
  (null - до начала, не позже `startsAt`), `price` - рубли, 0 - бесплатно. `kind` - тип встречи (LECTURE, WORKSHOP, PRACTICUM, MASTERCLASS, MEETING,
  COMPETITION, HACKATHON, EXCURSION, CAMPAIGN, FESTIVAL), необязателен, на обложке вместо формата.
  Черновик (DRAFT) сохраняется по шагам: `startsAt`/`endsAt` могут быть null; у ACTIVE/COMPLETED даты есть всегда (CHECK).
- У `Event` для подробной страницы: `tagline` (заголовок описания), `locationDetails` (этаж, вход),
  `program` (jsonb: `{ start, end, title, description?, host? }[]`, host - ведущий), `requirements` («Что нужно знать»);
  в ответе API у организатора - `department` и `email`. Запись открыта до `startsAt`.
- `Category` 1:N Event - направление мероприятия, у мероприятия ровно одна категория (обязательна)

Категории - фиксированный справочник направлений (сид `backend/src/seeds/categories.ts`,
`npm run seed`, идемпотентно; в Docker выполняется при старте после миграций): Наука, Творчество,
Волонтерство, Спорт, Медиа, Студенческое самоуправление, Проектная деятельность,
Гражданско-правовая деятельность, Духовно-нравственная деятельность, Экология,
Международное сотрудничество, Профориентация, Туризм, Патриотика.
Новые категории добавляются в сид, организаторы их не создают. Тегов нет.
- `EventRegistration` User × Event, уникальная пара (status: REGISTERED | ATTENDED | MISSED | CANCELED).
  REGISTERED - записан, без отметки; ATTENDED - пришёл; MISSED - не пришёл (отметил организатор); CANCELED - отменил.
  Место занимают все, кроме CANCELED (`OCCUPYING_STATUSES` в models/EventRegistration): они в `registeredCount`,
  в списке участников, получают сообщения и уведомления об изменениях. Отменить запись можно только из REGISTERED.
  `pointsAwarded` - сколько баллов начислено за эту запись (0, пока не ATTENDED): снятие отметки вычитает его, а не текущие
  `Event.points` (баллы опубликованного можно поменять уже после отметки). Статистика, «О сервисе» и достижения
  считают баллы по нему.
- Голосование - `Event` с `type = POLL` (тип задаётся при создании, `POST /events` `{ type }`, дальше не меняется) и
  `poll` (jsonb): `{ question, options: { id, text }[], multiple, anonymous, resultsHidden }`. id вариантов выдаёт сервер
  (`normalizePoll`: известные id сохраняются, новым - `randomUUID`). Сроки - `startsAt` (открытие) и `endsAt` (закрытие;
  планировщик переводит в COMPLETED, как мероприятие). Записи, места, программы, баллов у голосования нет; в статистике
  админа и «О сервисе» голосования не считаются (`type = 'EVENT'`), в «Проведено тобой» - тоже.
- `PollVote` (event, user, optionId) - строка на выбранный вариант, уникальна тройка; переголосовать - заменить свои
  строки целиком (одна транзакция, `pg_advisory_xact_lock` на пару «голосование + студент»). Пользователь хранится и
  у анонимного (один голос на студента), но организатору анонимного не показывается.
- Призы: `Event.prizes` (jsonb `string[]`: [0] - приз за 1 место, 2 и 3 - по желанию; [] - без призов) и `EventWinner`
  (event, user, place 1-3; уникальна пара event × user - у студента одно место; на место - один или несколько, команда).
  Призёры - только из пришедших (ATTENDED); снятая отметка посещения удаляет и место (`applyAttendance`).
  Баллов за место нет. Призов не может стать меньше, чем занято мест (400 `errors.prizes`).
- `EventStudentOrganizer` Event × User, уникальная пара - организаторы-студенты (команда мероприятия), добавляет
  организатор; попадают в отчёт.
- `Notification` (user, type, title, body, event?/eventId, isRead); type: REGISTRATION_CONFIRMED, ATTENDANCE_MARKED,
  EVENT_UPDATED, EVENT_CANCELED, EVENT_COMPLETED, ROLE_CHANGED, ORGANIZER_MESSAGE, PRIZE_AWARDED

Посещённые = регистрации ATTENDED; будущие записи = REGISTERED на мероприятия с датой в будущем.
Отметку посещения ставит организатор на странице события; снятие отметки возвращает баллы (исправление ошибки).
Уровни активиста - по баллам, задаются на сервере (`backend/src/config/levels.ts`): Новичок 0, Участник 100,
Активист 300, Лидер 600, Наставник 1000, Легенда университета 1500. `GET /profile` отдаёт в `studentProfile`
`level`, `nextLevel` (null - максимальный), `eventsCount` (ATTENDED) и `helpHours` - сумму длительностей
посещённых мероприятий, не больше 8 ч на каждые начатые сутки (двухдневный хакатон = 16 ч, а не 32).
Баллы: при отметке ATTENDED `Event.points` прибавляется к `StudentProfile.points` и запоминается в `pointsAwarded`
(в одной транзакции; повторная отметка не начисляет повторно); `StudentProfile.points` = сумма `pointsAwarded`.

## Жизненный цикл мероприятия
`DRAFT → ACTIVE → COMPLETED` (DRAFT виден только организатору; ACTIVE - на доске, запись открыта
до `startsAt`; COMPLETED ставится автоматически после `endsAt`).

## API (префикс `/api`)
- `POST /auth/register` (студент: имя, фамилия, email, логин, пароль, курс, группа и `personalDataConsent: true` -
  согласие на обработку персональных данных, без него 400; время согласия - `User.personalDataConsentAt`, у созданных
  до галочки null; на фронте - обязательный `Checkbox` из shared/ui в форме; сразу входит - ставит cookie
  и возвращает пользователя), `POST /auth/login` (`identifier` - email или логин), `POST /auth/logout`, `GET /auth/me`.
  Правила полей - `validators/auth.schema.ts`, на фронте те же в `features/auth-register/model/validateRegister.ts`.
- Ошибки: `{ message, errors?: { поле: текст } }`; 400 - валидация, 409 - конфликт (email/логин заняты, в `errors`),
  401 - неверный логин или пароль, 403 - заблокирован. На фронте - `getErrorMessage` / `getFieldErrors` из `@/shared/api`.
- `GET/PATCH /profile` - свой профиль (имя, фамилия; курс и группа - студенту; подразделение - организатору;
  email, логин и баллы не меняются; `notificationSettings` - переданные разделы меняются, остальные как были),
  `POST /profile/password` (`currentPassword`, `newPassword`)
- Фото профиля: `PUT /profile/avatar` (multipart: `file` - готовый кадр, `original` - исходник, необязателен, `crop` -
  JSON `{ cx, cy, zoom }`: центр кадра в долях исходника и увеличение 1–10; JPG/PNG/WebP до 10 МБ → `UPLOAD_DIR/avatars`)
  и `DELETE /profile/avatar` - ответ - профиль. С `original` - новое фото, без него - перекадрирование прежнего исходника.
  Заменённые файлы удаляются; кадр проверяется после записи файлов (multipart), при ошибке загруженное стирается.
  В `GET /profile` - `avatarUrl`, `avatarOriginalUrl`, `avatarCrop`; в остальных ответах - только `avatarUrl`
  (`/auth/me` - шапка, участники мероприятия, пользователи и студенты группы в админке; `Avatar` с `photoUrl`).
  Фронт (features/profile-avatar): в настройках над формой - `AvatarUploader` («Загрузить/Заменить фото», «Изменить»,
  «Удалить», сохраняется сразу). Выбор файла и «Изменить» открывают `AvatarCropDialog`: фото двигается мышью или
  пальцем под круглой маской, масштаб - ползунком, колёсиком, щипком, кнопками и +/−, стрелки - сдвиг; «Выбрать другое
  фото». Обработка - в браузере (`avatarImage.ts`): исходник ≤1600px и кадр 512px - JPEG, поворот по EXIF учитывает
  `createImageBitmap`; на сервере обработки картинок нет. У старых фото без исходника «Изменить» кадрирует само фото
  и отправляет его как исходник.
- Настройки уведомлений: разделы `messages` (ORGANIZER_MESSAGE), `registrations` (REGISTRATION_CONFIRMED,
  ATTENDANCE_MARKED), `events` (EVENT_UPDATED/CANCELED/COMPLETED) - `config/notificationTopics.ts`; об аккаунте
  (ROLE_CHANGED) отключить нельзя. Каждое новое уведомление создаётся только для `allowedRecipients`
  (services/notifications.service) - отключившие раздел его не получают; `sent`/`notifiedCount` - без них.
  Страница `/settings` (pages/settings, всем вошедшим): личные данные (features/profile-edit), смена пароля
  (features/password-change), переключатели разделов (features/notification-settings, `Switch` из shared/ui,
  сохраняется сразу). Открыт один раздел, он в адресе (`?section=security|notifications`, без параметра - личные
  данные); остальные скрыты (`hidden`), а не размонтированы - ввод не теряется. На ПК разделы столбиком слева
  (открытый подсвечен), на телефоне - строкой чипов над карточкой (докручивается к открытому).
  Смена имени обновляет и сессию (шапку).
- `GET /health` - проверка, что API живо
- `GET /events` - доска: только ACTIVE; фильтры q (название/описание/место), categoryId, format, dateFrom/dateTo
  (по `startsAt`, [from, to)); sort: date_asc | date_desc; до 500 штук. В каждом - `registeredCount`
  (REGISTERED + ATTENDED) и `myRegistrationStatus` текущего пользователя.
- `GET /events/:id` - с подробностями (tagline, locationDetails, program, requirements, организатор с department
  и email); ACTIVE и COMPLETED видны всем вошедшим, DRAFT - только своему организатору (остальным 404).
- `GET /events/mine?status=` - ORGANIZER: свои, все статусы (черновики без даты первыми); у каждого ещё
  `attendedCount` (посещение отмечено)
- `POST /events` - ORGANIZER: новый черновик, обязательны только `title` (3–80) и `categoryId`; остальное - по шагам.
  `PATCH /events/:id` - своё: черновик - любые поля (null - очистить); опубликованное - только оставаясь полным
  (как при публикации) и не меньше мест, чем записано; очищает `pendingChanges` и шлёт записавшимся уведомление
  EVENT_UPDATED, если поменялось важное для них (название, дата и время, место, формат и ссылка, программа, описание,
  условия, стоимость, баллы; вместимость, срок записи и обложка - нет); в ответе `notifiedCount`.
  Завершённое - 409. `DELETE /events/:id` - только свой черновик.
- В `GET /events/:id` своему организатору - ещё `canceledCount` (сколько отменили запись) для итогов.
- `PUT /events/:id/pending` (поля как в PATCH, проверяется только формат) / `DELETE /events/:id/pending` - ORGANIZER,
  своё ACTIVE: черновик правок. `pendingChanges` в `GET /events/:id` - только своему организатору.
  Чужое - 404.
- `POST /events/:id/publish` - ORGANIZER, свой черновик → ACTIVE; не хватает данных - 400 с `errors` по полям
  (`publishProblems`: описание от 20 символов, даты, начало в будущем, место для офлайна, ссылка для онлайна,
  вместимость, условия участия, срок записи в будущем).
- `POST /uploads/cover` - ORGANIZER, multipart, поле `file` (JPG/PNG/WebP до 10 МБ) → `{ url: "/uploads/covers/<uuid>.jpg" }`.
  Файлы - в `UPLOAD_DIR/covers` (в git не попадают), раздаются backend по `/uploads` (nginx и dev-прокси Vite
  проксируют `/uploads`). `coverUrl` мероприятия принимается только такого вида.
- `POST /events/:id/register`, `DELETE /events/:id/register` - STUDENT; в ответе обновлённое мероприятие.
  Запись: только ACTIVE, до `registrationDeadline` (если задан) и до `startsAt`, есть место, не своё мероприятие; строка мероприятия блокируется
  (`FOR UPDATE`) - последнее место не займут двое. Повторная запись после отмены - та же строка обратно
  в REGISTERED. Создаёт уведомление REGISTRATION_CONFIRMED. Отмена - только REGISTERED и до начала
  (→ CANCELED). Ошибки - 409 с текстом для пользователя («Мест нет», «Вы уже записаны»…).
- `GET /registrations/mine` - STUDENT: история участия (REGISTERED и ATTENDED, без отменённых), новые сверху
- `GET /events/:id/registrations` - ORGANIZER, своё: участники (REGISTERED и ATTENDED) с группой, курсом и почтой.
- `PATCH /events/:id/registrations/:userId` `{ status: "ATTENDED" | "MISSED" | "REGISTERED" }` - ORGANIZER, своё:
  пришёл / не пришёл / снять отметку. Баллы меняются только при переходе в ATTENDED (+) или из него (−). Отметка
  посещения (открыта за 10 минут до начала и позже, в том числе после завершения).
  `PATCH /events/:id/registrations` `{ userIds: uuid[] (1–1000), status }` - то же сразу нескольким, одной транзакцией
  (не записан хоть один - 404, ничего не меняется); ответ - обновлённые строки. ATTENDED начисляет `Event.points`, обратно - снимает
  (не ниже 0); строка записи блокируется - двойное нажатие не начислит дважды.
- `POST /events/:id/registration/close` - закрыть запись досрочно (`registrationDeadline` = сейчас; записавшиеся
  остаются), `POST /events/:id/registration/open` - открыть снова до начала (срок → null). ORGANIZER, своё, ACTIVE.
- `GET /achievements/mine` - STUDENT: 10 достижений `{ items, unlocked, total }`. Условия - `config/achievements.ts`
  (первое посещение, 5 и 15 посещений, 5 направлений, 3 волонтёрских, 24 часа, 500 баллов, 3 месяца подряд; скрытые -
  «Ранняя пташка» (начало до 10:00 по `APP_TIMEZONE`) и «В последний вагон» (запись меньше чем за час до начала)).
  Считаются на лету по ATTENDED, таблицы нет: снятая отметка убирает и достижение. `unlockedAt` - конец мероприятия,
  на котором выполнилось условие. Скрытое не полученное - «Секретное достижение» без условия и прогресса (icon `secret`).
  Часы - `utils/participation.ts` (общие с профилем). Страница `/achievements` (pages/achievements, студентам): сводка
  «N из 10» и «Ближе всего», фильтр, карточки `AchievementBadge` (entities/achievement); в профиле - `AchievementsCard`
  с последними полученными и ссылкой «Все достижения».
- Организаторы-студенты: `GET /students?q=` - ORGANIZER, поиск студентов (имя и фамилия в любом порядке, группа, логин;
  от 2 символов, до 20, без заблокированных). `GET/POST /events/:id/student-organizers` (`{ userId }`) и
  `DELETE /events/:id/student-organizers/:userId` - ORGANIZER, своё (любой статус); ответ - команда целиком.
  Карточка `StudentOrganizersCard` (features/event-student-organizers): на шаге «Участие» редактора, справа на странице
  события (до завершения) и в «Итогах»; поиск с задержкой 300 мс, добавление и удаление сохраняются сразу.
- `GET /events/:id/report` - ORGANIZER, своё завершённое (иначе 409): отчёт .xlsx (exceljs, `services/reports.service.ts`),
  один лист, строка заголовков и одна строка: Мероприятие, Дата (`07.11.2026`, по `APP_TIMEZONE`), Организатор
  (подразделение), Ответственный (ФИО организатора), Участники-студенты (кто пришёл - ATTENDED) и Организаторы-студенты
  (нумерованные списки «Фамилия Имя, группа» в ячейке), Достижения (пусто - заполняют вручную). На фронте -
  Достижения - призёры по местам: «1 место (приз: …): Иванов Иван, ИВТ-21; Петров Пётр, ИВТ-22», место без призёров -
  «не присуждено», без призов - пусто. `DownloadReportButton` (features/event-report) в шапке завершённого события; файл - через `http` с `responseType: "blob"`
  (`fetchEventReport` в entities/event), мимо RTK Query.
- Голосование: в ответах `GET /events`, `/events/:id`, `/events/mine` у POLL - `poll` (`PollDto`: вопрос, варианты
  с `votes`, режимы, `votersCount`, `myOptionIds`, `resultsVisible`). `votes` - null, пока результаты не видны: видны
  своему организатору, всем после завершения и проголосовавшим, если не `resultsHidden`. На доске голосование видно
  во всех месяцах, пока идёт (`startsAt` раньше месяца, но `endsAt` позже его начала).
  Публикация (`pollPublishProblems`): вопрос, от двух разных непустых вариантов, начало и окончание (окончание в будущем;
  начало может быть в прошлом - голосование откроется сразу). После первого голоса `poll` не меняется (400 `errors.poll`;
  сравнение по значениям - `pollKey`, jsonb не хранит порядок ключей), остальные поля - как у мероприятия.
  `PUT /events/:id/vote` `{ optionIds }` - STUDENT: голос или переголосование (только пока идёт, не своё, один вариант
  без `multiple`); ответ - голосование (фронт кладёт его в кэш `getEvent`). `GET /events/:id/poll-results` - ORGANIZER,
  своё: по вариантам, по курсам, по дням и - у открытого - поимённо (`voters`, у анонимного null). Запись на голосование -
  409. Отчёт (`GET /events/:id/report`) у завершённого голосования - «Итоги голосования - …xlsx»: Голосование, Даты,
  Организатор, Ответственный, Вопрос, Проголосовали, Результаты («Вариант - 12 (40%)»), у открытого - ещё «Голоса».
  Фронт: «Создать голосование» в «Моих событиях» → `/organizer/events/new?type=poll`; тот же редактор с шагами
  `POLL_EDITOR_STEPS` (Основное - без типа встречи, пояснение необязательно; Вопрос - `PollStep`; Сроки - `PeriodStep`;
  Оформление), `stepsFor(type)`. Карточка доски - число голосов и кнопка на страницу. Страница и модалка - своя раскладка
  `PollDetails` (widgets/event-details), главное в ней вопрос: шапка-«билет» (название, пояснение, голоса, варианты,
  сколько осталось), крупный `PollVoteCard size="lg"` и справа (на узком - ниже) сроки с полосой времени, «Как устроено»
  и организатор. У организатора - то же, с `ManageCard` над сведениями; у завершённого - вкладка «Итоги»
  (`PollResults` из widgets/event-stats). Полосы результатов - `PollBars` (entities/event).
- Призы и призёры: `prizes` - в каждом мероприятии (поле PATCH/PUT pending, шаг «Участие» редактора: «Есть призовые
  места», 1 место, «Приз за 2/3 место»; в уведомлении об изменениях - «призы»), `places` (`{ place, prize, winners }[]`) -
  в `GET /events/:id`, если призы есть (всем). `PUT /events/:id/winners` `{ winners: { userId, place }[] }` - ORGANIZER,
  своё, после начала: призёры целиком (только ATTENDED, место с призом, у студента одно); новым и сменившим место -
  уведомление `PRIZE_AWARDED` (раздел «Записи и посещения»). `PUT /events/:id/prizes` `{ prizes }` - призы отдельно, и
  у завершённого (не черновик). `GET /registrations/mine` - у записи `award: { place, prize } | null`.
  Фронт: `PrizePlaces` (entities/event: медали золото/серебро/бронза, приз, призёры) - на странице и в модалке события
  («Призы», после назначения - «Призёры»); `WinnersCard` (features/event-winners) - в «Итогах» сразу под цифрами:
  по месту выбор из пришедших, убрать крестиком, «Изменить призы» (и задать, если их не было); в истории участия
  (`ParticipationRow`) - плашка «1 место · приз».
- `GET /categories` - справочник направлений по алфавиту
- `GET /about` - всем вошедшим: итоги за всё время (проведено мероприятий, посещений, студентов, баллов, организаторов)
  и уровни активиста из `config/levels.ts`. Страница «О сервисе» (`/about`, меню у аватара): обложка с демо-пропуском
  и билетом, живые цифры, «Как это работает», лестница уровней с «Ты здесь» (уровень студента из профиля), возможности
  организатора, роли («Твоя роль»), частые вопросы, связь со студсоветом.
- `GET /notifications` - свои, новые сверху (до 100), с `eventId`; `PATCH /notifications/:id/read` (чужое - 404),
  `POST /notifications/read-all`. По клику на уведомление с `eventId` открывается страница события.
  Страница `/notifications` (pages/notifications, для всех вошедших): тот же запрос, что у колокольчика (последние 100),
  фильтры по разделу (`NOTIFICATION_GROUPS`: сообщения организаторов, записи и посещения, изменения мероприятий,
  аккаунт; пустые не показываются) и «Только непрочитанные» - на клиенте; список по дням (`NotificationCard`).
- `POST /events/:id/notify` `{ message }` (до 1000 символов) - ORGANIZER, своё опубликованное: уведомление
  `ORGANIZER_MESSAGE` каждому участнику (REGISTERED и ATTENDED); ответ `{ sent }`. На странице события -
  «Написать всем» (features/event-notify-participants: окно с сообщением).
- Администратор (`/admin/*`, только ADMIN; `routes/admin.routes.ts` → `admin.controller` → `admin.service`, `stats.service`):
  - `GET /admin/users?q&role&page` - поиск по имени и фамилии (в любом порядке), логину, почте и группе, фильтр по роли,
    страницы по 30 → `{ items, total, page, pageSize }`.
  - `PATCH /admin/users/:id` `{ roles?, isBlocked?, department? }` - себе нельзя снять ADMIN и заблокировать себя (409);
    роль студента - только при профиле студента (409); подразделение - только организатору. Смена ролей -
    уведомление ROLE_CHANGED («Выданы права: организатор»).
  - Статистика за период `?from&to` (по `startsAt`, [from, to); без границ - всё время), только ACTIVE и COMPLETED.
    «Записались» - все, кроме отменивших; явка - пришли / записались на завершённые (`completedRegistered`).
    `GET /admin/stats/overview` - итоги, по месяцам (часовой пояс `APP_TIMEZONE`, по умолчанию Europe/Moscow),
    по направлениям, 5 мероприятий с наибольшей явкой, 5 активных организаторов. `GET /admin/stats/groups` - по группам
    (студентов, побывали, записи, пришли; баллы - накопленные за всё время). `GET /admin/stats/students?group=` -
    студенты группы. `GET /admin/stats/students/:id` - профиль (уровень, баллы, часы) и история участия.

## Соглашения
- Тексты интерфейса: «университет», а не «кампус» - даже если в макете стоит «кампус» («в университете»,
  «частью университета»).
- Поток запроса: `routes` → `middleware` → `controller` → `service` → `model`; бизнес-логика только в service, контроллер лишь разбирает req/res.
- Проверка прав - middleware `roles`, не внутри контроллеров.
- Все входные данные валидируются zod до контроллера.
- Схема БД меняется только миграциями (`synchronize: false`); в Docker миграции применяются при старте backend.
- Секреты только в `.env`, образцы в `.env.example`.
- TypeScript 7: нет `baseUrl`, в `paths` пути с `./`; backend собирается с `module: node16`.
- У каждого `@Column` тип указан явно: `tsx` (dev и CLI TypeORM) не выдаёт метаданные декораторов,
  без явного типа TypeORM падает с `ColumnTypeUndefinedError`.
- Обязательные связи - `nullable: false` (по умолчанию в TypeORM ManyToOne допускает NULL).
- Даты - только `timestamptz`.
- Индексы под запросы (проверено на объёме ~20 тыс. студентов, 400 тыс. записей): `event_registrations` - уникальная
  пара (userId, eventId) для записей студента и (eventId, status) для мест, участников, отчёта и статистики;
  `notifications` - (userId, createdAt) и eventId (SET NULL при удалении мероприятия); `users` - уникальный
  `lower(login)` (логин без учёта регистра, по нему же вход; создан в миграции, в модели `synchronize: false`),
  (lastName, firstName, id) - страница списка пользователей; поиск людей - триграммы `pg_trgm` (GIN) по имени
  в обоих порядках, логину, почте и группе (миграция `AdminSearchIndexes`, в моделях `synchronize: false`).
  Поиск людей - `matchingUserIdsSql` (utils/search): id по каждой таблице через UNION (OR через JOIN индексы
  не использует), выражения - ровно как в индексах; страница id, счётчик и профили - отдельными запросами.
  Новый запрос по связи - проверить, что под него есть индекс (у FK в PostgreSQL индекса нет).
- Пул и таймауты БД - только у сервера (`config/database.ts`, применяется в `server.ts`): пул `DB_POOL_MAX` (10),
  `statement_timeout` `DB_STATEMENT_TIMEOUT_MS` (10 с), брошенная транзакция - 30 с, запросы дольше `DB_SLOW_QUERY_MS`
  (200 мс) - в лог «Медленный запрос» (без параметров). Миграции и сид (CLI) идут без таймаутов.
- Тяжёлые агрегаты - в кэше памяти процесса (`utils/cache.ts`, `cached(key, ttl, load, staleMs)`): `/about` - 5 мин
  (+ час устаревшего), статистика админа (обзор, группы) - 1 мин (+ 10 мин) по ключу периода. Устаревшее отдаётся сразу,
  пересчёт - в фоне, один на ключ: ждёт только самый первый запрос. Запросы обзора и групп - не больше двух
  одновременно (`createLimiter(2)`, utils/limit), чтобы пересчёт не занимал пул соединений.
- Пароли - нативный `bcrypt` (cost 12, ~250 мс): считается в пуле потоков libuv, размер - `config/threadpool.ts`
  (по числу ядер, 4-16; `UV_THREADPOOL_SIZE` из окружения важнее), импортируется в `server.ts` первым. Хеши bcryptjs
  совместимы. bcryptjs (чистый JS) не возвращать: 50 одновременных входов останавливали сервер на 5+ с и давали 500.
- Нагрузка (стенд: 20 тыс. студентов, 400 тыс. записей, один процесс Node): 50 пользователей - ~27 запросов/с,
  p50 6-20 мс, CPU ~17% ядра; потолок ~950 запросов/с (упирается в одно ядро Node, не в БД); 50 одновременных
  входов - p50 1,1 с, без ошибок и без замирания остальных.
- Миграции: `npm run migration:generate --name=<Имя>` (из `backend/`), `npm run migration:run`. Первая - `Init`.
- UUID - `gen_random_uuid()` (`uuidExtension: "pgcrypto"`, `installExtensions: false`) - встроено, без расширений.
  Единственное расширение - `pg_trgm` (поиск людей, миграция `AdminSearchIndexes`): «доверенное», создаёт владелец БД,
  суперпользователь не нужен.
- Авторизация: в JWT только id пользователя (`sub`), cookie `rgup_session` (httpOnly, sameSite=lax, Secure - по
  `COOKIE_SECURE`, по умолчанию в production). `requireAuth` на каждом запросе читает роли и `isBlocked` из БД -
  выдача прав и блокировка действуют сразу. Текущий пользователь в контроллере - `currentUser(req)`.
- Ошибки - `throw new HttpError(status, message, errors?)` из `middleware/error`; Express 5 сам ловит ошибки
  async-обработчиков. Валидация - `validate(schema)`, сообщения zod по-русски (`z.locales.ru()` в app.ts).
- Вход: не подсказываем, что неверно (логин или пароль), время ответа одинаковое; не больше 10 попыток
  за 15 минут на «IP + логин» (`middleware/rateLimit`, в памяти процесса). Логин сравнивается без учёта регистра,
  email хранится в нижнем регистре. Пароль: от 8 символов, не длиннее 72 байт (bcrypt).
- В production без `JWT_SECRET` от 32 символов (и с `change-me`) backend не запустится (`config/env.ts`).

## Локальная разработка
- БД: `docker compose -f docker-compose.dev.yml up -d`; затем `backend/.env` из `.env.example`.
- `npm install` и `npm run install:all` (из корня; корневой `npm install` ставит `concurrently`), затем `npm run dev` -
  backend и frontend одной командой (Ctrl+C останавливает оба); по отдельности - `npm run dev:backend`, `npm run dev:frontend`.
- Телефон в той же Wi-Fi: `npx vite --host --port 3100` из `frontend/` (прокси `/api` и `/uploads` - на backend :4000).
- Storybook: `npm run storybook` из `frontend/` (порт 6006). Каждый компонент в `shared/ui` сопровождается историей.
- Адаптив компонентов - через container queries (`container-type: inline-size`), а не media queries:
  раскладка зависит от ширины самого блока; брейкпоинт ПК/телефон - 560px.
  Правила внутри `@container` действуют только на потомков: элемент с `container-type` сам не
  перестраивается (ни его стили, ни CSS-переменные). Раскладку и переменные задавать на внутренней обёртке.
  Исключение - шапка и всплывающие панели (`Popover`): они зависят от экрана (`@media`, хук `useMediaQuery`).
  Поля ввода (`Field`) на сенсорных экранах (`@media (pointer: coarse)`) - 16px: иначе iOS приближает страницу
  при фокусе. `maximum-scale` в viewport не ставим - он отключает и увеличение щипком.
- Пока открыта модалка (`Modal`) или шторка `Popover` на телефоне, страница под ними не прокручивается -
  `useScrollLock` (shared/lib): body фиксируется на текущей прокрутке (`overflow: hidden` на iOS не помогает),
  при закрытии прокрутка возвращается; блокировки считаются (модалка поверх шторки). Новым окнам - тот же хук.
- Шторки на телефоне (≤640px: `Modal` и `Popover`) закрываются свайпом вниз - `useSwipeToClose` (shared/lib):
  шторка едет за пальцем, закрытие - от 100px или смахиванием (от 0.45 px/мс по последним 100 мс), иначе возврат;
  если содержимое прокручено не до верха - свайп прокручивает его; внутри `[data-no-swipe]` (своё перетаскивание,
  например кадрирование фото) шторка не тянется. Modal доигрывает свою анимацию закрытия с места,
  где отпустили; Popover доезжает вниз сам (`animateOut`).
  Шапка: >1140px - одна строка; ≤1140px - две строки (вкладки на всю ширину); ≤640px - без имени у аватара;
  длинное имя обрезается многоточием.
  На телефоне (≤640px) `Popover` становится шторкой снизу. Подвал: ПК 92px в одну строку, ≤640px - 133px в три строки.
- Шрифты - два токена в globals.css: `--font-body` (обычный текст, задан у `body` и у корней компонентов) и
  `--font-heading` (заголовки `h1`-`h6` - глобальным правилом, плюс «заголовочные» элементы без тега h: логотип,
  название на билете, промо и т.п. - `font-family: var(--font-heading, …)` в их классе). Сейчас заголовки -
  Onest, текст - Golos Text (variable, с кириллицей, пакеты `@fontsource-variable/*`). Подключение - `app/styles/fonts.css`. Классам заголовков `font-family` не задавать, иначе
  глобальное правило перебьётся; кнопкам и полям - `font: inherit` или `var(--font-body)`.
- Ширина страницы ограничена `--page-max-width: 1440px` (шапка, контент, подвал); фоны тянутся на всю ширину.
- Шапка закреплена сверху: прилипающие колонки (`position: sticky`) ставим на `top: var(--sticky-top)`, якоря -
  `scroll-margin-top: var(--sticky-top)` (globals.css: `--header-offset` - высота шапки по брейкпоинтам + 24px),
  иначе они уходят под шапку. Меняя высоту шапки - обновить `--header-offset`.
- Боковые отступы - `--page-gutter` (globals.css): 64px, на телефоне (≤640px) 20px; одни для шапки, контента и подвала.
- Прод: `.env` в корне (из `.env.example`) → `docker compose up -d --build`.

## Статус
Frontend работает: store, роутер с защитой по ролям, шапка (вкладки по ролям), подвал, вход и регистрация;
доска `/events` (один запрос на месяц, фильтры на клиенте, «Обновить», запись с показом ошибок) и событие
`/events/:id` (модалка с доски / страница по ссылке, запись и отмена); профиль `/profile` (пропуск, итоги, история
участия, достижения (последние полученные, «Все достижения» → `/achievements`), портфолио - кнопка неактивна; организатору - «Проведено тобой»:
завершённые мероприятия с явкой и кнопкой «Отчёт» → итоги); «Мои записи» `/registrations`
(предстоящие с отменой, история по семестрам); организатор - «Мои события» (временный список до макета) и мастер
создания события (все 5 шагов по макетам, публикация, загрузка обложки); страница события - у студента и у организатора
(управление, регистрация, посещаемость, участники; у завершённого - «Итоги» с графиками и отметкой посещения); «Уведомления» с фильтрами; «Настройки» (данные профиля, пароль, разделы уведомлений); администрирование (обзор,
группы и студенты, пользователи и права); «О сервисе».

Backend работает: миграции `Init`, `EventDrafts`, auth, профиль (уровень и часы), `GET /events`, `GET /events/:id`,
запись и отмена, `GET /registrations/mine`, `GET /categories`, мероприятия организатора (mine, создание, правка,
публикация, удаление черновика), загрузка обложек, участники, отметка посещения с баллами, закрытие/открытие записи. Миграции: `Init`, `EventDrafts`, `EventRegistrationTerms`, `OrganizerMessage`, `EventPendingChanges`, `NotificationSettings`,
`RegistrationMissed`, `EventStudentOrganizers`, `UserAvatar`, `UserAvatarOriginal`, `DbIndexesAndAwardedPoints`, `AdminSearchIndexes`,
`Polls`, `PersonalDataConsent`, `EventPrizes`.
уведомления (свои, прочтение, сообщение организатора участникам, об изменениях события), черновик правок опубликованного.
автозавершение (планировщик), массовая отметка посещения.
админка (пользователи и права, статистика).
Заглушки: отмена события (нужен статус), автоматические напоминания, общая статистика организатора.

Дальше: «Мои события» по макету → отмена события и автоматические уведомления (посещение отмечено, изменения) →
автозавершение → статистика → админка.
