# Building a Standalone App (Works Without Laptop)

This guide explains how to build a standalone version of Hippograph that works completely offline, without needing Metro bundler running on your laptop.

## Important: Apple Developer Account Requirements

### For iOS Standalone Builds

**Option A: Paid Apple Developer Account ($99/year)**
- ✅ Works with EAS Build (cloud builds)
- ✅ Can distribute via TestFlight
- ✅ Certificates don't expire
- ✅ Can submit to App Store

**Option B: Free Apple ID (Limited)**
- ⚠️ Can only build locally (not via EAS cloud)
- ⚠️ Certificates expire every 7 days
- ⚠️ Can only install on your own device
- ⚠️ Can't use TestFlight
- ✅ Good for testing standalone functionality

**Option C: Test on Android First (Free)**
- ✅ No developer account needed
- ✅ Can use EAS Build
- ✅ Perfect for testing standalone builds
- ✅ Can install directly on Android device

## Setting Up EAS Account

### Step 1: Create an EAS Account

1. Go to **https://expo.dev** (or **https://eas.expo.dev**)
2. Click **"Sign Up"** or **"Get Started"**
3. You can sign up with:
   - GitHub account (recommended)
   - Google account
   - Email address

### Step 2: Log In to EAS CLI

After creating your account, log in from your terminal:

```bash
npx eas-cli login
```

This will open a browser window for you to authenticate. Once logged in, you're ready to build!

**Note:** Your project already has an EAS project ID configured (`f073d8f1-3f89-43f0-87cc-97c0e5fc46d2`), so you just need to make sure you're logged into the account that owns this project.

## Quick Start

### Option 1: Build for Android First (Free, No Account Needed!)

If you don't have an Apple Developer account yet, start with Android to test standalone functionality:

```bash
# Make sure you're logged into EAS (if not already)
npx eas-cli login

# Build for Android (preview) - FREE, no Google Play account needed!
npx eas-cli build --platform android --profile preview
```

Android builds are completely free and don't require any developer account. Perfect for testing that your app works standalone!

### Option 2: iOS Preview Build (Requires Apple Developer Account)

A preview build is a standalone app that bundles all JavaScript code, but is distributed internally (via TestFlight or direct install). Perfect for testing that everything works offline.

**⚠️ Requires paid Apple Developer account ($99/year) for EAS cloud builds.**

```bash
# Make sure you're logged into EAS (if not already)
npx eas-cli login

# Build for iOS (preview)
npx eas-cli build --platform ios --profile preview

# Or build for both platforms
npx eas-cli build --platform all --profile preview
```

### Option 3: iOS Local Build with Free Apple ID (No Paid Account Needed)

If you don't have a paid Apple Developer account, you can build locally using a free Apple ID:

**Limitations:**
- ⚠️ Certificates expire every 7 days (need to rebuild)
- ⚠️ Can only install on your own iPhone
- ⚠️ More complex setup
- ✅ Works standalone (for 7 days)

**Steps:**

1. **Open Xcode** and go to Settings → Accounts
2. **Add your free Apple ID** (or use existing)
3. **Select your Apple ID** → Click "Download Manual Profiles"
4. **Build locally:**

```bash
# Make sure you're logged into EAS
npx eas-cli login

# Build locally (requires Xcode)
npx eas-cli build --platform ios --profile preview --local
```

Or use Expo's local build command:

```bash
# This will prompt you to select your Apple ID for signing
npx expo run:ios --device
```

**Note:** The first time, Xcode will ask you to trust your Apple ID for signing. You'll need to:
- Go to Xcode → Settings → Accounts → Select your Apple ID
- Click "Manage Certificates"
- Click "+" → "Apple Development"
- Then try building again

### Option 4: Production Build

A preview build is a standalone app that bundles all JavaScript code, but is distributed internally (via TestFlight or direct install). Perfect for testing that everything works offline.

```bash
# Make sure you're logged into EAS (if not already)
npx eas-cli login

# Build for iOS (preview)
npx eas-cli build --platform ios --profile preview

# Or build for both platforms
npx eas-cli build --platform all --profile preview
```

### Option 2: Production Build

A production build is fully optimized and ready for App Store submission. Also works completely standalone.

```bash
# Build for iOS (production)
npx eas-cli build --platform ios --profile production

# Or build for both platforms
npx eas-cli build --platform all --profile production
```

## What Happens During the Build

1. **EAS Build** compiles your JavaScript bundle and packages it into the native app
2. The app is built in the cloud (no need for Xcode/Android Studio)
3. You'll get a download link or TestFlight invite when it's done
4. Install the app on your iPhone - it will work completely standalone!

## Installing the Build

### For Preview Builds:
- You'll get a download link via email or in the EAS dashboard
- Open the link on your iPhone and install directly
- Or use TestFlight if configured

### For Production Builds:
- Can be submitted to App Store
- Or distributed via TestFlight
- Or downloaded directly if configured

## Verifying It Works Standalone

After installing the build:
1. **Close Metro bundler** (stop `npm start` if running)
2. **Disconnect your laptop** (or turn off WiFi)
3. **Open the app on your iPhone**
4. ✅ If it opens without errors → Success! It's standalone.
5. ❌ If you see "Cannot connect to Metro" → You're still using a dev build

## Build Profiles Explained

### Development Build
- Uses `expo-dev-client`
- Still needs Metro for live reload
- Good for development with fast refresh
- ❌ Won't work standalone

### Preview Build
- Bundles JavaScript into the app
- Works completely standalone
- Distributed internally (TestFlight or direct install)
- ✅ Perfect for testing offline functionality

### Production Build
- Fully optimized and minified
- Works completely standalone
- Ready for App Store submission
- ✅ Best for final release

## Troubleshooting

### "Command not found: eas-cli"
Install EAS CLI globally:
```bash
npm install -g eas-cli
```

### Build fails with authentication errors
Make sure you're logged in:
```bash
npx eas-cli login
```

### iOS build fails: "No Apple Developer account found"
**If using free Apple ID:**
- You MUST use `--local` flag: `npx eas-cli build --platform ios --profile preview --local`
- Make sure Xcode is installed and your Apple ID is added in Xcode Settings → Accounts
- EAS cloud builds require a paid Apple Developer account

**If you have a paid account:**
- Make sure you've accepted the Apple Developer agreement at https://developer.apple.com
- Run `npx eas-cli credentials` to set up your credentials

### Free Apple ID: "Untrusted Developer" error on iPhone
After installing the app:
1. Go to iPhone Settings → General → VPN & Device Management
2. Find your Apple ID under "Developer App"
3. Tap it → Tap "Trust [Your Name]"
4. Open the app again

### Free Apple ID: Certificate expired (7 days)
You'll need to rebuild every 7 days:
```bash
npx eas-cli build --platform ios --profile preview --local
```
Or use `npx expo run:ios --device` which handles signing automatically.

### Want to build locally instead?
You can build locally, but it requires Xcode/Android Studio:
```bash
# iOS (requires Xcode and Apple ID)
npx eas-cli build --platform ios --profile preview --local

# Android (no account needed)
npx eas-cli build --platform android --profile preview --local
```

### Need to update credentials?
```bash
npx eas-cli credentials
```

## Next Steps

Once you have a standalone build:
- Test all features work offline
- Verify Strava integration (if applicable)
- Test on different devices
- Submit to TestFlight for beta testing
- Submit to App Store when ready

## Notes

- Preview builds are perfect for testing - they work standalone but aren't optimized for production
- Production builds are optimized but take longer to build
- Both work completely offline once installed
- You can have multiple builds - they won't interfere with each other

