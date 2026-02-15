import { expires } from './rules/expires.js';
import { ttl } from './rules/ttl.js';
import { ownerRequired } from './rules/owner-required.js';

const plugin = {
  meta: {
    name: 'eslint-plugin-mycelium',
    version: '0.1.0',
  },
  rules: {
    expires,
    ttl,
    'owner-required': ownerRequired,
  },
  configs: {} as Record<string, any>,
};

// Flat config — recommended preset
plugin.configs.recommended = {
  plugins: {
    mycelium: plugin,
  },
  rules: {
    'mycelium/expires': 'error',
    'mycelium/ttl': 'warn',
    'mycelium/owner-required': 'warn',
  },
};

export default plugin;
