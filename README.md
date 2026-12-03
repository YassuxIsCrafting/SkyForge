"# SkyForge" 

## Applis Android (APK) et Windows (.exe)

Le jeu web (`index.html`) reste la source unique. `npm run build:app` en fait une copie hors ligne
dans `app-dist/` (three.js, Rapier et polices en local), que les deux applis embarquent.

Une seule fois : `npm install`.

| Commande | Résultat |
|---|---|
| `npm run desktop` | lance la version Windows sans la packager |
| `npm run desktop:exe` | `release/SkyForge-Setup-1.0.0.exe` (installeur) et `release/SkyForge-1.0.0-portable.exe` |
| `npm run android:apk` | `android/app/build/outputs/apk/debug/app-debug.apk` |
| `npm run android:open` | ouvre le projet dans Android Studio |
| `npm run icons` | régénère les icônes à partir de `icon.svg` |

Pour l'APK : Android Studio installé, `JAVA_HOME` pointant vers son JDK
(`C:\Program Files\Android\Android Studio\jbr`), et `android/local.properties` contenant
`sdk.dir=C:/Users/<vous>/AppData/Local/Android/Sdk` (barres obliques). Gradle télécharge
lui-même le JDK 21 demandé par Capacitor.
