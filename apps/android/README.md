# Android-приложения KidsPlus

Два варианта сборки упаковывают детское приложение и родительский кабинет. Android запускает рабочий сайт в браузере, который поддерживает Custom Tabs. После подтверждения Digital Asset Links браузер поддерживает полноэкранный запуск через Trusted Web Activity. Обычная детская сборка устанавливается как `app.kidsplus.kid`, отдельный киоск использует `app.kidsplus.kiosk`.

## Сборка

Нужны JDK 21, Android SDK 36 и параметры подписи `KIDSPLUS_*` в локальном `gradle.properties` (см. [документацию проекта](../../docs/kiosk.md#что-нужно-на-компьютере)). Из корня репозитория запустите в PowerShell

```powershell
apps\kiosk\android\gradlew.bat -p apps/android :app:assembleKidRelease :app:assembleParentRelease
```

Подписанные APK появляются в `apps/android/app/build/outputs/apk/`. Перед выпуском проверьте подписи через `apksigner verify`. Для следующих выпусков используйте тот же ключ подписи и увеличивайте `-PkidsplusVersionCode`.
