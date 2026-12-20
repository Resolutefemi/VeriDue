import type { GeminiScanResult } from "@/db/schema";

interface CampaignExpectation {
  title: string;
  amount: number;
  bankName: string;
  accountNumber: string;
  accountName: string;
  studentName: string;
}

function getGeminiKeys(): string[] {
  const list = (process.env.GEMINI_API_KEYS || "")
    .split(",")
    .map((k) => k.trim())
    .filter(Boolean);
  const single = (process.env.GEMINI_API_KEY || "").trim();
  if (single && !list.includes(single)) list.unshift(single);
  return list;
}

function parseJsonLoose(raw: string): Record<string, unknown> | null {
  const cleaned = raw
    .replace(/^```json\s*/i, "")
    .replace(/^```\s*/i, "")
    .replace(/\s*```$/i, "")
    .trim();
  try {
    return JSON.parse(cleaned) as Record<string, unknown>;
  } catch {
    const start = cleaned.indexOf("{");
    const end = cleaned.lastIndexOf("}");
    if (start >= 0 && end > start) {
      try {
        return JSON.parse(cleaned.slice(start, end + 1)) as Record<
          string,
          unknown
        >;
      } catch {
        return null;
      }
    }
    return null;
  }
}

export async function scanPaymentProofWithGemini(
  imageBytes: Buffer,
  mimeType: string,
  expected: CampaignExpectation
): Promise<GeminiScanResult> {
  const keys = getGeminiKeys();
  const model = process.env.GEMINI_MODEL || "gemini-3-flash-preview";

  if (keys.length === 0) {
    return {
      amountDetected: null,
      currency: "NGN",
      senderName: null,
      recipientName: null,
      recipientAccount: null,
      bankName: null,
      transferReference: null,
      transferDate: null,
      amountMatches: false,
      recipientMatches: false,
      possibleEditSignals: ["GEMINI_API_KEYS not configured"],
      aiVerdict: "NEEDS_REVIEW",
      confidence: 0,
      summary: "AI scan skipped (no Gemini API key configured). Review manually.",
    };
  }

  const prompt = `You are a payment-proof verification assistant for a university dues & handout receipt platform.
Inspect the attached bank transfer receipt/screenshot and compare it against these expected payment details:
- Expected payment purpose: ${expected.title}
- Expected amount (NGN): ${expected.amount}
- Expected recipient bank: ${expected.bankName}
- Expected recipient account number: ${expected.accountNumber}
- Expected recipient account name: ${expected.accountName}
- Student name submitting: ${expected.studentName}

Return ONLY a valid JSON object matching this exact schema (no markdown, no explanation):
{
  "amountDetected": number or null,
  "currency": "NGN" or string or null,
  "senderName": string or null,
  "recipientName": string or null,
  "recipientAccount": string or null,
  "bankName": string or null,
  "transferReference": string or null,
  "transferDate": string or null,
  "amountMatches": boolean,
  "recipientMatches": boolean,
  "possibleEditSignals": string[],
  "aiVerdict": "LIKELY_VALID" | "NEEDS_REVIEW" | "MISMATCH",
  "confidence": number between 0 and 1,
  "summary": "1 concise sentence explaining your verdict"
}

Rules:
- Set aiVerdict to "MISMATCH" if amount is less than expected, payment says failed/pending, image is not a transfer receipt, or recipient account clearly differs.
- Set aiVerdict to "NEEDS_REVIEW" if receipt is blurry, partial, missing reference/account number, or shows suspicious font/alignment inconsistencies.
- Set aiVerdict to "LIKELY_VALID" only if amount >= expected, recipient matches, and status looks successful.`;

  const base64Data = imageBytes.toString("base64");
  const payload = {
    contents: [
      {
        parts: [
          { text: prompt },
          {
            inline_data: {
              mime_type: mimeType || "image/jpeg",
              data: base64Data,
            },
          },
        ],
      },
    ],
    generationConfig: {
      temperature: 0.1,
      responseMimeType: "application/json",
    },
  };

  let lastError = "No working Gemini key responded";
  // Try a shuffled set of ALL available keys across model fallbacks so 429s never block verification
  const modelsToTry = Array.from(
    new Set([model, "gemini-2.5-flash", "gemini-2.0-flash"])
  );
  const shuffledKeys = [...keys].sort(() => Math.random() - 0.5);

  for (const currentModel of modelsToTry) {
    for (const key of shuffledKeys) {
      try {
        const url = `https://generativelanguage.googleapis.com/v1beta/models/${currentModel}:generateContent?key=${encodeURIComponent(
          key
        )}`;
        const res = await fetch(url, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(payload),
          signal: AbortSignal.timeout(20000),
        });

        if (!res.ok) {
          lastError = `Gemini HTTP ${res.status} (${currentModel})`;
          continue;
        }

        const data = (await res.json()) as {
          candidates?: Array<{
            content?: { parts?: Array<{ text?: string }> };
          }>;
        };
        const text =
          data.candidates?.[0]?.content?.parts?.[0]?.text ?? "";
        const parsed = parseJsonLoose(text);
        if (!parsed) {
          lastError = "Gemini returned non-JSON text";
          continue;
        }

        const verdict =
          parsed.aiVerdict === "LIKELY_VALID" ||
          parsed.aiVerdict === "MISMATCH" ||
          parsed.aiVerdict === "NEEDS_REVIEW"
            ? parsed.aiVerdict
            : "NEEDS_REVIEW";

        return {
          amountDetected:
            typeof parsed.amountDetected === "number"
              ? parsed.amountDetected
              : null,
          currency:
            typeof parsed.currency === "string" ? parsed.currency : "NGN",
          senderName:
            typeof parsed.senderName === "string" ? parsed.senderName : null,
          recipientName:
            typeof parsed.recipientName === "string"
              ? parsed.recipientName
              : null,
          recipientAccount:
            typeof parsed.recipientAccount === "string"
              ? parsed.recipientAccount
              : null,
          bankName: typeof parsed.bankName === "string" ? parsed.bankName : null,
          transferReference:
            typeof parsed.transferReference === "string"
              ? parsed.transferReference
              : null,
          transferDate:
            typeof parsed.transferDate === "string" ? parsed.transferDate : null,
          amountMatches: Boolean(parsed.amountMatches),
          recipientMatches: Boolean(parsed.recipientMatches),
          possibleEditSignals: Array.isArray(parsed.possibleEditSignals)
            ? parsed.possibleEditSignals.map(String)
            : [],
          aiVerdict: verdict,
          confidence:
            typeof parsed.confidence === "number"
              ? Math.max(0, Math.min(1, parsed.confidence))
              : 0.5,
          summary:
            typeof parsed.summary === "string"
              ? parsed.summary
              : "Receipt scanned. Please confirm against your bank alert.",
        };
      } catch (err) {
        lastError = err instanceof Error ? err.message : String(err);
      }
    }
  }

  return {
    amountDetected: null,
    currency: "NGN",
    senderName: null,
    recipientName: null,
    recipientAccount: null,
    bankName: null,
    transferReference: null,
    transferDate: null,
    amountMatches: false,
    recipientMatches: false,
    possibleEditSignals: [],
    aiVerdict: "NEEDS_REVIEW",
    confidence: 0,
    summary: `AI scan unavailable (${lastError}). Please verify manually.`,
  };
}
