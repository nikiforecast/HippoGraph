# Fix: Cannot find native module 'ExpoWebBrowser'

After adding `expo-web-browser` and `expo-auth-session`, you need to rebuild the native app to include these native modules.

## Solution: Rebuild Native App

### For iOS:

1. **Install CocoaPods dependencies:**
   ```bash
   cd ios
   pod install
   cd ..
   ```

2. **Rebuild the iOS app:**
   ```bash
   npm run ios
   ```
   
   Or if you prefer to use Xcode:
   - Open `ios/Hippograph.xcworkspace` in Xcode
   - Select your device/simulator
   - Press Cmd+R to build and run

### For Android:

1. **Rebuild the Android app:**
   ```bash
   npm run android
   ```

### Alternative: Use Expo Prebuild (Recommended)

If the above doesn't work, regenerate native code:

```bash
npx expo prebuild --clean
```

Then rebuild:
- iOS: `npm run ios` or open in Xcode
- Android: `npm run android`

## Important Notes

⚠️ **You cannot use Expo Go** for this - you need a custom development client because `expo-web-browser` requires native code.

✅ **After rebuilding**, the native module error should be resolved and Strava authentication will work.

## Quick Test

After rebuilding, try connecting to Strava:
1. Open the app
2. Go to Settings → Strava Integration
3. Tap "Connect Strava"
4. The authentication flow should work without errors


