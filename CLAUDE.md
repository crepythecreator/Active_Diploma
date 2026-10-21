# RGUP Active — личный кабинет с публикацией мероприятий

Веб-сервис для студентов и организаторов мероприятий вуза. Организаторы создают и ведут
мероприятия, студенты смотрят доску мероприятий, записываются и получают баллы за участие.

## Концепция
- **Студент** — профиль (имя, фамилия, курс, группа, баллы за участие, посещённые мероприятия,
  записи на будущие), просмотр доски мероприятий, запись/отмена записи.
- **Организатор** — профиль (имя, фамилия, подразделение), свои мероприятия
  (черновики, активные, завершённые), создание и ведение мероприятий.
- **Студент + организатор** — пользователь с обеими ролями сразу, доступно всё вышеперечисленное.
- **Администратор** — управление пользователями и ролями.

## Стек
- **Frontend:** React + Vite + React Router + TypeScript, архитектура FSD — `frontend`
- **Backend:** Node.js + Express + TypeScript — `backend`
- **БД:** PostgreSQL + TypeORM (модели в `backend/src/models`, миграции в `backend/src/migrations`)
- **Auth:** JWT (httpOnly cookie), пароли — bcrypt
- **Валидация:** zod (схемы в `backend/src/validators`)

## Структура
```
frontend/                   React + Vite + Feature-Sliced Design
  index.html, vite.config.ts
  src/
    main.tsx                точка входа
    app/                    App, router (routes, ProtectedRoute, RoleRoute), providers, styles
    pages/                  login, register, profile, events-board, event-details,
                            organizer-events, event-editor, admin-users
    widgets/                header, sidebar, profile-student, profile-organizer, events-board,
                            my-registrations, organizer-events-tabs, admin-users-table
    features/               auth-login, auth-register, auth-logout, event-create, event-edit,
                            event-publish, event-complete, event-register,
                            event-cancel-registration, event-mark-attendance
    entities/               user, event, registration, session
    shared/                 api (клиент), config, lib, ui
backend/                    Express, MVC
  src/
    app.ts, server.ts       приложение и запуск
    config/                 env, data-source.ts (TypeORM)
    models/                 User, StudentProfile, OrganizerProfile, Event, EventRegistration — «M»
    controllers/            auth, profile, events, registrations, admin — «C», только HTTP (req/res)
    services/               бизнес-логика и работа с БД
    routes/                 index.ts + auth, profile, events, registrations, admin
    middleware/             auth (JWT), roles, validate, error
    validators/             zod-схемы
    migrations/             миграции TypeORM
    utils/                  jwt, password
  «V» отсутствует: API отдаёт JSON
docs/                       architecture.md, api.md
```

### Правила FSD (frontend)
- Слои: `app → pages → widgets → features → entities → shared`; слой импортирует только нижележащие.
- Слайсы одного слоя не импортируют друг друга.
- Сегменты слайса: `ui/`, `model/`, `api/`; публичный API слайса — только через `index.ts`.
- Алиасы: `@/pages/*`, `@/widgets/*`, `@/features/*`, `@/entities/*`, `@/shared/*`.
- Роуты настраиваются в `src/app/router` (React Router); доступ по ролям — `ProtectedRoute` / `RoleRoute`.

## Роли
Роли хранятся массивом `User.roles`: `STUDENT`, `ORGANIZER`, `ADMIN` (можно сочетать).
- `STUDENT` — профиль студента (`StudentProfile`: курс, группа, баллы), запись на мероприятия
- `ORGANIZER` — профиль организатора (`OrganizerProfile`: подразделение), CRUD своих мероприятий
- `ADMIN` — управление пользователями и ролями

## Модель данных
- `User` (email, passwordHash, firstName, lastName, roles[], isBlocked)
- `StudentProfile` 1:1 User (course, group, points)
- `OrganizerProfile` 1:1 User (department)
- `Event` (title, description, location, startsAt, endsAt, points, capacity, status, organizer)
- `EventRegistration` User × Event, уникальная пара (status: REGISTERED | ATTENDED | CANCELED)

Посещённые мероприятия = регистрации со статусом ATTENDED; будущие записи = REGISTERED
на мероприятия с датой в будущем. Баллы студента начисляются, когда организатор отмечает
посещение (ATTENDED) — поле `Event.points` прибавляется к `StudentProfile.points`.

## Жизненный цикл мероприятия
`DRAFT → ACTIVE → COMPLETED` (DRAFT виден только организатору, ACTIVE — на доске, запись открыта)

## API (префикс `/api`)
- `POST /auth/register`, `POST /auth/login`, `POST /auth/logout`, `GET /auth/me`
- `GET /profile`, `PATCH /profile` — свой профиль (студент и/или организатор)
- `GET /events` (доска, только ACTIVE), `GET /events/:id`
- `GET /events/mine?status=` — ORGANIZER, свои мероприятия
- `POST /events`, `PATCH /events/:id`, `DELETE /events/:id` — ORGANIZER, только свои
- `POST /events/:id/publish`, `POST /events/:id/complete` — ORGANIZER
- `POST /events/:id/register`, `DELETE /events/:id/register` — STUDENT
- `GET /registrations/mine` — STUDENT, записи и посещённые
- `PATCH /events/:id/registrations/:userId` — ORGANIZER, отметка посещения
- `GET /admin/users`, `PATCH /admin/users/:id` (роли, блокировка) — ADMIN

## Соглашения
- Поток запроса: `routes` → `middleware` → `controller` → `service` → `model`; бизнес-логика только в service, контроллер лишь разбирает req/res.
- Проверка прав — middleware `roles`, не внутри контроллеров.
- Все входные данные валидируются zod до контроллера.
- Схема БД меняется только миграциями (`synchronize: false`).
- Секреты только в `.env`, образцы в `.env.example`.

## Статус
Каркас: зависимости установлены, модели TypeORM описаны, остальные файлы — заглушки.
Дальше: миграция → app.ts/server.ts → auth → профили → мероприятия → записи и баллы → админка.
