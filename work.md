Вы работаете над проектом `planet-prototype` — 3D-игрой на React + Three.js (через `@react-three/fiber` и `@react-three/drei`), с использованием модульной архитектуры. В проекте уже реализовано:

- **Ядро (не изменять!)**:
  - `src/core/ModuleRegistry.ts` — регистрация модулей по слотам.
  - `src/core/SlotRenderer.tsx` — рендерит все модули для указанного слота.
  - `src/core/eventBus/EventBus.ts` — глобальная шина событий `globalBus`.
  - `src/core/types.ts` — общие типы: `SlotName`, `EventMap`, `GameStore`, `SlotPropsMap`.
  - `src/store/gameStore.ts` — Zustand-стор с состоянием игрока, ресурсов, построек, текущего вида (`currentView`), выбранной планеты и методами (`setPlayer`, `setView`, `selectPlanet`, `collectResource` и др.).
  - `src/App.jsx` — корневой компонент, внутри Canvas уже размещены слоты: `<SlotRenderer slot="background" />`, `<SlotRenderer slot="galaxy" />`, `<SlotRenderer slot="planetSurface" />`, `<SlotRenderer slot="ui" />`.
  - Прочие файлы: `main.jsx`, `index.html`, `vite.config.js`, `tsconfig.json` — настраивать не нужно.

- **Уже существующие модули** (их можно использовать как примеры, но не обязательно):
  - `src/modules/sandPlanet/` — пример планеты.
  - `src/modules/starSkybox/` — фон.
  - `src/modules/uiDebug/` — отладочная панель.

**Важное ограничение: НИ В КОЕМ СЛУЧАЕ НЕ ИЗМЕНЯТЬ ФАЙЛЫ ЯДРА!**  
То есть нельзя трогать:
- `src/core/*`
- `src/store/*`
- `src/App.jsx`
- `src/main.jsx`
- `vite.config.js`
- `index.html`
- `tsconfig.json`
- любые другие файлы вне `src/modules/`.

Все новые модули должны быть созданы строго внутри `src/modules/` и зарегистрированы через `registerModule` в своих `index.ts`.

### Цель

Разработать набор модулей, которые реализуют:
1. **Авторизацию через Telegram** — получение данных пользователя, сохранение в store, создание начальной планеты для нового игрока.
2. **Галактику с планетами** — управление списком планет (их генерация, отображение в 3D).
3. **UI-панель при клике на планету** — появляется внизу экрана, показывает ID игрока и кнопку «Приземлиться».
4. **Поверхность планеты** — простая 3D-сцена (земля, несколько зданий-заглушек) при переходе на планету.

Все модули должны использовать существующие инструменты: `globalBus`, `useGameStore`, `SlotRenderer`, и регистрироваться в соответствующих слотах.

### Общие требования к модулям

- Каждый модуль должен иметь собственную папку внутри `src/modules/` с именем, отражающим его функцию (например, `telegramAuth`, `galaxyManager`, `planetPanel`, `basicTerrain`).
- В каждой папке должны быть файлы:
  - `index.ts` — регистрация модуля через `registerModule`.
  - `ИмяМодуля.lazy.ts` — реэкспорт компонента (для ленивой загрузки).
  - `ИмяМодуля.tsx` — основной компонент модуля.
- Используйте TypeScript, типы берите из `src/core/types.ts` или объявляйте локально при необходимости.
- Для работы с событиями используйте `globalBus` (импорт из `../../core/eventBus/EventBus`).
- Для доступа к стору используйте `useGameStore` (импорт из `../../store/gameStore`).
- Для 3D-компонентов используйте `@react-three/fiber` и `@react-three/drei`.
- Логика должна быть написана так, чтобы модули не зависели друг от друга напрямую (слабая связность) — только через события и стор.
- При сохранении данных между сессиями можно использовать `localStorage` внутри модуля (например, для списка планет).

Теперь подробно опишу каждый модуль.

---

## Модуль 1: Telegram Auth (`src/modules/auth/telegramAuth/`)

