# Android-приложения KidsPlus (TWA)

Два варианта сборки упаковывают детское приложение и родительский кабинет как полноценные Android-приложения (**Trusted Web Activity**) — устанавливаются на любой Android 8+ без сброса телефона и без режима владельца устройства (Device Owner).

- `app.kidsplus.kid` — детское приложение (`KidsPlus — детям`). Не конфликтует с отдельным киоском (`app.kidsplus.kiosk`).
- `app.kidsplus.parent` — родительский кабинет (`KidsPlus — родителям`), с поддержкой делегирования Web Push уведомлений (`DelegationService` + `POST_NOTIFICATIONS`).

Оба варианта включают:

- адаптивные иконки (Android 8–16+, включая monochrome-слой для Material You);
- нативный splash-экран в цветах бренда;
- Digital Asset Links (`/.well-known/assetlinks.json` в `apps/kid/public` и `apps/parent/public`) для полноэкранного запуска без адресной строки браузера.

## Сборка (APK + AAB)

Нужны JDK 21, Android SDK 36 и параметры подписи `KIDSPLUS_*` в `%USERPROFILE%\.gradle\gradle.properties` (см. [документацию киоска](../../docs/kiosk.md#что-нужно-на-компьютере)).

### Быстрая сборка и проверка подписей (Windows PowerShell)

```powershell
powershell -ExecutionPolicy Bypass -File scripts\build-android-apps.ps1 -VersionCode 1 -VersionName 1.0.0
```

Скрипт соберёт:

- **APK** (прямая установка / RuStore): `apps/android/app/build/outputs/apk/{kid,parent}/release/`
- **AAB** (Google Play Console): `apps/android/app/build/outputs/bundle/{kid,parent}Release/`
  и автоматически проверит подпись обоих APK через `apksigner verify --print-certs`.

### Ручная сборка через Gradle

```powershell
apps\android\gradlew.bat -p apps\android :app:assembleKidRelease :app:assembleParentRelease :app:bundleKidRelease :app:bundleParentRelease -PkidsplusVersionCode=1 -PkidsplusVersionName=1.0.0
```

### Свои домены

По умолчанию используются продакшен-домены Railway. При переезде на собственный домен передайте параметры без правки кода:

```powershell
apps\android\gradlew.bat -p apps\android :app:assembleKidRelease :app:assembleParentRelease `
  -PkidsplusKidHost=kid.kidsplus.app `
  -PkidsplusParentHost=app.kidsplus.app
```

## Digital Asset Links и Google Play App Signing

Отпечаток SHA-256 локального релизного ключа уже прописан в:

- `apps/kid/public/.well-known/assetlinks.json`
- `apps/parent/public/.well-known/assetlinks.json`

После публикации в Google Play с включённым **Play App Signing** Google переподпишет релиз собственным ключом. Скопируйте его `SHA-256` из Play Console (**Настройка → Подпись приложений**) и добавьте вторым элементом в `sha256_cert_fingerprints` обоих файлов `assetlinks.json`, затем задеплойте веб-сервисы — после этого Chrome откроет приложение без адресной строки.
