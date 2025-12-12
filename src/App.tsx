import React from 'react';
import {SafeAreaProvider} from 'react-native-safe-area-context';
import SimpleNavigator from './navigation/SimpleNavigator';

const App = () => {
  return (
    <SafeAreaProvider>
      <SimpleNavigator />
    </SafeAreaProvider>
  );
};

export default App;
