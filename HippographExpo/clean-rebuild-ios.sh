#!/bin/bash

# Complete clean rebuild script for iOS with native modules

set -e  # Exit on error

echo "🧹 Starting complete clean rebuild..."
echo ""

cd "$(dirname "$0")"

# Step 1: Stop everything
echo "1. Stopping all processes..."
pkill -f "expo start" || true
pkill -f "Metro" || true
echo "   ✅ Stopped Expo/Metro"

# Step 2: Clean iOS build artifacts
echo ""
echo "2. Cleaning iOS build artifacts..."
rm -rf ios/build
rm -rf ios/DerivedData
rm -rf ios/Pods
rm -rf ios/Podfile.lock
rm -rf ~/Library/Developer/Xcode/DerivedData/Hippograph-* 2>/dev/null || true
echo "   ✅ Cleaned iOS build files"

# Step 3: Clean Metro/Expo cache
echo ""
echo "3. Cleaning Metro/Expo cache..."
rm -rf .expo
rm -rf node_modules/.cache
rm -rf $TMPDIR/metro-* 2>/dev/null || true
rm -rf $TMPDIR/haste-* 2>/dev/null || true
echo "   ✅ Cleaned Metro cache"

# Step 4: Reinstall pods
echo ""
echo "4. Reinstalling CocoaPods dependencies..."
cd ios
export LANG=en_US.UTF-8
pod install
cd ..
echo "   ✅ Pods reinstalled"

# Step 5: Verify ExpoWebBrowser is in Podfile.lock
echo ""
echo "5. Verifying native modules are linked..."
if grep -q "ExpoWebBrowser" ios/Podfile.lock; then
    echo "   ✅ ExpoWebBrowser found in Podfile.lock"
else
    echo "   ❌ ERROR: ExpoWebBrowser NOT found in Podfile.lock"
    echo "   This means the native module isn't being linked!"
    exit 1
fi

# Step 6: Build with Expo
echo ""
echo "6. Building iOS app with Expo..."
echo "   This will take a few minutes..."
echo ""
npx expo run:ios

echo ""
echo "✅ Build complete!"
echo ""
echo "📱 IMPORTANT: Make sure the app that launched says 'Hippograph', not 'Expo Go'!"
echo ""
echo "If you still see the native module error:"
echo "1. Make sure you're using the 'Hippograph' app (not Expo Go)"
echo "2. Kill the app completely and restart it"
echo "3. Check that the build completed without errors"


