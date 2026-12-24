import { GluestackUIProvider } from '@gluestack-ui/themed';
import { config } from '@gluestack-ui/config';
import { QueryClientProvider } from '@tanstack/react-query';
import { Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { useState } from 'react';
import { queryClient } from '@/core/query/query-client';

export default function RootLayout() {
  const [mountedQueryClient] = useState(() => queryClient);

  return (
    <GluestackUIProvider config={config}>
      <QueryClientProvider client={mountedQueryClient}>
        <StatusBar style="dark" />
        <Stack screenOptions={{ headerShown: false }} />
      </QueryClientProvider>
    </GluestackUIProvider>
  );
}
