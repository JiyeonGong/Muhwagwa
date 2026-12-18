import { useState } from 'react';
import { Linking, StyleSheet, View } from 'react-native';

import { Body, Button, Chip } from '@/components/ui';
import { askPermission } from '@/data/reminders';
import { formatTime, REMINDER_PRESETS, type ReminderTime, shiftTime } from '@/domain/reminder';
import { font } from '@/theme';

type Props = { value: ReminderTime | null; onChange: (t: ReminderTime | null) => void };

/** 알림 없이 / 자주 쓰는 시간 / 30분씩 조절. 시간을 고르는 순간 알림 권한을 묻는다. */
export function ReminderPicker({ value, onChange }: Props) {
  const [denied, setDenied] = useState(false);

  const pick = async (t: ReminderTime | null) => {
    if (t == null) {
      setDenied(false);
      onChange(null);
      return;
    }
    const ok = await askPermission();
    setDenied(!ok);
    onChange(ok ? t : null);
  };

  return (
    <View style={styles.wrap}>
      <View style={styles.chips}>
        <Chip label="알림 없이" selected={value == null} onPress={() => pick(null)} />
        {REMINDER_PRESETS.map((t) => (
          <Chip key={t} label={formatTime(t)} selected={value === t} onPress={() => pick(t)} />
        ))}
      </View>
      {value ? (
        <View style={styles.adjust}>
          <Button label="−30분" variant="soft" style={styles.step} onPress={() => onChange(shiftTime(value, -30))} />
          <Body style={styles.time} accessibilityLiveRegion="polite">
            매일 {formatTime(value)}
          </Body>
          <Button label="+30분" variant="soft" style={styles.step} onPress={() => onChange(shiftTime(value, 30))} />
        </View>
      ) : null}
      {denied ? (
        <View style={styles.denied}>
          <Body muted style={styles.small}>
            알림이 꺼져 있어요. 설정에서 무화과 알림을 켜면 받을 수 있어요.
          </Body>
          <Button label="설정 열기" variant="text" onPress={() => Linking.openSettings()} />
        </View>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { gap: 8 },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  adjust: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 8 },
  step: { minHeight: 44, paddingHorizontal: 16 },
  time: { fontFamily: font.title, fontSize: 18 },
  denied: { gap: 0 },
  small: { fontSize: 13 },
});
