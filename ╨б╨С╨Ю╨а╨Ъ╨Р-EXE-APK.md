# Один exe-файл (самый короткий путь)

1. Создайте на github.com бесплатный репозиторий и загрузите в него содержимое этой папки (без node_modules).
2. Вкладка **Actions → Build apps → Run workflow**.
3. Через 5–10 минут внизу страницы запуска, в **Artifacts → arena-windows-exe**, лежат два файла:
   - `MLBBCounter-Portable.exe` — один файл, ставить не нужно, запускается двойным щелчком;
   - `MLBBCounter-Setup.exe` — обычный установщик.
   Если нужен только один файл — берите Portable.

Либо на Windows с Node 22: `npm ci` → `npm run desktop:dist` → файл появится в `dist-desktop/`.
Windows может показать предупреждение «Неизвестный издатель» — это нормально для программ без платной подписи: «Подробнее → Выполнить в любом случае».

---

# МЛББ Counter — программа для Windows (.exe) и приложение для Android (.apk)

Обе версии собираются из одной «локальной» сборки сайта (`npm run build:local`).
Сервера нет: аккаунты, мейны и сборки лежат во встроенной базе PGlite на самом устройстве
(Windows — в профиле программы, Android — в хранилище приложения). Между компьютером и телефоном
данные не синхронизируются; перенос — кнопки «Скачать копию» и «Загрузить копию» на странице «Вход».

## Самый простой путь: облако GitHub (ничего ставить не надо)
1. Создай репозиторий на github.com и загрузи в него эту папку (без node_modules).
2. Открой вкладку **Actions → Build apps → Run workflow**.
3. Через 5–10 минут внизу страницы запуска, в **Artifacts**, появятся:
   - `arena-windows-exe`: `MLBBCounter-Setup.exe` (установщик) и `MLBBCounter-Portable.exe` (без установки);
   - `arena-android-apk`: `app-debug.apk`.

## Windows у себя
Нужен Node.js 22. В папке проекта:
```
npm install
npm run desktop:dev      # просто открыть окно программы
npm run desktop:dist     # собрать exe → папка dist-desktop
```

## Android у себя
Нужны Node.js 22, JDK 21 и Android Studio (или хотя бы Android SDK).
```
npm install
npm run android:init     # один раз: создаёт папку android и подтягивает сайт
npm run android:open     # откроется Android Studio → Build → Build APK(s)
```
После правок сайта: `npm run android:sync`.
Файл `app-debug.apk` ставится на телефон вручную: в настройках разреши установку из неизвестных
источников для приложения, через которое открываешь apk. Это подписанная отладочной подписью
сборка для личного пользования; для Google Play нужна отдельная подписанная release-сборка.

## Что где
- `local/index.html`, `src/local/*`, `vite.local.config.ts` — вход и настройки локальной сборки (адреса вида `#/heroes`).
- `desktop/main.cjs`, `desktop/icon.png`, блок `build` в package.json — Windows-обёртка.
- `capacitor.config.json` — Android-обёртка.
- `.github/workflows/build-apps.yml` — облачная сборка обоих файлов.
