import { io, Socket } from "socket.io-client";

// Live MCX gold/silver from Starline Bullion's socket.io feed (the source the RKB app uses).
// It pushes a "Liverate" event every second or two, so we hold one shared connection
// while the dashboard is in use and drop it when nobody has asked for a while.
const MCX_FEED_URL = process.env.MCX_FEED_URL || "https://starlinebullion.co.in:10001";

const IDLE_DISCONNECT_MS = 5 * 60 * 1000;
const FIRST_TICK_WAIT_MS = 6 * 1000;
const STALE_AFTER_MS = 60 * 1000;
// Past this, the feed is treated as down rather than showing old prices
const MAX_AGE_MS = 10 * 60 * 1000;

const SYMBOLS = {
  gold: { name: "GOLD MCX" },
  silver: { name: "SILVER MCX" },
} as const;

type McxSymbol = keyof typeof SYMBOLS;

export interface McxQuote {
  symbol: McxSymbol;
  name: string;
  // Selling price, as shown in the RKB app
  price: number;
  bid: number;
  ask: number;
  high: number;
  low: number;
  open: number;
  previousClose: number;
  change: number;
  feedTime: string;
}

export interface McxSnapshot {
  quotes: McxQuote[];
  receivedAt: string | null;
  stale: boolean;
}

let socket: Socket | null = null;
let latest: { quotes: Partial<Record<McxSymbol, McxQuote>>; receivedAt: number } | null = null;
let lastUsedAt = 0;
let idleTimer: NodeJS.Timeout | null = null;
const waiters = new Set<() => void>();

const toNumber = (value: unknown) => {
  const n = Number(value);
  return Number.isFinite(n) ? n : 0;
};

const parseQuote = (raw: unknown): McxQuote | null => {
  let row: any = raw;
  if (typeof raw === "string") {
    try {
      row = JSON.parse(raw);
    } catch {
      return null;
    }
  }

  const symbol = String(row?.symbol ?? "").toLowerCase() as McxSymbol;
  if (!(symbol in SYMBOLS)) return null;

  const ask = toNumber(row.Ask);
  const previousClose = toNumber(row.Close);
  return {
    symbol,
    name: SYMBOLS[symbol].name,
    price: ask,
    bid: toNumber(row.Bid),
    ask,
    high: toNumber(row.High),
    low: toNumber(row.Low),
    open: toNumber(row.Open),
    previousClose,
    change: previousClose ? ask - previousClose : toNumber(row.Difference),
    feedTime: String(row.Time ?? ""),
  };
};

const handleLiverate = (payload: unknown) => {
  if (!Array.isArray(payload)) return;

  const quotes: Partial<Record<McxSymbol, McxQuote>> = { ...latest?.quotes };
  let found = false;
  for (const raw of payload) {
    const quote = parseQuote(raw);
    if (quote && quote.price > 0) {
      quotes[quote.symbol] = quote;
      found = true;
    }
  }
  if (!found) return;

  latest = { quotes, receivedAt: Date.now() };
  waiters.forEach((resolve) => resolve());
  waiters.clear();
};

const disconnect = () => {
  socket?.removeAllListeners();
  socket?.disconnect();
  socket = null;
  latest = null;
  if (idleTimer) clearInterval(idleTimer);
  idleTimer = null;
};

const ensureConnected = () => {
  lastUsedAt = Date.now();
  if (socket) return;

  socket = io(MCX_FEED_URL, {
    transports: ["websocket"],
    reconnection: true,
    reconnectionDelay: 2000,
    reconnectionDelayMax: 30000,
    timeout: 10000,
  });
  socket.on("Liverate", handleLiverate);
  socket.on("connect_error", (error) => {
    console.error("MCX feed connection error:", error.message);
  });

  idleTimer = setInterval(() => {
    if (Date.now() - lastUsedAt > IDLE_DISCONNECT_MS) disconnect();
  }, 60 * 1000);
  idleTimer.unref();
};

const waitForFirstTick = () =>
  new Promise<void>((resolve) => {
    const done = () => {
      clearTimeout(timer);
      waiters.delete(done);
      resolve();
    };
    const timer = setTimeout(done, FIRST_TICK_WAIT_MS);
    waiters.add(done);
  });

export const getMcxSnapshot = async (): Promise<McxSnapshot> => {
  ensureConnected();
  if (!latest) await waitForFirstTick();

  if (!latest) {
    throw new Error("No data from the MCX feed yet");
  }
  if (Date.now() - latest.receivedAt > MAX_AGE_MS) {
    throw new Error("MCX feed has not sent prices for over 10 minutes");
  }

  return {
    quotes: (Object.keys(SYMBOLS) as McxSymbol[])
      .map((symbol) => latest!.quotes[symbol])
      .filter((quote): quote is McxQuote => Boolean(quote)),
    receivedAt: new Date(latest.receivedAt).toISOString(),
    stale: Date.now() - latest.receivedAt > STALE_AFTER_MS,
  };
};
