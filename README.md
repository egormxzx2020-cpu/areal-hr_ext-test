# Areal HR — Система кадрового учета (`areal-hr_ext-test`)

Веб-приложение для специалистов кадровой службы: ведение многоуровневой структуры организаций, подразделений и должностей, учет персональных данных сотрудников со сканами паспортов, фиксация и валидация жизненного цикла кадровых приказов (прием, перевод, изменение оклада, увольнение), ролевая модель доступа (RBAC) и автоматический сквозной аудит всех изменений.

---

## 1. Стек технологий и инструментарий

* **Операционная система:** Windows 11 (WSL2 / Docker Desktop)
* **Среда разработки (IDE):** Visual Studio Code (расширения: GitLens, Draw.io Integration, Docker); для инспектирования БД — DBeaver Community
* **СУБД:** PostgreSQL 17 в изолированном Docker-контейнере (`areal_postgres`, порт `5432`, БД `areal_hr_db`)
* **Backend (`/api`):**
  * Node.js v22, NestJS 10 (сборка CommonJS)
  * Сырой драйвер `pg` (`pg.Pool` без ORM), миграции `node-pg-migrate`
  * Валидация входных данных и параметров: `joi` (`JoiValidationPipe`), `ParseUUIDPipe`
  * Загрузка и выдача сканов документов: `multer`, `StreamableFile`
  * Аутентификация и безопасность: `@nestjs/passport` (`passport-local`), сессии `express-session` с хранением в PostgreSQL (`connect-pg-simple`), HTTP-only cookie `areal_hr.sid` (`secure` в `production`, без JWT), хеширование паролей `argon2` (**Argon2id**), ограничение неудачных попыток входа (`LoginRateLimitGuard`)
* **Frontend (`/app`):** Vue.js 3.5, Quasar Framework v2, Vite, Axios (`withCredentials: true`)
* **Тестирование:** Jest (63 юнит-теста: сервисы отделов, должностей, сотрудников, файлов, кадровых приказов, аудита и фильтр ошибок СУБД)
* **Проектирование БД:** Draw.io (исходник: `docs/schema.drawio`, изображение: `docs/schema.png`)

---

## 2. Внешний вид интерфейса

<p align="center">
  <img src="docs/ui-preview1.png" alt="Реестр сотрудников и кадровые статусы" width="850" />
</p>

<p align="center">
  <img src="docs/ui-preview2.png" alt="Личное дело сотрудника и хронология приказов" width="850" />
</p>

<p align="center">
  <img src="docs/ui-preview3.png" alt="Журнал истории изменений и управление пользователями" width="850" />
</p>

---

## 3. Структура проекта

