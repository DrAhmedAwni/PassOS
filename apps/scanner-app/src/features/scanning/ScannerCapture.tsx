import { useMemo, useState } from 'react';
import { Pressable, Text, View } from 'react-native';

import { ScannerCaptureMachine } from './state-machine.js';

export function ScannerCapture(props: {
  readonly onCapture: (presentation: string) => void;
}): React.JSX.Element {
  const machine = useMemo(
    () => new ScannerCaptureMachine({ debounceMs: 1_200, slowAfterMs: 2_000 }),
    [],
  );
  const [state, setState] = useState(machine.snapshot());

  function capture(presentation: string): void {
    const next = machine.capture(presentation);
    setState(next);
    if (next.state === 'evaluating') props.onCapture(presentation);
  }

  return (
    <View accessibilityLabel="QR scanner" accessibilityLiveRegion="polite">
      <Text>{state.state}</Text>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel="Simulate camera capture"
        onPress={() => capture('A'.repeat(43))}
      >
        <Text>Scan QR</Text>
      </Pressable>
    </View>
  );
}
