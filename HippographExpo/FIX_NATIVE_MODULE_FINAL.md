# Final Fix: Native Module Not Found After Rebuild

If you've rebuilt and still see "Cannot find native module 'ExpoWebBrowser'", the issue is that the native module isn't being compiled into your app binary.

## Critical: Use `npx expo run:ios` Instead of Xcode Build

The key issue is that building directly in Xcode might not properly link Expo modules. You MUST use Expo's build command:

### Step 1: Stop Everything
```bash
# Stop Expo server (Ctrl+C)
# Close Xcode
```

### Step 2: Clean Everything
```bash
cd /Users/nikiforecast/Documents/Hippograph/HippographExpo

# Clean iOS
rm -rf ios/build
rm -rf ios/Pods
rm -rf ios/Podfile.lock

# Clean Metro cache
rm -rf .expo
rm -rf node_modules/.cache
```

### Step 3: Reinstall Pods
```bash
cd ios
pod install
cd ..
```

### Step 4: Use Expo's Build Command (CRITICAL)
```bash
# This ensures Expo modules are properly linked
npx expo run:ios
```

**DO NOT** build directly in Xcode. Use `npx expo run:ios` which:
- Ensures all Expo modules are properly autolinked
- Regenerates native code if needed
- Builds with the correct configuration

### Step 5: Verify the Build

After `npx expo run:ios` completes:
1. The app should launch automatically
2. Check the terminal output - it should show "Building native app"
3. The native module error should be gone

## Why This Happens

When you build directly in Xcode:
- Expo's autolinking might not run
- Native modules might not be properly included
- The build might use cached native code

When you use `npx expo run:ios`:
- Expo ensures all modules are linked
- Native code is regenerated if needed
- The build includes all Expo modules

## Alternative: Verify Autolinking

Check if expo-web-browser is being autolinked:

```bash
cd ios
npx expo-modules-autolinking resolve --platform ios
```

You should see `expo-web-browser` in the output. If not, there's an autolinking issue.

## If Still Not Working

Try regenerating native code completely:

```bash
# Remove native folders
rm -rf ios
rm -rf android

# Regenerate
npx expo prebuild

# Rebuild
npx expo run:ios
```

This will regenerate all native code from scratch.


