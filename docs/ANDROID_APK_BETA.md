# Bansuri Guru Android APK (experimental)

This Android project is built with Capacitor 8 and the existing static Bansuri Guru web assets. It does not replace or change the Cloudflare-deployed website. Branch: `feature/android-capacitor-apk`.

## Build and install

- Open GitHub Actions > **Android APK (experimental)** > **Run workflow**, select the feature branch.
- After a green run, open the run's **Artifacts**, download `bansuri-guru-debug-apk` and extract `app-debug.apk`.
- Transfer it to your Android phone and install it for personal testing. Android may ask permission to install an app from the file manager. Only use artifacts from your own repository.
- Alternatively, on a development machine with Java 21, Android Studio and Android SDK: run `npm install`, `npm run android:init`, and `cd android && ./gradlew assembleDebug`.

## Release blockers, do not publish to Google Play yet

1. Google OAuth popup/login must be adapted and verified in an Android WebView. Firebase Web `signInWithPopup` may fail in embedded browsers. Prefer a supported native Google sign-in implementation with Firebase credentials, not an insecure WebView bypass.
2. Test microphone permission, frequency detection, recording, stopping on background/navigation, and audio output inside the APK; Android Chrome success does not prove native WebView success.
3. Check app-local storage migration: website localStorage is not automatically copied into the APK. Existing data should be restored from an authenticated cloud backup only after safely confirming content.
4. Produce a signed **Android App Bundle (.aab)**, maintain a secure upload key, configure Play App Signing, package ID, versionCode/versionName, privacy policy and Data safety disclosures.
5. Google Play new applications must target Android API level 36 or higher as of late 2026; verify generated project's target SDK before uploading.
6. Review icons, splash screen, small-screen layouts, offline behavior, permissions and Google Play testing requirements.

Do not commit signing keys, passwords, service account credentials, or private Firebase credentials to GitHub.
