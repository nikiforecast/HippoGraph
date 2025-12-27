# Fix: "Cannot find native module 'ExpoWebBrowser'"

## The Problem

This error occurs because `expo-web-browser` and `expo-auth-session` require native code that must be compiled into your app. If you haven't rebuilt the native app after installing these packages, the native modules won't be available.

## The Solution: Rebuild Your Native App

You **must rebuild** your native app (iOS/Android) to include the native modules. This cannot be done with Expo Go - you need a development build.

### Quick Fix Steps:

1. **Stop your current Expo server** (Ctrl+C)

2. **Rebuild for iOS:**
   ```bash
   cd ios
   pod install
   cd ..
   npm run ios
   ```

3. **OR rebuild for Android:**
   ```bash
   npm run android
   ```

### Alternative: Use Expo Prebuild

If the above doesn't work, regenerate native code:

```bash
npx expo prebuild --clean
```

Then rebuild:
- iOS: `npm run ios`
- Android: `npm run android`

## Why This Happens

- `expo-web-browser` requires native iOS/Android code
- When you install it with `npm install`, only the JavaScript package is added
- The native code must be compiled into your app binary
- This requires rebuilding the native app

## Important Notes

⚠️ **You cannot use Expo Go** for this feature - you need a custom development client because `expo-web-browser` requires native code.

✅ **After rebuilding**, the error will be resolved and Strava authentication will work.

## If You Don't Want to Rebuild Right Now

The app has been updated to handle this gracefully:
- The app will still load (won't crash)
- Strava features will show an error message instead of crashing
- You can use all other app features normally
- When you're ready, rebuild to enable Strava

## Testing After Rebuild

1. Rebuild the app (see steps above)
2. Open the app
3. Go to Settings → Strava Integration
4. Tap "Connect Strava"
5. The authentication flow should work without errors


