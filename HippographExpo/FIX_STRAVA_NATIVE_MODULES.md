# Fix: Strava Integration Requires Native Modules

## The Problem

You're seeing "Strava integration requires native modules" because `expo-web-browser` and `expo-auth-session` require native code that **Expo Go doesn't include**.

## The Solution: Use a Development Build

Since you have `expo-dev-client` installed, you MUST use a development build, not Expo Go.

### Step 1: Verify You're NOT Using Expo Go

**If you're currently running the app in Expo Go, that's the problem!**

Expo Go only includes a limited set of native modules. `expo-web-browser` is NOT included in Expo Go.

### Step 2: Build a Development Build

You need to create a development build that includes your native modules:

```bash
cd /Users/nikiforecast/Documents/Hippograph/HippographExpo

# Clean everything first
rm -rf ios/build
rm -rf ios/Pods
rm -rf ios/Podfile.lock
rm -rf .expo
rm -rf node_modules/.cache

# Reinstall pods
cd ios
pod install
cd ..

# Build the development build
npx expo run:ios
```

This will:
1. Install all CocoaPods dependencies (including expo-web-browser)
2. Build a development build with native modules included
3. Launch the app in the iOS simulator

### Step 3: Use the Development Build, Not Expo Go

After `npx expo run:ios` completes:
- The app will launch automatically in the simulator
- This is a **development build**, not Expo Go
- It includes all your native modules

### Step 4: Start the Metro Bundler

In a separate terminal, start the Metro bundler:

```bash
cd /Users/nikiforecast/Documents/Hippograph/HippographExpo
npx expo start --dev-client
```

The `--dev-client` flag tells Expo to connect to your development build, not Expo Go.

## How to Tell if You're Using Expo Go vs Development Build

**Expo Go:**
- App icon says "Expo Go"
- You scan a QR code to load your app
- Native modules like `expo-web-browser` won't work

**Development Build:**
- App icon says "Hippograph" (your app name)
- Built with `npx expo run:ios`
- Includes all native modules you've installed

## If You Still See the Error

1. **Make sure you're using the development build**, not Expo Go
2. **Verify the build completed successfully** - check terminal for errors
3. **Check that pods installed correctly**:
   ```bash
   cd ios
   pod install
   cd ..
   ```
4. **Try a clean rebuild**:
   ```bash
   rm -rf ios/build
   npx expo run:ios
   ```

## Quick Test

After building, try connecting to Strava. If you still see the error, check:
- Are you running the development build (Hippograph app) or Expo Go?
- Did the build complete without errors?
- Are you using `npx expo start --dev-client` to start Metro?

## Summary

**The fix:** Build and use a development build with `npx expo run:ios`, not Expo Go. Native modules require native code that only exists in development builds.