```plaintext
areal-hr_ext-test/
├── /api/                                    # Серверная часть (NestJS 10, CommonJS)
│   ├── /migrations/                         # Миграции PostgreSQL (node-pg-migrate)
│   │   ├── *_init_orgs_depts_positions.js
│   │   ├── *_add_indexes_and_constraints.js
│   │   ├── *_create_employees_and_files.js
│   │   ├── *_create_audit_logs_table.js
│   │   ├── *_create_personnel_actions_table.js
│   │   └── *_create_users_table.js
│   ├── /src/
│   │   ├── /audit/                          # Сквозной журнал истории изменений (audit_logs)
│   │   ├── /auth/                           # Сессионная аутентификация, RolesGuard, LoginRateLimitGuard
│   │   ├── /common/                         # PgExceptionFilter (23505 -> 409, 23503 -> 400) и JoiValidationPipe
│   │   ├── /database/                       # Глобальный пул pg.Pool и валидация .env через Joi
│   │   ├── /departments/                    # Дерево отделов (рекурсивный CTE-поиск циклов)
│   │   ├── /employees/                      # Сотрудники (транзакции, паспортные данные, срез приказов)
│   │   ├── /files/                          # Загрузка сканов Multer и фоновая очистка orphan-файлов
│   │   ├── /organizations/                  # Организации (Soft Delete, контроль связей)
│   │   ├── /personnel-actions/              # Кадровые приказы (блокировки FOR UPDATE, цепочка статусов)
│   │   ├── /positions/                      # Должности (уникальность, мягкое удаление)
│   │   ├── /users/                          # Управление пользователями (только для роли admin)
│   │   ├── app.module.ts
│   │   └── main.ts
│   ├── .env                                 # Локальные переменные окружения (исключен из Git)
│   ├── package.json
│   └── tsconfig.json
├── /app/                                    # Клиентская часть (Vue 3.5, Quasar v2, Vite)
│   ├── /src/
│   │   ├── /boot/
│   │   │   └── axios.js                     # HTTP-клиент (withCredentials: true, перехватчики 401/403)
│   │   ├── /components/                     # Модальные окна раздела сотрудников
│   │   │   ├── EmployeeFormDialog.vue       # Анкета сотрудника (15 полей) и загрузка сканов
│   │   │   ├── EmployeeDetailsDialog.vue    # Личное дело сотрудника и таймлайн приказов
│   │   │   └── PersonnelActionDialog.vue    # Оформление кадрового приказа
│   │   ├── /composables/
│   │   │   └── useAuth.js                   # Состояние текущей сессии и проверка прав доступа
│   │   ├── /layouts/
│   │   │   └── MainLayout.vue               # Шапка профиля, выход и навигация по разделам
│   │   ├── /pages/                          # Страницы разделов системы
│   │   │   ├── LoginPage.vue                # Страница входа в систему
│   │   │   ├── EmployeesPage.vue            # Реестр сотрудников и поиск
│   │   │   ├── OrganizationsPage.vue        # Справочник организаций
│   │   │   ├── DepartmentsPage.vue          # Справочник отделов
│   │   │   ├── PositionsPage.vue            # Справочник должностей
│   │   │   ├── HistoryPage.vue              # Журнал истории изменений (audit_logs)
│   │   │   ├── UsersPage.vue                # Управление пользователями (только admin)
│   │   │   └── ErrorNotFound.vue
│   │   ├── /router/
│   │   │   ├── index.js                     # Защита маршрутов по авторизации и ролям
│   │   │   └── routes.js                    # Маршруты разделов
│   │   └── /utils/
│   │       └── formatters.js                # Форматирование ФИО, дат, окладов и уведомлений
│   ├── .env
│   ├── package.json
│   └── quasar.config.js
├── /containers/              # Конфигурации контейнеризации
│   ├── /api/
│   │   └── Dockerfile        # Многоэтапная сборка NestJS + автонакат миграций
│   └── /app/
│       ├── Dockerfile        # Многоэтапная сборка Quasar SPA + Nginx
│       └── nginx.conf        # Раздача статики и обратный прокси /api/ -> api:3000
├── /docs/                                   # ER-диаграмма и скриншоты интерфейса
│   ├── schema.drawio
│   ├── schema.png
│   ├── ui-preview1.png
│   ├── ui-preview2.png
│   └── ui-preview3.png
├── .env.example                             # Шаблон переменных окружения
├── .gitignore
├── docker-compose.yml                       # Запуск PostgreSQL 17
├── start-dev.bat                            # Скрипт запуска API и UI в режиме разработки
└── README.md
```

---

## 4. Инструкция по запуску с нуля (Quick Start)

### Предварительные требования
* **Docker Desktop** (запущенный движок контейнеров)
* **Node.js** версии 22 LTS (или 20+)

### Шаг 1. Клонирование репозитория и настройка переменных окружения
```bash
git clone [https://github.com/egormxzx2020-cpu/areal-hr_ext-test.git](https://github.com/egormxzx2020-cpu/areal-hr_ext-test.git)
cd areal-hr_ext-test

# Копируем шаблон переменных окружения в корень и в папку бэкенда
cp .env.example .env
cp .env.example api/.env
```

Откройте `api/.env` (и при необходимости корневой `.env`) и убедитесь, что заданы ключевые переменные:
* `DATABASE_URL` — строка подключения к PostgreSQL (`postgres://postgres:postgres_password@localhost:5432/areal_hr_db`);
* `SESSION_SECRET` — секретный ключ для подписи сессионных cookie;
* `INITIAL_ADMIN_PASSWORD` — пароль первичного администратора (`admin`), который автоматически создается при первой миграции таблицы `users` (в `.env.example` по умолчанию задан `Admin123!`).

### Шаг 2. Запуск базы данных PostgreSQL 17 в Docker
```bash
docker compose up -d
```
База данных `areal_hr_db` поднимется в контейнере `areal_postgres` на порту `5432`. Проверить статус можно командой `docker ps`.

### Шаг 3. Установка зависимостей, накат миграций и запуск Backend (`/api`)
В первом окне терминала:
```bash
cd api
npm ci
npm run migrate up
npm run start:dev
```
Команда `npm run migrate up` создаст все таблицы, индексы и первичного администратора с логином `admin` и паролем из переменной `INITIAL_ADMIN_PASSWORD`. Сервер REST API будет доступен по адресу: `http://localhost:3000`.

### Шаг 4. Установка зависимостей и запуск Frontend (`/app`)
Во втором окне терминала:
```bash
cd app
npm ci
npm run dev
```
Клиентский интерфейс Quasar откроется по адресу: `http://localhost:9000`.
*(В Windows для одновременного запуска API и UI после установки зависимостей можно использовать корневой скрипт `start-dev.bat`)*.

