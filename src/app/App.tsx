import { StatusBar } from 'expo-status-bar';
import { useEffect } from 'react';
import { StyleSheet, Text, View } from 'react-native';

import { ErrorBoundary } from '@components/layout/ErrorBoundary';
import { createLogger } from '@lib/logger';

const logger = createLogger('App');

export default function App() {
  useEffect(() => {
    logger.info('App shell mounted');
  }, []);

  return (
    <ErrorBoundary>
      <View style={styles.container}>
        <Text style={styles.title}>Industrial Field Assistant</Text>
        <Text style={styles.subtitle}>Development environment shell</Text>
        <StatusBar style="auto" />
      </View>
    </ErrorBoundary>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#fff',
  },
  title: {
    fontSize: 20,
    fontWeight: '700',
  },
  subtitle: {
    fontSize: 14,
    color: '#666',
    marginTop: 4,
  },
});
