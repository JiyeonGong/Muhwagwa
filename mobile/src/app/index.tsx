import { Redirect } from 'expo-router';
import { useEffect, useState } from 'react';

import { InitializationState } from '@/components/InitializationState';
import { useAppServices } from '@/providers/app-providers';

export default function IndexRoute() {
  const services = useAppServices();
  const [completed, setCompleted] = useState<boolean | null>(null);

  useEffect(() => {
    services.onboardingState().then((state) => setCompleted(state.completed));
  }, [services]);

  if (completed === null) return <InitializationState />;
  return <Redirect href={completed ? '/(tabs)/today' : '/(onboarding)'} />;
}
