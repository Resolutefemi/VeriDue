import {
  S3Client,
  PutObjectCommand,
  GetObjectCommand,
} from "@aws-sdk/client-s3";

function getR2Client() {
  const accountId = process.env.R2_ACCOUNT_ID;
  const accessKeyId = process.env.R2_ACCESS_KEY_ID;
  const secretAccessKey = process.env.R2_SECRET_ACCESS_KEY;

  if (!accountId || !accessKeyId || !secretAccessKey) {
    throw new Error("Cloudflare R2 credentials are not configured.");
  }

  return new S3Client({
    region: "auto",
    endpoint: `https://${accountId}.r2.cloudflarestorage.com`,
    credentials: {
      accessKeyId,
      secretAccessKey,
    },
  });
}

export function getR2Bucket() {
  return process.env.R2_BUCKET || "renance";
}

export function getR2Prefix() {
  const raw = process.env.R2_PREFIX || "deptage/";
  return raw.endsWith("/") ? raw : `${raw}/`;
}

export async function uploadToR2(
  relativeKey: string,
  body: Buffer,
  contentType: string
): Promise<string> {
  const client = getR2Client();
  const fullKey = `${getR2Prefix()}${relativeKey.replace(/^\/+/, "")}`;

  await client.send(
    new PutObjectCommand({
      Bucket: getR2Bucket(),
      Key: fullKey,
      Body: body,
      ContentType: contentType,
      CacheControl: "public, max-age=31536000, immutable",
    })
  );

  return relativeKey.replace(/^\/+/, "");
}

export async function getFromR2(relativeKey: string): Promise<{
  bytes: Uint8Array;
  contentType: string;
} | null> {
  const client = getR2Client();
  const cleanKey = relativeKey.replace(/^\/+/, "");
  if (cleanKey.includes("..")) return null;
  const fullKey = `${getR2Prefix()}${cleanKey}`;

  try {
    const res = await client.send(
      new GetObjectCommand({
        Bucket: getR2Bucket(),
        Key: fullKey,
      })
    );
    if (!res.Body) return null;
    const bytes = await res.Body.transformToByteArray();
    return {
      bytes,
      contentType: res.ContentType || "application/octet-stream",
    };
  } catch {
    return null;
  }
}

export function assetUrl(relativeKey: string | null | undefined): string | null {
  if (!relativeKey) return null;
  return `/api/assets/${relativeKey.replace(/^\/+/, "")}`;
}
