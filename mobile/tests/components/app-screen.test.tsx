import { render } from '@testing-library/react-native';

import { AppScreen } from '@/components/AppScreen';

describe('AppScreen', () => {
  test('renders accessible title and supporting text', async () => {
    const screen = await render(
      <AppScreen subtitle="초기 화면 설명" title="오늘의 행동" />,
    );

    expect(screen.getByRole('header', { name: '오늘의 행동' })).toBeTruthy();
    expect(screen.getByText('초기 화면 설명')).toBeTruthy();
  });
});