### Шаг 5. Запуск юнит-тестов
```bash
cd api
npm run test
```
### Запуск в Docker Compose:

 Клонируйте репозиторий и создайте файл переменных окружения:
   ```bash
   git clone [https://github.com/egormxzx2020-cpu/areal-hr_ext-test.git](https://github.com/egormxzx2020-cpu/areal-hr_ext-test.git)
   cd areal-hr_ext-test
   cp .env.example .env

#Запустите все сервисы (postgres, api, app) одной командой:
docker compose up -d --build

При старте контейнера api автоматически применяются миграции базы данных и создаётся учётная запись первичного администратора (admin / пароль из INITIAL_ADMIN_PASSWORD, по умолчанию Admin123!).

## 5. Проектирование схемы базы данных

ER-диаграмма спроектирована в **Draw.io** (`docs/schema.drawio` и `docs/schema.png`) и включает 9 связанных таблиц:
* **`users`** — учетные записи пользователей системы (`admin`, `hr_manager`) с хешами паролей Argon2id и мягким удалением (`deleted_at`).
* **`organizations`**, **`departments`**, **`positions`** — организационная структура с иерархией отделов (`parent_id`), частичными уникальными индексами `WHERE deleted_at IS NULL` и запретом удаления родительских записей при наличии активных связей.
* **`employees`**, **`files`**, **`employee_passport_files`** — анкетные, паспортные и адресные данные сотрудников, метаданные загруженных сканов и связующая таблица со сложным первичным ключом `(employee_id, file_id)`.
* **`personnel_actions`** — журнал кадровых приказов (`hire`, `transfer_dept`, `change_salary`, `fire`) с проверкой последовательности событий и блокировками `FOR UPDATE`.
* **`audit_logs`** — сквозной журнал аудита с фиксацией автора (`user_id`), типа и идентификатора сущности, времени изменения и JSONB-дельты полей `{ old, new }`.
*(Дополнительно библиотека `connect-pg-simple` автоматически создает таблицу `session` для хранения серверных сессий в PostgreSQL).*

---

## 6. Проверка входа и ролевой модели (RBAC)

1. Откройте `http://localhost:9000` — неавторизованный пользователь автоматически перенаправляется на страницу входа `/#/login`.
2. Для первичного входа используйте:
   * **Логин:** `admin`
   * **Пароль:** значение переменной **`INITIAL_ADMIN_PASSWORD`** из вашего файла `api/.env` (по умолчанию в `.env.example` задано `Admin123!`).
3. **Проверка прав администратора (`admin`):**
   * В верхней панели навигации доступна вкладка **«Пользователи»** (`/#/users`).
   * Создайте тестового пользователя с ролью **«Менеджер по персоналу» (`hr_manager`)**.
   * Попытка удалить собственную учетную запись или снять права / удалить единственного администратора блокируется на уровне API (`400 Bad Request` / `409 Conflict`).
4. **Проверка прав менеджера по персоналу (`hr_manager`):**
   * Нажмите **«Выйти»** в правом верхнем углу и войдите под созданным `hr_manager`.
   * Вкладка «Пользователи» скрыта из навигации, а прямой переход на `/#/users` перенаправляет на главную страницу (запросы к `/users` отклоняются сервером со статусом `403 Forbidden`).
   * Все кадровые операции (создание/редактирование сотрудников, загрузка сканов, проведение приказов и работа со справочниками) доступны в полном объеме, а в разделе **«История изменений»** отображается автор каждого действия.

---

## 7. Руководство по работе с Git

### Основные консольные команды
* Проверка состояния рабочего каталога:
  ```bash
  git status
  ```
* Индексация измененных файлов:
  ```bash
  git add <путь_к_файлу>
  ```
* Создание небольшого логического коммита (Conventional Commits на русском языке):
  ```bash
  git commit -m "feat(app): вынес организации на отдельную страницу"
  git commit -m "fix(api): считаю в лимите только неудачные попытки входа"
  git commit -m "docs: обновил инструкцию запуска в readme"
  ```
* Отправка и получение изменений:
  ```bash
  git push origin main
  git pull origin main
  ```
* Просмотр истории коммитов:
  ```bash
  git log --oneline --graph -n 10
  ```

### Работа с Git в Visual Studio Code (GUI)
1. Откройте панель **Source Control** (`Ctrl + Shift + G`).
2. Нажмите **`+`** рядом с нужными файлами в разделе *Changes* для добавления в *Staged Changes*.
3. Введите краткое описание изменений в поле сообщения и нажмите **`Commit`** (`Ctrl + Enter`).
4. Нажмите **`Sync Changes`** в строке состояния для отправки коммитов на GitHub.