# Complete Fix: Native Module Still Not Found

If you've rebuilt multiple times and still see "Cannot find native module 'ExpoWebBrowser'", follow these steps **exactly**:

## The Problem

Even though the pods are installed, the native module isn't being found at runtime. This usually means:
1. The app is running an old build
2. The native module isn't being compiled into the app binary
3. You're accidentally using Expo Go instead of your development build

## Complete Fix Steps

### Option 1: Use the Clean Rebuild Script (Recommended)

```bash
cd /Users/nikiforecast/Documents/Hippograph/HippographExpo
./clean-rebuild-ios.sh
```

This script will:
- Stop all running processes
- Clean all build artifacts
- Reinstall pods
- Verify native modules are linked
- Build a fresh development build

### Option 2: Manual Clean Rebuild

If the script doesn't work, do this manually:

```bash
cd /Users/nikiforecast/Documents/Hippograph/HippographExpo

# 1. Stop everything
pkill -f "expo start" || true
pkill -f "Metro" || true

# 2. Clean iOS completely
rm -rf ios/build
rm -rf ios/Pods
rm -rf ios/Podfile.lock
rm -rf .expo
rm -rf node_modules/.cache

# 3. Reinstall pods
cd ios
export LANG=en_US.UTF-8
pod install
cd ..

# 4. Verify ExpoWebBrowser is linked
grep "ExpoWebBrowser" ios/Podfile.lock
# Should show: - ExpoWebBrowser (from `../node_modules/expo-web-browser/ios`)

# 5. Build with Expo (NOT Xcode directly)
npx expo run:ios
```

## Critical: Verify You're Using Development Build

After the build completes:

1. **Check the app icon** - It should say "Hippograph", NOT "Expo Go"
2. **Kill the app completely** if it was already running
3. **Launch the NEW build** from the simulator home screen
4. **Start Metro with dev client**: `npm start` (which now uses `--dev-client`)

## If You're Still Using Expo Go

**Expo Go will NEVER work** with native modules like `expo-web-browser`. You MUST use a development build.

To tell the difference:
- **Expo Go**: App icon says "Expo Go", you scan QR codes
- **Development Build**: App icon says "Hippograph", built with `npx expo run:ios`

## Verify the Build Includes Native Modules

After building, check the build log for:
- "Installing ExpoWebBrowser"
- "Linking ExpoWebBrowser"
- No errors about missing modules

## If Still Not Working

1. **Check Xcode build log** - Open `ios/Hippograph.xcworkspace` in Xcode and check for errors
2. **Verify the scheme** - Make sure you're building the "Hippograph" scheme, not Expo Go
3. **Check simulator** - Make sure you're using the same simulator that was built
4. **Try a different simulator** - Sometimes simulators get into a bad state

## Nuclear Option: Regenerate Native Code

If nothing else works:

```bash
cd /Users/nikiforecast/Documents/Hippograph/HippographExpo

# Backup your app.json first!
cp app.json app.json.backup

# Remove native folders
rm -rf ios
rm -rf android

# Regenerate
npx expo prebuild

# Rebuild
npx expo run:ios
```

## Summary

The key points:
1. ✅ Pods are installed (we verified this)
2. ❌ Native module isn't in the running app
3. 🔧 Solution: Complete clean rebuild + verify you're using development build, not Expo Go

Run `./clean-rebuild-ios.sh` and make absolutely sure you're using the "Hippograph" app, not Expo Go!