**Слот:** `initializer` (рендерится в начале, не показывается на экране).

**Задачи:**
- Получить данные пользователя из Telegram WebApp (`window.Telegram.WebApp`).
- Обновить стор через `setPlayer`.
- Сгенерировать событие `playerAuthenticated` с данными игрока.
- Если игрок заходит впервые (проверить по `localStorage`), сгенерировать событие `firstTimePlayer` с его ID.

**Детали реализации:**

- В компоненте `TelegramAuth` используйте `useEffect` с пустым массивом зависимостей.
- Проверьте наличие `window.Telegram?.WebApp`. Если нет — можно ничего не делать (для локальной разработки заглушка не нужна, автор будет тестировать в Telegram).
- Из `tg.initDataUnsafe.user` получите `id`, `first_name`, `last_name`.
- Вызовите `useGameStore.getState().setPlayer({ id: String(user.id), name: ... , level: 1, experience: 0 })`.
- Для проверки новизны используйте ключ `player_${user.id}_visited` в `localStorage`. Если его нет — установите и эмитните `firstTimePlayer` с `{ userId: String(user.id) }`.
- Эмитните `playerAuthenticated` с полным объектом игрока.
- Компонент должен возвращать `null` (ничего не рендерит).

**Файлы:**

- `index.ts` — регистрация модуля с приоритетом 1000.
- `TelegramAuth.lazy.ts` — реэкспорт.
- `TelegramAuth.tsx` — реализация.

---

## Модуль 2: Galaxy Manager (`src/modules/galaxy/manager/`)

**Слот:** `galaxy` (рендерится в 3D-сцене, когда `currentView === 'galaxy'`).

**Задачи:**
- Управлять списком планет игрока (тип `PlanetData[]`).
- При событии `firstTimePlayer` создать начальную планету и добавить её в список.
- Рендерить все планеты, используя готовый компонент `SandPlanet` (можно импортировать из `../../sandPlanet/SandPlanet` или сделать универсальный компонент позже).
- Синхронизировать список с `localStorage` для сохранения между сессиями.

**Детали реализации:**

- Определите тип планеты внутри модуля:
  ```ts
  interface PlanetData {
    id: string;
    type: 'sand' | 'forest' | 'rock'; // для начала достаточно 'sand'
    position: [number, number, number];
    resources: Record<string, number>; // например { oil: 100 }
  }
  ```
- В компоненте используйте `useState` для хранения массива планет, инициализируя из `localStorage` (если есть).
- Подпишитесь на событие `firstTimePlayer` через `globalBus.on`. При его срабатывании создайте новую планету с уникальным `id` (например, `'planet_' + Date.now()`), позицией `[0, 0, 0]`, типом `'sand'` и ресурсами `{ oil: 100 }`. Добавьте её в состояние и обновите `localStorage`.
- Используйте `useGameStore(s => s.currentView)` для проверки видимости: если `currentView !== 'galaxy'`, компонент возвращает `null`.
- Для рендера планет верните `<group>` с перебором `planets.map(planet => <SandPlanet key={planet.id} instanceId={planet.id} position={planet.position} size={2.5} />)`.
- Не забудьте импортировать `SandPlanet` (путь: `../../../modules/sandPlanet/SandPlanet`). Убедитесь, что компонент `SandPlanet` принимает пропс `position` (если нет — его можно добавить локально в самом модуле, обернув `SandPlanet` в группу с позицией). Но лучше, если `SandPlanet` уже поддерживает `position`. Если нет — создайте обёртку.

**Файлы:**

- `index.ts` — регистрация с приоритетом 10.
- `GalaxyManager.lazy.ts` — реэкспорт.
- `GalaxyManager.tsx` — реализация.

---

## Модуль 3: Planet Panel UI (`src/modules/ui/planetPanel/`)

**Слот:** `ui` (рендерится поверх всего).

**Задачи:**
- Отображать панель с информацией о выбранной планете и ID игрока, когда игрок кликнул на планету.
- Предоставлять кнопку «Приземлиться», которая переключает вид на планету.

**Детали реализации:**

