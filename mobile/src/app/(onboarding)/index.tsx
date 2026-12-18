import { router } from 'expo-router';
import { useState } from 'react';
import { Text } from 'react-native';

import { AppScreen } from '@/components/AppScreen';
import { ActionButton, Card, formStyles } from '@/components/FormControls';
import { useAppServices } from '@/providers/app-providers';

export default function OnboardingScreen() {
  const services = useAppServices();
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const continueWith = async (granted: boolean) => {
    setSaving(true);
    setError(null);
    try {
      await services.completeOnboarding(granted);
      router.replace('/(tabs)/today');
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : '설정을 저장하지 못했습니다.');
      setSaving(false);
    }
  };

  return (
    <AppScreen
      safeTop
      subtitle="계정 없이 목표와 행동을 이 기기에 저장합니다. 연구 참여는 선택이며 거부해도 핵심 기능을 사용할 수 있습니다."
      title="시작하기"
    >
      <Card>
        <Text style={formStyles.heading}>안전과 데이터</Text>
        <Text style={formStyles.text}>이 앱은 의료·정신건강 조언을 제공하지 않습니다.</Text>
        <Text style={formStyles.text}>목표·행동·메모는 로컬 SQLite에 저장되며 클라우드 동기화되지 않습니다.</Text>
        <Text style={formStyles.text}>미기록은 실패로 자동 처리되지 않습니다.</Text>
      </Card>
      {error ? <Text style={formStyles.error}>{error}</Text> : null}
      <ActionButton disabled={saving} label="연구 이벤트에 동의하고 계속" onPress={() => void continueWith(true)} />
      <ActionButton disabled={saving} label="동의하지 않고 계속" onPress={() => void continueWith(false)} secondary />
    </AppScreen>
  );
}
