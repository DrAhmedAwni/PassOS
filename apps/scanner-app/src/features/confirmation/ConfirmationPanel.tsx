import { Pressable, Text, View } from 'react-native';

import { confirmationPresentation } from './presentation.js';
import type { ConfirmationAction } from './state-machine.js';

export function ConfirmationPanel(props: {
  readonly direction: 'entry' | 'exit';
  readonly locale: 'ar' | 'en';
  readonly expiresInSeconds: number;
  readonly onConfirm: (action: ConfirmationAction) => void;
}): React.JSX.Element {
  const model = confirmationPresentation(props.direction, props.locale);
  return (
    <View accessibilityLabel={model.accessibilityLabel} accessibilityLiveRegion="assertive">
      <Text accessibilityRole="header" style={{ writingDirection: model.direction }}>
        {model.heading}
      </Text>
      <Text style={{ writingDirection: model.direction }}>{model.consequence}</Text>
      <Text>{`${props.expiresInSeconds}s`}</Text>
      <Pressable
        accessibilityRole="button"
        style={{ minHeight: model.minimumTouchTarget }}
        onPress={() => props.onConfirm(model.action)}
      >
        <Text>{model.primaryAction}</Text>
      </Pressable>
      <Pressable
        accessibilityRole="button"
        style={{ minHeight: model.minimumTouchTarget }}
        onPress={() => props.onConfirm('DID_NOT_ENTER')}
      >
        <Text>{model.cancelAction}</Text>
      </Pressable>
    </View>
  );
}
