type Candle = { asset: string; t: number; open: string; close: string };
type Decision = { action: 'hold' } | { action: 'buy' | 'sell'; pct: number };
type Order = { action: 'buy' | 'sell'; amount: bigint };
type Market = {
  asset: string;
  closes: bigint[];
  close: bigint;
  qty: bigint;
  seen: number;
  enterAfter: number;
};

const STEP = 900_000;
const UNIT = 10n ** 12n;
const BPS = 10_000n;
const FAST = 3;
const SLOW = 12;
const MOMENTUM = 6;
const ENTRY_BPS = 85n;
const EXIT_BPS = 55n;
const GUARD_BPS = 250n;
const ALLOCATION = 50;
const HOLD: Decision = { action: 'hold' };
const markets: Market[] = ['ETH', 'SOL', 'RAY'].map(asset => ({
  asset, closes: [], close: 0n, qty: 0n, seen: -Infinity, enterAfter: -Infinity,
}));
const pending = new Map<string, Order>();
let filling = new Map<string, Order>();
let leaders = new Set<string>();
let cash = UNIT;
let peak = UNIT;
let timestamp = -Infinity;
let pauseUntil = -Infinity;
let riskOff = false;

function equity(): bigint {
  return markets.reduce((total, market) => total + market.qty * market.close / UNIT, cash);
}

function average(closes: bigint[], length: number): bigint {
  return closes.slice(-length).reduce((sum, close) => sum + close, 0n) / BigInt(length);
}

function momentum(closes: bigint[], length: number): bigint {
  const previous = closes.at(-1 - length)!;
  return (closes.at(-1)! - previous) * BPS / previous;
}

function advance(t: number): void {
  const marked = equity();
  if (marked > peak) peak = marked;
  if (!riskOff && (peak - marked) * BPS >= peak * GUARD_BPS) {
    riskOff = true;
    pauseUntil = t + 12 * STEP;
  }
  if (riskOff && t >= pauseUntil && markets.every(market => market.qty === 0n)) {
    riskOff = false;
    peak = marked;
  }

  leaders = new Set(markets
    .filter(m => m.seen === t - STEP && m.closes.length >= Math.max(SLOW, MOMENTUM + 1))
    .filter(m => {
      const fast = average(m.closes, FAST);
      return m.close >= fast && fast > average(m.closes, SLOW);
    })
    .map(m => ({ asset: m.asset, strength: momentum(m.closes, MOMENTUM) }))
    .filter(m => m.strength >= ENTRY_BPS)
    .sort((a, b) => a.strength > b.strength ? -1 : a.strength < b.strength ? 1 : 0)
    .slice(0, 2)
    .map(m => m.asset));

  filling = t === timestamp + STEP ? new Map(pending) : new Map();
  pending.clear();
  timestamp = t;
}

function decide(candle: Candle): Decision {
  const market = markets.find(m => m.asset === candle.asset);
  if (!market) return HOLD;
  if (candle.t !== timestamp) advance(candle.t);

  const open = BigInt(candle.open);
  const order = filling.get(market.asset);
  if (order?.action === 'buy') {
    const qty = (order.amount * 9970n / BPS) * UNIT / open;
    if (qty > 0n) {
      market.qty = qty;
      cash -= order.amount;
    }
  } else if (order?.action === 'sell') {
    cash += (market.qty * open / UNIT) * 9970n / BPS;
    market.qty = 0n;
    market.enterAfter = candle.t + 5 * STEP;
  }
  filling.delete(market.asset);

  if (market.seen !== candle.t - STEP) market.closes.length = 0;
  market.seen = candle.t;
  market.close = BigInt(candle.close);
  market.closes.push(market.close);
  if (market.closes.length > Math.max(SLOW, MOMENTUM + 1)) market.closes.shift();
  const marked = equity();
  const fast = average(market.closes, Math.min(FAST, market.closes.length));

  if (market.qty > 0n) {
    const reversed = (fast - market.close) * BPS >= EXIT_BPS * fast;
    const lostStrength = !leaders.has(market.asset) && market.close < fast;
    const oversized = (market.qty * market.close / UNIT) * 100n > marked * 60n;
    if (riskOff || reversed || lostStrength || oversized) {
      pending.set(market.asset, { action: 'sell', amount: market.qty });
      return { action: 'sell', pct: 100 };
    }
    return HOLD;
  }

  if (riskOff || filling.size > 0 || candle.t < market.enterAfter ||
      !leaders.has(market.asset) || market.close < fast) return HOLD;
  const occupied = markets.filter(m => m.qty > 0n || pending.get(m.asset)?.action === 'buy').length;
  if (occupied >= 2) return HOLD;

  let free = cash;
  for (const order of pending.values()) if (order.action === 'buy') free -= order.amount;
  const pct = Math.min(ALLOCATION, Number(free * 100n / marked));
  if (pct < 20) return HOLD;
  pending.set(market.asset, { action: 'buy', amount: marked * BigInt(pct) / 100n });
  return { action: 'buy', pct };
}

async function reply(line: string): Promise<void> {
  const decision = decide(JSON.parse(line) as Candle);
  if (!process.stdout.write(JSON.stringify(decision) + '\n')) {
    await new Promise<void>(resolve => process.stdout.once('drain', resolve));
  }
}

let buffered = '';
process.stdin.setEncoding('utf8');
for await (const chunk of process.stdin) {
  buffered += chunk;
  let newline = buffered.indexOf('\n');
  while (newline >= 0) {
    await reply(buffered.slice(0, newline));
    buffered = buffered.slice(newline + 1);
    newline = buffered.indexOf('\n');
  }
}
if (buffered.trim()) await reply(buffered);
