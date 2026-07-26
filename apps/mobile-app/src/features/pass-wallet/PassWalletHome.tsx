import { StyleSheet, Text, View } from 'react-native';

export function PassWalletHome(): React.JSX.Element {
  return (
    <View style={styles.card} accessibilityRole="summary">
      <Text style={styles.eyebrow}>MY PASSES</Text>
      <Text style={styles.title}>No active pass yet</Text>
      <Text style={styles.body}>
        Open an invitation link to activate a pass on this device.
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: '#FFFFFF',
    borderColor: '#D6DEE8',
    borderRadius: 16,
    borderWidth: 1,
    padding: 20,
  },
  eyebrow: {
    color: '#31506F',
    fontSize: 12,
    fontWeight: '700',
    letterSpacing: 1.2,
  },
  title: {
    color: '#102A43',
    fontSize: 22,
    fontWeight: '700',
    marginTop: 8,
  },
  body: {
    color: '#486581',
    fontSize: 16,
    lineHeight: 24,
    marginTop: 8,
  },
});
