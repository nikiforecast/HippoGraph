# Quick Start Guide - Expo Version

## 🚀 Get Started in 3 Steps

### Step 1: Install Expo Go on Your Phone

- **iPhone**: [Download from App Store](https://apps.apple.com/app/expo-go/id982107779)
- **Android**: [Download from Play Store](https://play.google.com/store/apps/details?id=host.exp.exponent)

### Step 2: Start the Development Server

```bash
cd HippographExpo
npm start
```

This will:
- Start Metro bundler
- Show a QR code in your terminal
- Open Expo DevTools in your browser

### Step 3: Scan the QR Code

- **iPhone**: Open Camera app → Point at QR code → Tap notification
- **Android**: Open Expo Go app → Tap "Scan QR code"

**That's it!** The app will load on your phone! 🎉

## What You'll See

The app has 3 tabs:

1. **Record** - Tap colored buttons to record events
2. **Graph** - View frequency charts and correlations
3. **Configure** - Add/edit event types

## Tips

- **Hot Reload**: Changes to code automatically reload on your phone
- **Shake Phone**: Opens developer menu (or press `j` in terminal)
- **Same WiFi**: Make sure phone and computer are on same network
- **No Setup Needed**: No Xcode, no Android Studio, no configuration!

## Troubleshooting

**Can't connect?**
- Check phone and computer are on same WiFi
- Try restarting: `npm start -- --clear`

**App won't load?**
- Make sure Expo Go is installed
- Check terminal for error messages

**Want to test on simulator?**
- iOS: `npm run ios` (needs Xcode Command Line Tools)
- Android: `npm run android` (needs Android Studio)

Enjoy! 📊

