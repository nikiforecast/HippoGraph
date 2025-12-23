# Fix: Xcode "Autocreate Schemes" Dialog Looping

If Xcode keeps showing the "Autocreate Schemes" dialog in a loop, here's how to fix it:

## Solution: Close Xcode and Use Expo CLI

**You don't need Xcode open** when using `npx expo run:ios`. Expo will handle everything.

### Step 1: Close Xcode Completely
- Quit Xcode (Cmd+Q)
- Make sure it's fully closed

### Step 2: Build from Terminal Only
```bash
# Set encoding (if you haven't already)
export LANG=en_US.UTF-8

# Navigate to project
cd /Users/nikiforecast/Documents/Hippograph/HippographExpo

# Build with Expo (this will open Xcode automatically if needed)
npx expo run:ios
```

Expo will:
- Install pods automatically
- Open Xcode in the background if needed
- Build the app
- Launch on simulator

## Alternative: If You Must Use Xcode

If you need to use Xcode directly:

1. **Click "Automatically Create Schemes"** (the blue button)
2. Wait for schemes to be created
3. If it loops, try:
   - Close Xcode completely
   - Delete derived data:
     ```bash
     rm -rf ~/Library/Developer/Xcode/DerivedData
     ```
   - Reopen Xcode: `open ios/Hippograph.xcworkspace`
   - Click "Automatically Create Schemes" again

## Recommended Approach

**Just use `npx expo run:ios` from terminal** - it's simpler and handles everything automatically. You don't need to manually manage Xcode for Expo projects.


