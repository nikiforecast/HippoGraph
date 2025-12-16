import React, {useState, useEffect, useCallback} from 'react';
import {SafeAreaProvider} from 'react-native-safe-area-context';
import * as SplashScreenExpo from 'expo-splash-screen';
import SimpleNavigator from './navigation/SimpleNavigator';
import {SplashScreen} from './components/SplashScreen';

// Keep the native splash screen visible while we fetch resources
SplashScreenExpo.preventAutoHideAsync();

const App = () => {
  const [appIsReady, setAppIsReady] = useState(false);

  useEffect(() => {
    async function prepare() {
      try {
        // Simulate loading resources - minimum 2 seconds to show animation
        await new Promise(resolve => setTimeout(resolve, 2000));
      } catch (e) {
        console.warn(e);
      } finally {
        setAppIsReady(true);
      }
    }

    prepare();
  }, []);

  const onLayoutRootView = useCallback(async () => {
    if (appIsReady) {
      // Hide the native splash screen
      await SplashScreenExpo.hideAsync();
    }
  }, [appIsReady]);

  if (!appIsReady) {
    return <SplashScreen />;
  }

  return (
    <SafeAreaProvider onLayout={onLayoutRootView}>
      <SimpleNavigator />
    </SafeAreaProvider>
  );
};

export default App;
