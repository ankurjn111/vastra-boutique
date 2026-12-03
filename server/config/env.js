const REQUIRED_SECRETS = ['JWT_SECRET', 'SESSION_SECRET'];

function validateEnvironment() {
  const errors = [];
  const isProduction = process.env.NODE_ENV === 'production';

  for (const name of ['MONGO_URI', ...REQUIRED_SECRETS, 'CLIENT_URL', 'GOOGLE_CLIENT_ID', 'GOOGLE_CLIENT_SECRET', 'GOOGLE_CALLBACK_URL', 'ADMIN_EMAIL']) {
    if (!String(process.env[name] || '').trim()) errors.push(name + ' is required');
  }

  for (const name of REQUIRED_SECRETS) {
    const value = String(process.env[name] || '');
    if (value.length < 32) errors.push(name + ' must contain at least 32 characters');
    if (/change[-_ ]?me|your[-_ ]|example|secret123/i.test(value)) errors.push(name + ' must not use a placeholder value');
  }

  for (const name of ['CLIENT_URL', 'GOOGLE_CALLBACK_URL']) {
    const value = process.env[name];
    if (!value) continue;
    try {
      const url = new URL(value);
      if (isProduction && url.protocol !== 'https:') errors.push(name + ' must use HTTPS in production');
      if (!['http:', 'https:'].includes(url.protocol)) errors.push(name + ' must be an HTTP(S) URL');
    } catch {
      errors.push(name + ' must be a valid URL');
    }
  }

  if (errors.length) {
    throw new Error('Invalid server environment:\n- ' + errors.join('\n- '));
  }
}

module.exports = { validateEnvironment };
