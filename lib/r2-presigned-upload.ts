import { createHash, createHmac, randomUUID } from "crypto";

function hmac(key: Buffer | string, value: string) {
  return createHmac("sha256", key).update(value).digest();
}

function hmacHex(key: Buffer | string, value: string) {
  return createHmac("sha256", key).update(value).digest("hex");
}

function sha256Hex(value: string) {
  return createHash("sha256").update(value).digest("hex");
}

function encodePathSegment(value: string) {
  return encodeURIComponent(value).replace(/[!'()*]/g, (character) =>
    `%${character.charCodeAt(0).toString(16).toUpperCase()}`,
  );
}

function getSigningKey({
  date,
  region,
  secretAccessKey,
}: {
  date: string;
  region: string;
  secretAccessKey: string;
}) {
  const dateKey = hmac(`AWS4${secretAccessKey}`, date);
  const dateRegionKey = hmac(dateKey, region);
  const dateRegionServiceKey = hmac(dateRegionKey, "s3");

  return hmac(dateRegionServiceKey, "aws4_request");
}

function toAmzDate(date: Date) {
  return date.toISOString().replace(/[:-]|\.\d{3}/g, "");
}

export function getR2BucketName() {
  return process.env.R2_BUCKET_NAME ?? process.env.S3_BUCKET_NAME;
}

export function getR2PublicUrl(fileKey: string) {
  const baseUrl = process.env.R2_PUBLIC_BASE_URL ?? process.env.S3_PUBLIC_BASE_URL;

  if (!baseUrl) {
    return null;
  }

  return `${baseUrl.replace(/\/$/, "")}/${fileKey}`;
}

export function sanitizeUploadFileName(fileName: string) {
  return (
    fileName
      .trim()
      .replace(/[/\\?%*:|"<>]/g, "-")
      .replace(/\s+/g, " ")
      .slice(0, 160) || "resource-file"
  );
}

export function createResourceSubmissionFileKey({
  fileName,
  userId,
}: {
  fileName: string;
  userId: string;
}) {
  return `resource-submissions/${userId}/${randomUUID()}-${sanitizeUploadFileName(
    fileName,
  )}`;
}

export function createTemporaryPdfFileKey({
  fileName,
  userId,
}: {
  fileName: string;
  userId: string;
}) {
  return `temporary-pdf-uploads/${userId}/${randomUUID()}-${sanitizeUploadFileName(
    fileName,
  )}`;
}

/** Server-side upload of bytes we already have in memory (e.g. a generated
 * thumbnail) -- reuses the same presigned-PUT signing as client uploads
 * instead of adding an S3 SDK dependency. */
export async function uploadBufferToR2({
  bucketName,
  buffer,
  contentType,
  fileKey,
}: {
  bucketName: string;
  buffer: Buffer;
  contentType: string;
  fileKey: string;
}): Promise<void> {
  const uploadUrl = createPresignedR2PutUrl({ bucketName, contentType, fileKey });
  const response = await fetch(uploadUrl, {
    body: new Uint8Array(buffer),
    headers: { "Content-Type": contentType },
    method: "PUT",
  });

  if (!response.ok) {
    throw new Error(`Failed to upload to R2: ${response.status}`);
  }
}

export function createPresignedR2PutUrl({
  bucketName,
  contentType,
  expiresInSeconds = 900,
  fileKey,
}: {
  bucketName: string;
  contentType: string;
  expiresInSeconds?: number;
  fileKey: string;
}) {
  const accessKeyId = process.env.R2_ACCESS_KEY_ID;
  const secretAccessKey = process.env.R2_SECRET_ACCESS_KEY;
  const endpoint = process.env.S3_API_ENDPOINT_URL;

  if (!accessKeyId || !secretAccessKey || !endpoint) {
    throw new Error("R2 upload credentials are not configured.");
  }

  const now = new Date();
  const amzDate = toAmzDate(now);
  const date = amzDate.slice(0, 8);
  const region = process.env.R2_REGION ?? "auto";
  const credentialScope = `${date}/${region}/s3/aws4_request`;
  const endpointUrl = new URL(endpoint);
  const encodedKey = fileKey.split("/").map(encodePathSegment).join("/");
  const canonicalUri = `/${encodePathSegment(bucketName)}/${encodedKey}`;
  const signedHeaders = "content-type;host";
  const credential = `${accessKeyId}/${credentialScope}`;
  const params = new URLSearchParams({
    "X-Amz-Algorithm": "AWS4-HMAC-SHA256",
    "X-Amz-Credential": credential,
    "X-Amz-Date": amzDate,
    "X-Amz-Expires": String(expiresInSeconds),
    "X-Amz-SignedHeaders": signedHeaders,
  });
  const canonicalQuery = Array.from(params.entries())
    .sort(([left], [right]) => left.localeCompare(right))
    .map(
      ([key, value]) =>
        `${encodeURIComponent(key)}=${encodeURIComponent(value)}`,
    )
    .join("&");
  const canonicalHeaders = `content-type:${contentType}\nhost:${endpointUrl.host}\n`;
  const canonicalRequest = [
    "PUT",
    canonicalUri,
    canonicalQuery,
    canonicalHeaders,
    signedHeaders,
    "UNSIGNED-PAYLOAD",
  ].join("\n");
  const stringToSign = [
    "AWS4-HMAC-SHA256",
    amzDate,
    credentialScope,
    sha256Hex(canonicalRequest),
  ].join("\n");
  const signature = hmacHex(
    getSigningKey({ date, region, secretAccessKey }),
    stringToSign,
  );

  params.set("X-Amz-Signature", signature);

  return `${endpointUrl.origin}${canonicalUri}?${params.toString()}`;
}

function createPresignedR2Url({
  bucketName,
  expiresInSeconds = 900,
  fileKey,
  method,
}: {
  bucketName: string;
  expiresInSeconds?: number;
  fileKey: string;
  method: "DELETE" | "GET";
}) {
  const accessKeyId = process.env.R2_ACCESS_KEY_ID;
  const secretAccessKey = process.env.R2_SECRET_ACCESS_KEY;
  const endpoint = process.env.S3_API_ENDPOINT_URL;

  if (!accessKeyId || !secretAccessKey || !endpoint) {
    throw new Error("R2 credentials are not configured.");
  }

  const now = new Date();
  const amzDate = toAmzDate(now);
  const date = amzDate.slice(0, 8);
  const region = process.env.R2_REGION ?? "auto";
  const credentialScope = `${date}/${region}/s3/aws4_request`;
  const endpointUrl = new URL(endpoint);
  const encodedKey = fileKey.split("/").map(encodePathSegment).join("/");
  const canonicalUri = `/${encodePathSegment(bucketName)}/${encodedKey}`;
  const signedHeaders = "host";
  const credential = `${accessKeyId}/${credentialScope}`;
  const params = new URLSearchParams({
    "X-Amz-Algorithm": "AWS4-HMAC-SHA256",
    "X-Amz-Credential": credential,
    "X-Amz-Date": amzDate,
    "X-Amz-Expires": String(expiresInSeconds),
    "X-Amz-SignedHeaders": signedHeaders,
  });
  const canonicalQuery = Array.from(params.entries())
    .sort(([left], [right]) => left.localeCompare(right))
    .map(
      ([key, value]) =>
        `${encodeURIComponent(key)}=${encodeURIComponent(value)}`,
    )
    .join("&");
  const canonicalHeaders = `host:${endpointUrl.host}\n`;
  const canonicalRequest = [
    method,
    canonicalUri,
    canonicalQuery,
    canonicalHeaders,
    signedHeaders,
    "UNSIGNED-PAYLOAD",
  ].join("\n");
  const stringToSign = [
    "AWS4-HMAC-SHA256",
    amzDate,
    credentialScope,
    sha256Hex(canonicalRequest),
  ].join("\n");
  const signature = hmacHex(
    getSigningKey({ date, region, secretAccessKey }),
    stringToSign,
  );

  params.set("X-Amz-Signature", signature);

  return `${endpointUrl.origin}${canonicalUri}?${params.toString()}`;
}

export function createPresignedR2DeleteUrl({
  bucketName,
  expiresInSeconds = 900,
  fileKey,
}: {
  bucketName: string;
  expiresInSeconds?: number;
  fileKey: string;
}) {
  return createPresignedR2Url({ bucketName, expiresInSeconds, fileKey, method: "DELETE" });
}

export function createPresignedR2GetUrl({
  bucketName,
  expiresInSeconds = 900,
  fileKey,
}: {
  bucketName: string;
  expiresInSeconds?: number;
  fileKey: string;
}) {
  return createPresignedR2Url({ bucketName, expiresInSeconds, fileKey, method: "GET" });
}
