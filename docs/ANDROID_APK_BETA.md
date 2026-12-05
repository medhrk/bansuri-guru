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


## Android Google login — one-time setup (required)

The APK does **not** use Firebase browser redirect/popup login. It uses the native
Google account picker, passes the Google ID token to Firebase
`signInWithCredential(GoogleAuthProvider.credential(token))`, and continues using
the same Firebase Auth user for Firestore rules and backups. The normal website
continues to use `signInWithPopup`.

To authorize the installed APK:

1. Open the current successful Android APK GitHub Actions run. Under **Show APK signing certificate SHA-1 for Firebase registration**, copy its SHA1 fingerprint. It applies only to the APK from that exact build because GitHub currently creates an ephemeral debug signing certificate.
2. In Firebase Console > Project settings > Your apps, register an **Android** app with package `in.bansuriguru.app` if one has not been registered already. Add the copied SHA-1 fingerprint. Confirm Google authentication is enabled. If necessary, also confirm that Google Cloud Console Credentials has an **Android OAuth 2.0 client** for this exact package and SHA-1.
3. In Firebase Console > Authentication > Sign-in method > Google, copy the **Web SDK configuration Web client ID** (public, ends with `.apps.googleusercontent.com`). Set it as the GitHub repository **Actions variable** `BANSURI_GOOGLE_WEB_CLIENT_ID` before creating the APK; or enter the same ID in the one-time Android app prompt upon tapping Google Sign-In.
4. Re-open the application and use Google & Backup > Sign in with Google. Android should open its native Google account picker. Check the account name and verify cloud data in that same account.

**Debug signing warning:** Each GitHub-hosted runner may use a different ephemeral
debug key. Register the SHA-1 **for the exact APK you installed**. For a stable
beta and release distribution, configure a secure, persistent signing keystore via
GitHub Actions secrets (never commit keys or passwords). Google Play requires
the SHA-1 from **Play App Signing** for APK/AAB versions distributed through Play.

## Compact native layout

Android builds add the `android-ui.js` and `android-ui.css` files to the
packaged WebView only. Practice and Sur Quest have quick tabs at the top,
a collapsed flute setup control, and controls for Start/Pause, microphone,
current note, detected pitch, tuning meter and exercise navigation.
The active session wake-lock is released upon pause, navigation, completion
or app backgrounding. Verify actual layout/behavior on a phone before release.
