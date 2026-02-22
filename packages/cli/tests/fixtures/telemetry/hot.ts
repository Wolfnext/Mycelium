import { helper } from './cold.js';

export function hotEndpoint(): string {
  return 'serving 50k requests/day ' + helper();
}
