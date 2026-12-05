/* Bundled into Android APK only. Web builds keep Firebase signInWithPopup. */
import { GoogleSignIn } from '@capawesome/capacitor-google-sign-in';
let preparedId = '';
function webClientId() {
  let value = String(window.BANSURI_GOOGLE_WEB_CLIENT_ID || localStorage.getItem('bansuriAndroidGoogleClientId') || '').trim();
  if (!/^[0-9]+-[a-zA-Z0-9_-]+\\.apps\\.googleusercontent\\.com$/.test(value)) {
    value = String(window.prompt('One-time Android setup: paste the PUBLIC Google OAuth Web client ID for your Firebase project (ends in .apps.googleusercontent.com). This is not a client secret.', '') || '').trim();
    if (!/^[0-9]+-[a-zA-Z0-9_-]+\\.apps\\.googleusercontent\\.com$/.test(value)) throw new Error('A valid public OAuth Web client ID is needed. Find it in Firebase Authentication > Sign-in method > Google > Web SDK configuration.');
    localStorage.setItem('bansuriAndroidGoogleClientId', value);
  }
  return value;
}
window.bansuriNativeGoogleSignIn = async function() {
  const clientId = webClientId();
  try {
    if (preparedId !== clientId) { await GoogleSignIn.initialize({ clientId }); preparedId = clientId; }
    const account = await GoogleSignIn.signIn();
    if (!account?.idToken) throw new Error('Google did not return an ID token.');
    return account.idToken;
  } catch (err) {
    if (/UNREGISTERED_ON_API_CONSOLE|Account reauth failed|12500|10:|developer error/i.test(String(err?.message || err))) {
      throw new Error('Android Google Sign-In needs the app package and signing SHA-1 registered in Firebase/Google Cloud. See the Android setup instructions. Details: ' + (err?.message || err));
    }
    throw err;
  }
};
window.bansuriNativeGoogleSignOut = async () => GoogleSignIn.signOut();
