import { useState } from 'react';
import { SafeAreaView, Text } from 'react-native';

import { DecisionResult } from './features/decisions/DecisionResult.js';
import { ScannerCapture } from './features/scanning/ScannerCapture.js';

export function App(): React.JSX.Element {
  const [captured, setCaptured] = useState(false);
  return (
    <SafeAreaView>
      <Text accessibilityRole="header">PassOS Scanner</Text>
      {captured ? (
        <DecisionResult
          outcome="ERROR"
          reasonCode="NETWORK_UNAVAILABLE"
          confirmationRequired={false}
          locale="en"
          onPrimaryAction={() => setCaptured(false)}
        />
      ) : (
        <ScannerCapture onCapture={() => setCaptured(true)} />
      )}
    </SafeAreaView>
  );
}
