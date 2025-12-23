#!/bin/bash

# Script to verify native modules are properly linked

echo "🔍 Verifying Native Modules Setup..."
echo ""

cd "$(dirname "$0")"

# Check if pods are installed
echo "1. Checking CocoaPods installation..."
if [ -d "ios/Pods" ]; then
    echo "   ✅ Pods directory exists"
    
    # Check for expo-web-browser pod
    if grep -q "ExpoWebBrowser" ios/Podfile.lock 2>/dev/null; then
        echo "   ✅ ExpoWebBrowser found in Podfile.lock"
    else
        echo "   ❌ ExpoWebBrowser NOT found in Podfile.lock"
    fi
    
    # Check for expo-auth-session related pods
    if grep -q "expo-auth-session" ios/Podfile.lock 2>/dev/null; then
        echo "   ✅ expo-auth-session found in Podfile.lock"
    else
        echo "   ❌ expo-auth-session NOT found in Podfile.lock"
    fi
else
    echo "   ❌ Pods directory not found. Run: cd ios && pod install"
fi

echo ""
echo "2. Checking autolinking..."
if command -v npx &> /dev/null; then
    AUTOLINK_OUTPUT=$(npx expo-modules-autolinking resolve --platform ios 2>&1)
    if echo "$AUTOLINK_OUTPUT" | grep -qi "expo-web-browser\|expo-auth-session"; then
        echo "   ✅ Modules are autolinked"
        echo "$AUTOLINK_OUTPUT" | grep -i "expo-web-browser\|expo-auth-session"
    else
        echo "   ⚠️  Could not verify autolinking (this is okay if build works)"
    fi
else
    echo "   ⚠️  npx not available"
fi

echo ""
echo "3. Checking if you're using Expo Go vs Development Build..."
echo "   📱 If your app icon says 'Expo Go', that's the problem!"
echo "   ✅ If your app icon says 'Hippograph', you're using a development build"
echo ""
echo "4. To fix:"
echo "   cd ios"
echo "   pod install"
echo "   cd .."
echo "   npx expo run:ios"
echo ""
echo "   Make sure the app that launches says 'Hippograph', not 'Expo Go'!"


