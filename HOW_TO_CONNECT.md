# How to Connect Your Phone to Expo

## Method 1: QR Code in Terminal

In the terminal where `npm start` is running:
- Press **`s`** to show the QR code
- Press **`m`** to open Expo DevTools in browser

## Method 2: Expo DevTools Web Interface

1. Open your browser to: `http://localhost:8081`
2. You should see a web interface (not JSON)
3. The QR code will be displayed there
4. Scan it with Expo Go

If you see JSON instead:
- Try: `http://localhost:8081/--/devtools`
- Or look for a link/button to "Open DevTools"

## Method 3: Manual Connection (No QR Code Needed)

1. Open **Expo Go** on your phone
2. Tap **"Enter URL manually"** or **"Connection"**
3. Enter: `exp://127.0.0.1:8081`
4. Tap **"Connect"**

## Method 4: Same Network Connection

Make sure:
- ✅ Phone and computer are on the **same WiFi network**
- ✅ Firewall isn't blocking port 8081
- ✅ Expo Go app is installed on your phone

## Troubleshooting

**Can't see QR code?**
- Try pressing `s` in the terminal
- Or use Method 3 (manual connection)

**Connection fails?**
- Check WiFi - both devices must be on same network
- Try restarting: Stop Expo (Ctrl+C) and run `npm start` again
- Check firewall settings

**Still having issues?**
- Try tunnel mode: `npx expo start --tunnel` (requires Expo account)

