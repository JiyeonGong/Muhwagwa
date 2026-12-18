import { useEffect, useState } from 'react';
import { Text } from 'react-native';

import { AppScreen } from '@/components/AppScreen';
import { ActionButton, Card, formStyles } from '@/components/FormControls';
import { NavLink } from '@/components/NavLink';
import type { ResearchConsent } from '@/application/ports/repositories';
import { useAppServices, useChangeRevision } from '@/providers/app-providers';

export default function SettingsScreen() {
  const services = useAppServices();
  const revision = useChangeRevision('settings');
  const [consent, setConsent] = useState<ResearchConsent | null>(null);
  const [message, setMessage] = useState<string | null>(null);

  useEffect(() => {
    services.onboardingState().then((state) => setConsent(state.consent));
  }, [revision, services]);

  const updateConsent = async (granted: boolean) => {
    try {
      await services.completeOnboarding(granted);
      setMessage(granted ? '연구 이벤트 동의를 저장했습니다.' : '동의를 철회했습니다. 신규 연구 이벤트는 저장하지 않습니다.');
    } catch {
      setMessage('동의 상태를 저장하지 못했습니다. 다시 시도해 주세요.');
    }
  };

  return (
    <AppScreen
      subtitle="핵심 데이터는 이 기기의 SQLite에 저장되며 네트워크 없이 사용할 수 있습니다."
      title="설정"
    >
      <Card>
        <Text style={formStyles.heading}>연구 이벤트</Text>
        <Text style={formStyles.text}>현재 상태: {consent?.granted ? '동의함' : '동의하지 않음'}</Text>
        <ActionButton label={consent?.granted ? '동의 철회' : '동의하기'} onPress={() => void updateConsent(!consent?.granted)} secondary />
        {message ? <Text style={formStyles.helper}>{message}</Text> : null}
      </Card>
      <Card>
        <Text style={formStyles.heading}>시간대</Text>
        <Text style={formStyles.text}>{services.timeZone}</Text>
        <Text style={formStyles.helper}>Milestone 1에서는 생성 시점의 시간대를 일정과 기록에 보존합니다.</Text>
      </Card>
      <NavLink href="/(onboarding)" label="온보딩 안내 다시 보기" />
    </AppScreen>
  );
}
