import suffixRules from './public-suffix-data.mjs';

const exact = new Set(), wildcard = new Set(), exception = new Set();
for (const rule of suffixRules) {
  const kind = rule.startsWith('!') ? exception : rule.startsWith('*.') ? wildcard : exact;
  const plain = rule.replace(/^!|^\*\./g, '');
  try { kind.add(new URL('https://' + plain).hostname); } catch { /* ignore invalid data */ }
}

export function domainInfo(hostname) {
  const host = hostname.toLowerCase().replace(/\.$/, '');
  if (/^\d+\.\d+\.\d+\.\d+$/.test(host)) return { host, ip: 'IPv4', registered: null, subdomains: [] };
  if (host.startsWith('[') && host.endsWith(']')) return { host, ip: 'IPv6', registered: null, subdomains: [] };
  const labels = host.split('.');
  let suffixLength = 1;
  for (let i = 0; i < labels.length; i++) {
    const part = labels.slice(i).join('.');
    if (exception.has(part)) { suffixLength = labels.length - i - 1; break; }
    if (exact.has(part)) suffixLength = Math.max(suffixLength, labels.length - i);
    if (i > 0 && wildcard.has(part)) suffixLength = Math.max(suffixLength, labels.length - i + 1);
  }
  const registered = labels.length > suffixLength ? labels.slice(-suffixLength - 1).join('.') : null;
  return { host, ip: null, registered, subdomains: registered ? labels.slice(0, -suffixLength - 1) : [] };
}
