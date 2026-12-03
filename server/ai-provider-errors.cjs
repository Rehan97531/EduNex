function header(headers, key) {
  return headers?.get?.(key) ?? headers?.[key];
}

function delay(value, now = Date.now()) {
  if (!value) return undefined;
  if (/^\d+(?:\.\d+)?$/.test(value)) return now + Number(value) * 1000;
  if (/^(?:\d+(?:\.\d+)?(?:ms|s|m|h|d))+$/.test(value)) {
    const units = { ms: 1, s: 1000, m: 60000, h: 3600000, d: 86400000 };
    return now + [...value.matchAll(/(\d+(?:\.\d+)?)(ms|s|m|h|d)/g)].reduce((sum, [,n,u]) => sum + Number(n) * units[u], 0);
  }
  const at = Date.parse(value);
  return Number.isFinite(at) && at > now ? at : undefined;
}

function quotaSnapshot(headers, now = Date.now()) {
  const read = type => {
    const remaining = header(headers, 'x-ratelimit-remaining-' + type) ?? header(headers, 'anthropic-ratelimit-' + type + '-remaining');
    const reset = header(headers, 'x-ratelimit-reset-' + type) ?? header(headers, 'anthropic-ratelimit-' + type + '-reset');
    return /^\d+$/.test(remaining ?? '') && Number.isSafeInteger(Number(remaining))
      ? { remaining: Number(remaining), resetAt: delay(reset, now) } : undefined;
  };
  const requests = read('requests'), tokens = read('tokens');
  return requests || tokens ? { requests, tokens, observedAt: now } : undefined;
}

const descriptions = {
  AI_QUOTA_EXHAUSTED: 'The provider reported a quota or billing limit.',
  AI_RATE_LIMITED: 'The provider is rate limited.',
  AI_CONFIGURATION_REQUIRED: 'The provider rejected its API credentials.',
  AI_MODEL_UNAVAILABLE: 'The configured model is unavailable to this provider account.',
  AI_PROVIDER_TIMEOUT: 'The provider request timed out.',
  AI_CONNECTION_FAILED: 'Could not connect to the AI provider.',
  AI_PROVIDER_UNAVAILABLE: 'The AI provider is temporarily unavailable.',
  AI_INVALID_REQUEST: 'The provider rejected the request. Review the request and try again.',
};

function providerError({status, body, headers, cause} = {}) {
  const error = body?.error || body || {};
  const kind = [error.code, error.type].filter(v=>typeof v==='string').join(' ').toLowerCase();
  const message = typeof error.message === 'string' ? error.message.slice(0, 1000) : '';
  let code;
  if (status === 402 || /insufficient_quota|quota_exceeded|billing|spend.limit|credit.balance/.test(kind) ||
      ([400,402,429].includes(status) && /credit balance is too low|usage limit of.*reached|(?:monthly|maximum|workspace) spend|billing hard limit|insufficient quota/i.test(message))) code = 'AI_QUOTA_EXHAUSTED';
  else if (status === 429) code = 'AI_RATE_LIMITED';
  else if (status === 404 || /model_not_found|model_decommissioned|model_not_available/.test(kind)) code = 'AI_MODEL_UNAVAILABLE';
  else if (status === 401 || status === 403) code = 'AI_CONFIGURATION_REQUIRED';
  else if ([408,504].includes(status) || /timeout/i.test(kind) || (!status && /Timeout|Abort|ETIMEDOUT/i.test((cause?.name || '')+' '+(cause?.code || '')))) code = 'AI_PROVIDER_TIMEOUT';
  else if (!status) code = 'AI_CONNECTION_FAILED';
  else if (status >= 500) code = 'AI_PROVIDER_UNAVAILABLE';
  else code = 'AI_INVALID_REQUEST';
  const now = Date.now();
  const quota = quotaSnapshot(headers, now);
  const retries = Number(header(headers, 'retry-after-ms'));
  const retryAt = Number.isFinite(retries) && retries > 0 ? now + retries : delay(header(headers, 'retry-after'), now);
  return Object.assign(new Error(descriptions[code]), {
    code, status: code === 'AI_RATE_LIMITED' || code === 'AI_QUOTA_EXHAUSTED' ? 429 : code === 'AI_INVALID_REQUEST' ? 400 : 503,
    ...(Number.isInteger(status) && {providerHttpStatus:status}), ...(quota && {quota}), ...(retryAt && {retryAt}),
  });
}

module.exports = { providerError, quotaSnapshot };
