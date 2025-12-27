# Fix CocoaPods Encoding Error

You're seeing a CocoaPods encoding error. Fix it with these steps:

## Quick Fix (Temporary - for this session)

Run this in your terminal before running pod install or expo run:ios:

```bash
export LANG=en_US.UTF-8
```

Then run:
```bash
cd /Users/nikiforecast/Documents/Hippograph/HippographExpo
npx expo run:ios
```

## Permanent Fix

Add this to your `~/.zshrc` file so it's set automatically:

```bash
echo 'export LANG=en_US.UTF-8' >> ~/.zshrc
source ~/.zshrc
```

Then run:
```bash
cd /Users/nikiforecast/Documents/Hippograph/HippographExpo
npx expo run:ios
```

## Complete Steps After Fixing Encoding

1. **Set encoding:**
   ```bash
   export LANG=en_US.UTF-8
   ```

2. **Navigate to project:**
   ```bash
   cd /Users/nikiforecast/Documents/Hippograph/HippographExpo
   ```

3. **Rebuild with Expo:**
   ```bash
   npx expo run:ios
   ```

This will:
- Install CocoaPods dependencies (including expo-web-browser)
- Build the native app with all modules
- Launch the app on your simulator

The build will take a few minutes. Once it completes, the native module error should be resolved!


