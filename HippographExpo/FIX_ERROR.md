# Fix: "Cannot find module 'babel-preset-expo'"

## Steps to Fix:

1. **Stop the Expo server** (if running):
   - In terminal, press `Ctrl+C`

2. **Clear all caches and restart**:
   ```bash
   cd /Users/nikiforecast/Documents/Hippograph/HippographExpo
   npm start -- --clear
   ```

3. **On your phone**:
   - Tap "Reload JS" in Expo Go
   - Or shake phone → "Reload"

## If Still Not Working:

Try a complete clean restart:

```bash
cd /Users/nikiforecast/Documents/Hippograph/HippographExpo

# Clear all caches
rm -rf .expo
rm -rf node_modules/.cache

# Restart
npm start -- --clear
```

## Alternative: Reinstall Dependencies

If the above doesn't work:

```bash
cd /Users/nikiforecast/Documents/Hippograph/HippographExpo
rm -rf node_modules
npm install
npm start -- --clear
```

The `babel-preset-expo` package is already installed, so clearing the cache should fix it!

