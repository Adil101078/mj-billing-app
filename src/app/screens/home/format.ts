// Money and time formatting for the app screens.

export const formatRupees = (amount: number) =>
  new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 0,
  }).format(amount || 0);

/** "+₹1,100" / "−₹250" / "₹0" */
export const formatChange = (amount: number) =>
  `${amount > 0 ? "+" : amount < 0 ? "−" : ""}${formatRupees(Math.abs(amount))}`;

/** "7:10 pm" */
export const formatTime = (iso: string | null | undefined) =>
  iso ? new Date(iso).toLocaleTimeString("en-IN", { hour: "numeric", minute: "2-digit" }) : null;

/** Indian short form for chart ticks: ₹45k, ₹1.2L, ₹3.4Cr */
export const formatCompactRupees = (value: number) => {
  if (value >= 1_00_00_000) return `₹${+(value / 1_00_00_000).toFixed(1)}Cr`;
  if (value >= 1_00_000) return `₹${+(value / 1_00_000).toFixed(1)}L`;
  if (value >= 1_000) return `₹${+(value / 1_000).toFixed(0)}k`;
  return `₹${value}`;
};

export const changeTone = (amount: number) =>
  amount > 0 ? "text-green-700 dark:text-green-500" : amount < 0 ? "text-destructive" : "text-muted-foreground";
