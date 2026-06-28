import { Text } from 'react-native';
import { render, screen } from '@testing-library/react-native';
import { useSharedValue } from 'react-native-reanimated';

import { DragHighlight } from './DragHighlight';

function DragHighlightHarness() {
  const openProgress = useSharedValue(0);

  return (
    <DragHighlight openProgress={openProgress}>
      <Text testID="row-content">Item</Text>
    </DragHighlight>
  );
}

describe('DragHighlight', () => {
  it('renders children through the highlight wrapper', async () => {
    await render(<DragHighlightHarness />);

    expect(screen.getByTestId('drag-highlight')).toBeTruthy();
    expect(screen.getByTestId('row-content')).toBeTruthy();
  });
});
