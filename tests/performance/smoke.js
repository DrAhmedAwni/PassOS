import http from 'k6/http';
import { check } from 'k6';

export const options = { vus: 1, duration: '1s' };

export default function phaseOneSmoke() {
  const response = http.get(__ENV.PASSOS_HEALTH_URL || 'http://127.0.0.1:3000/health');
  check(response, { 'health endpoint responds': (result) => result.status < 500 });
}
