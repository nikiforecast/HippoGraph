# Clean Rebuild Instructions - Fix Native Module Errors

If you're still seeing "Cannot find native module 'ExpoWebBrowser'" after rebuilding, follow these steps for a complete clean rebuild:

## Step 1: Clean Everything

### In Terminal:
```bash
cd /Users/nikiforecast/Documents/Hippograph/HippographExpo

# Stop any running Expo/Metro servers (Ctrl+C)

# Clear Metro bundler cache
rm -rf .expo
rm -rf node_modules/.cache

# Clear iOS build artifacts
rm -rf ios/build
rm -rf ios/Pods
rm -rf ios/Podfile.lock
```

## Step 2: Reinstall Dependencies

```bash
# Reinstall npm packages
npm install

# Reinstall iOS pods
cd ios
pod deintegrate  # Remove all CocoaPods integration
pod install      # Reinstall pods
cd ..
```

## Step 3: Clean Xcode Build

1. **Open Xcode:**
   ```bash
   open ios/Hippograph.xcworkspace
   ```

2. **In Xcode:**
   - Product → Clean Build Folder (Shift+Cmd+K)
   - Close Xcode

## Step 4: Rebuild the App

### Option A: Using Xcode (Recommended)
```bash
# Open Xcode
open ios/Hippograph.xcworkspace
```

Then in Xcode:
1. Select your simulator/device
2. Product → Build (Cmd+B) - wait for it to complete
3. Product → Run (Cmd+R)

### Option B: Using Command Line
```bash
npm run ios
```

## Step 5: Clear Metro Cache and Restart

After the build completes:
```bash
# Start Expo with cleared cache
npm start -- --clear
```

## Step 6: Verify the Build

1. The app should launch without the native module error
2. Try connecting to Strava - it should work now

## If It Still Doesn't Work

### Check Pod Installation:
```bash
cd ios
pod install --repo-update
cd ..
```

### Check if ExpoWebBrowser is Linked:
```bash
cd ios
grep -r "ExpoWebBrowser" Pods/
cd ..
```

You should see ExpoWebBrowser listed. If not, the pod didn't install correctly.

### Nuclear Option - Complete Reset:
```bash
# Remove everything
rm -rf node_modules
rm -rf ios/Pods
rm -rf ios/build
rm -rf .expo

# Reinstall
npm install
cd ios && pod install && cd ..

# Rebuild
npm run ios
```

## Common Issues

**Issue:** "Pod install fails"
- Solution: Make sure you're in the `ios` directory when running `pod install`
- Check: `pod --version` (should be 1.16+)

**Issue:** "Build succeeds but module still not found"
- Solution: Make sure you're running the NEW build, not an old one
- Uninstall the app from simulator/device completely
- Rebuild and reinstall

**Issue:** "Metro bundler errors"
- Solution: Clear all caches and restart: `npm start -- --clear`


