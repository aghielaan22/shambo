/**
 * Safe recursive-descent arithmetic evaluator (no eval / new Function).
 * Supports +, -, *, /, %, ^, unary +/-, decimals, and parentheses.
 */
export function tryEvaluateMath(raw: string): string | null {
  const input = raw.trim().replace(/×/g, '*').replace(/÷/g, '/').replace(/,/g, '');
  if (!input || !/^[0-9+\-*/%^().\s]+$/.test(input)) return null;
  if (!/[+\-*/%^]/.test(input)) return null;

  let pos = 0;
  const skipWs = () => {
    while (pos < input.length && input[pos] === ' ') pos += 1;
  };

  const parseExpr = (): number => {
    let left = parseTerm();
    while (true) {
      skipWs();
      const ch = input[pos];
      if (ch === '+') {
        pos += 1;
        left += parseTerm();
      } else if (ch === '-') {
        pos += 1;
        left -= parseTerm();
      } else {
        break;
      }
    }
    return left;
  };

  const parseTerm = (): number => {
    let left = parsePower();
    while (true) {
      skipWs();
      const ch = input[pos];
      if (ch === '*') {
        pos += 1;
        left *= parsePower();
      } else if (ch === '/') {
        pos += 1;
        const r = parsePower();
        if (r === 0) return NaN;
        left /= r;
      } else if (ch === '%') {
        pos += 1;
        const r = parsePower();
        if (r === 0) return NaN;
        left %= r;
      } else {
        break;
      }
    }
    return left;
  };

  const parsePower = (): number => {
    const base = parseUnary();
    skipWs();
    if (input[pos] === '^') {
      pos += 1;
      return Math.pow(base, parsePower());
    }
    return base;
  };

  const parseUnary = (): number => {
    skipWs();
    if (input[pos] === '+') {
      pos += 1;
      return parseUnary();
    }
    if (input[pos] === '-') {
      pos += 1;
      return -parseUnary();
    }
    return parsePrimary();
  };

  const parsePrimary = (): number => {
    skipWs();
    if (input[pos] === '(') {
      pos += 1;
      const val = parseExpr();
      skipWs();
      if (input[pos] !== ')') return NaN;
      pos += 1;
      return val;
    }
    const start = pos;
    let seenDot = false;
    while (pos < input.length) {
      const ch = input[pos];
      if (ch >= '0' && ch <= '9') pos += 1;
      else if (ch === '.' && !seenDot) {
        seenDot = true;
        pos += 1;
      } else break;
    }
    if (pos === start) return NaN;
    return Number(input.slice(start, pos));
  };

  const value = parseExpr();
  skipWs();
  if (pos !== input.length || !Number.isFinite(value)) return null;
  const rounded = Math.round(value * 1_000_000) / 1_000_000;
  return rounded.toLocaleString('en-US', { maximumFractionDigits: 6 });
}
