import { Pressable, Text, View } from 'react-native';

import { decisionPresentation, type DecisionOutcome } from './presentation.js';

export function DecisionResult(props: {
  readonly outcome: DecisionOutcome;
  readonly reasonCode: string;
  readonly confirmationRequired: boolean;
  readonly locale: 'ar' | 'en';
  readonly onPrimaryAction: () => void;
}): React.JSX.Element {
  const model = decisionPresentation(props, props.locale);
  return (
    <View
      accessibilityLabel={`${model.outcome}: ${model.safeReasonKey}`}
      accessibilityLiveRegion="assertive"
      style={{
        borderColor: model.color,
        borderWidth: 4,
        padding: 24,
      }}
    >
      <Text accessibilityRole="header" style={{ writingDirection: model.direction }}>
        {`${model.icon} ${model.outcome}`}
      </Text>
      <Text style={{ writingDirection: model.direction }}>{model.safeReasonKey}</Text>
      <Pressable accessibilityRole="button" onPress={props.onPrimaryAction}>
        <Text>{model.primaryAction}</Text>
      </Pressable>
    </View>
  );
}