- Подпишитесь на событие `planetClicked` (оно уже генерируется в `SandPlanet` при клике). В обработчике сохраните `planetId` в состояние компонента (`selectedPlanet`).
- Используйте `useGameStore` для получения данных игрока (`player.id`).
- Если `selectedPlanet === null`, панель не показывается.
- Панель должна быть позиционирована по центру внизу экрана (абсолютное позиционирование, цвет фона тёмный, padding, border-radius, zIndex высокий).
- В панели выведите текст: `ID игрока: {player.id}` и `Планета: {selectedPlanet}` (или более дружелюбное название).
- Кнопка «Приземлиться» должна:
  - Вызвать `selectPlanet(selectedPlanet)` из стора.
  - Вызвать `setView('planet')`.
  - Скрыть панель (`setSelectedPlanet(null)`).
- Добавьте кнопку «Отмена» или возможность закрыть панель (опционально).

**Файлы:**

- `index.ts` — регистрация с приоритетом 500.
- `PlanetPanel.lazy.ts` — реэкспорт.
- `PlanetPanel.tsx` — реализация.

---

## Модуль 4: Basic Terrain (`src/modules/planetSurface/basicTerrain/`)

**Слот:** `planetSurface` (рендерится в 3D-сцене, когда `currentView === 'planet'`). В этот слот автоматически передаётся пропс `planetId` из `SlotRenderer`.

**Задачи:**
- Отобразить простую 3D-поверхность планеты (зелёная плоскость с несколькими кубиками-заглушками зданий).
- Поверхность должна появляться только при `currentView === 'planet'`.

**Детали реализации:**

- Компонент принимает пропсы `planetId` (тип `string`).
- Используйте `useGameStore(s => s.currentView)` для проверки видимости. Если `currentView !== 'planet'`, вернуть `null`.
- Для создания плоскости используйте `<mesh rotation={[-Math.PI/2, 0, 0]} position={[0, -0.5, 0]}>` с `planeGeometry` и зелёным материалом.
- Добавьте несколько кубиков (`boxGeometry`) на разных позициях, разного цвета, чтобы имитировать здания.
- Можете добавить простое освещение (но оно уже есть в App.jsx).
- Никакой сложной логики не требуется, только заглушка для демонстрации перехода.

**Файлы:**

- `index.ts` — регистрация с приоритетом 10.
- `BasicTerrain.lazy.ts` — реэкспорт.
- `BasicTerrain.tsx` — реализация.

---

## Дополнительные указания

- Все импорты должны использовать относительные пути с правильным количеством `../` для выхода из папки модуля к корню `src`.
- Не забывайте обрабатывать отписки от событий в `useEffect` (возвращать функцию `off`).
- Для генерации уникальных ID планеты можно использовать `Date.now()` или библиотеку `uuid` (но для простоты — `Date.now()`).
- При сохранении в `localStorage` используйте `JSON.stringify` и `JSON.parse`.
- Не добавляйте лишних зависимостей, используйте только те, что уже есть в `package.json`.
- Весь код должен быть написан на React с TypeScript, без ошибок типизации.
- Не нужно создавать тестовые страницы или моки — автор будет тестировать в реальном Telegram Mini App.

## Последовательность действий для AI (что нужно сгенерировать)

1. Создать папку `src/modules/auth/telegramAuth/` с тремя файлами (index.ts, TelegramAuth.lazy.ts, TelegramAuth.tsx) по описанию.
2. Создать папку `src/modules/galaxy/manager/` с тремя файлами (index.ts, GalaxyManager.lazy.ts, GalaxyManager.tsx) по описанию.
3. Создать папку `src/modules/ui/planetPanel/` с тремя файлами (index.ts, PlanetPanel.lazy.ts, PlanetPanel.tsx) по описанию.
4. Создать папку `src/modules/planetSurface/basicTerrain/` с тремя файлами (index.ts, BasicTerrain.lazy.ts, BasicTerrain.tsx) по описанию.

Убедитесь, что все модули зарегистрированы правильно и не нарушают структуру проекта.