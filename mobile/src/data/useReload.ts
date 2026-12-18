import { useFocusEffect } from 'expo-router';
import { useCallback, useEffect } from 'react';
import { AppState } from 'react-native';

/** 화면에 들어올 때, 그리고 앱으로 다시 돌아올 때(날짜가 바뀌었을 수 있음) 다시 불러온다. */
export function useReload(load: () => void) {
  useFocusEffect(
    useCallback(() => {
      load();
    }, [load]),
  );
  useEffect(() => {
    const sub = AppState.addEventListener('change', (s) => {
      if (s === 'active') load();
    });
    return () => sub.remove();
  }, [load]);
}
