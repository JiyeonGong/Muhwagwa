import { fireEvent, render } from '@testing-library/react-native';

import { ActionButton, ChoiceButton } from '@/components/FormControls';

describe('Milestone 1 form controls', () => {
  it('exposes accessible button actions', async () => {
    const onPress = jest.fn();
    const screen = await render(<ActionButton label="기록 저장" onPress={onPress} />);

    fireEvent.press(screen.getByRole('button', { name: '기록 저장' }));
    expect(onPress).toHaveBeenCalledTimes(1);
  });

  it('exposes the selected state for choices', async () => {
    const screen = await render(<ChoiceButton label="일부 실행" onPress={jest.fn()} selected />);

    expect(screen.getByRole('radio', { name: '일부 실행' }).props.accessibilityState).toEqual({
      selected: true,
    });
  });
});
