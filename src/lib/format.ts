const ONES = [
  "",
  "One",
  "Two",
  "Three",
  "Four",
  "Five",
  "Six",
  "Seven",
  "Eight",
  "Nine",
  "Ten",
  "Eleven",
  "Twelve",
  "Thirteen",
  "Fourteen",
  "Fifteen",
  "Sixteen",
  "Seventeen",
  "Eighteen",
  "Nineteen",
];

const TENS = [
  "",
  "",
  "Twenty",
  "Thirty",
  "Forty",
  "Fifty",
  "Sixty",
  "Seventy",
  "Eighty",
  "Ninety",
];

function convertBelowThousand(n: number): string {
  if (n === 0) return "";
  if (n < 20) return ONES[n];
  if (n < 100) {
    return `${TENS[Math.floor(n / 10)]}${n % 10 ? ` ${ONES[n % 10]}` : ""}`;
  }
  const remainder = n % 100;
  return `${ONES[Math.floor(n / 100)]} Hundred${
    remainder ? ` and ${convertBelowThousand(remainder)}` : ""
  }`;
}

export function nairaToWords(amount: number): string {
  const num = Math.floor(Math.max(0, amount));
  if (num === 0) return "Zero Naira Only";

  const parts: string[] = [];
  const millions = Math.floor(num / 1_000_000);
  const thousands = Math.floor((num % 1_000_000) / 1_000);
  const rest = num % 1_000;

  if (millions) parts.push(`${convertBelowThousand(millions)} Million`);
  if (thousands) parts.push(`${convertBelowThousand(thousands)} Thousand`);
  if (rest) parts.push(convertBelowThousand(rest));

  return `${parts.join(" ")} Naira Only`;
}

export function formatNaira(amount: number): string {
  return new Intl.NumberFormat("en-NG", {
    style: "currency",
    currency: "NGN",
    minimumFractionDigits: 2,
  }).format(amount);
}

export function formatShortDate(iso: string): string {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return iso;
  const day = String(d.getDate()).padStart(2, "0");
  const month = String(d.getMonth() + 1).padStart(2, "0");
  return `${day}/${month}/${d.getFullYear()}`;
}

export function generateReceiptCode(prefix: string): string {
  const year = "26";
  const num = String(Math.floor(1000 + Math.random() * 8999));
  return `${prefix.toUpperCase()}-${year}-${num}`;
}

export function paymentMethodLabel(method: string): string {
  switch (method) {
    case "online_paystack":
      return "Online (Paystack)";
    case "bank_transfer":
      return "Bank Transfer";
    case "cash":
      return "Cash (Manual Entry)";
    default:
      return method;
  }
}
