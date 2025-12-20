# How to Connect Your Phone to Expo Go

## Method 1: Scan QR Code (Easiest)

1. **In your terminal** where `npm start` is running, press **`s`** (lowercase 's')
2. A QR code will appear in the terminal
3. **On your iPhone**: Open the **Camera app** (not Expo Go) and point it at the QR code
4. Tap the notification that appears
5. Expo Go will open automatically with your app

**For Android**: Open Expo Go app → Tap the **scan icon** → Scan the QR code

## Method 2: Manual URL Entry

If you can't see the QR code, try these steps in Expo Go:

1. **Tap on "Development servers"** section (the grey box)
2. Look for an option like:
   - **"Enter URL manually"**
   - **"Connection"**
   - **"+"** or **"Add"** button
   - **"Connect to server"**

3. If you see a text input, enter:
   ```
   exp://127.0.0.1:8081
   ```

## Method 3: Use Tunnel Mode (Works on Any Network)

If Methods 1 & 2 don't work:

1. **Stop the current Expo server** (Ctrl+C in terminal)
2. Run:
   ```bash
   npx expo start --tunnel
   ```
3. This will require an Expo account (free, quick signup)
4. A QR code will appear - scan it with your phone's camera

## Method 4: Check Terminal Output

Look at your terminal where `npm start` is running. You should see something like:

```
› Metro waiting on exp://192.168.x.x:8081
› Scan the QR code above with Expo Go (Android) or the Camera app (iOS)
```

The QR code should be displayed there. If not, press **`s`** to show it.

## Troubleshooting

**Can't find "Enter URL" option?**
- Try tapping directly on the "Development servers" grey box
- Look for a "+" or "Add" icon
- Check if there's a menu (three dots) in the top right

**QR code not showing in terminal?**
- Make sure you're in the terminal where `npm start` is running
- Press `s` to toggle QR code display
- Try `m` to open web-based DevTools

**Still stuck?**
- Make sure phone and computer are on the **same WiFi network**
- Try restarting Expo: Stop (Ctrl+C) and run `npm start` again
- Check firewall isn't blocking port 8081

