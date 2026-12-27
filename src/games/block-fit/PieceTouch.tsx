import { memo } from 'react';
import { View } from 'react-native';
import { GestureDetector } from 'react-native-gesture-handler';

import { usePieceGesture } from './drag';

/** The part of the tray that you touch to pick up a piece. It is invisible: the canvas draws the piece. */
export const PieceTouch = memo(function PieceTouch(props: Parameters<typeof usePieceGesture>[0]) {
  const { layout, slot } = props;
  const gesture = usePieceGesture(props);
  return (
    <GestureDetector gesture={gesture}>
      <View
        accessibilityLabel={`Piece ${slot + 1}, drag it to the board`}
        testID={`piece-${slot}`}
        collapsable={false}
        style={{
          position: 'absolute',
          left: layout.trayX + slot * layout.slotWidth,
          top: layout.trayY,
          width: layout.slotWidth,
          height: layout.trayHeight,
        }}
      />
    </GestureDetector>
  );
});
