import { spawnSync } from 'node:child_process';

const java = spawnSync('java', ['-version'], { encoding: 'utf8' });
if (java.error || java.status !== 0) {
  process.stderr.write(
    'Java is not installed. Install the approved Java 17 and Android SDK before generating/running the native React Native 0.86 project.\n',
  );
  process.exitCode = 2;
} else {
  process.stdout.write(
    'Java is available. Generate the native Android project only after the scanner hardware spike confirms the approved SDK/device profile.\n',
  );
}
