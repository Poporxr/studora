const DEFAULT_HIVE_V3_BASE_URL = "https://api.thehive.ai/api/v3";
const DEFAULT_HIVE_VISUAL_MODEL = "hive/visual-moderation";
const DEFAULT_HIVE_TEXT_MODEL = "hive/text-moderation";

export type HiveSubmissionKind = "text" | "visual";

export type HiveSubmitResult = {
  ok: boolean;
  endpoint: string;
  model: string;
  response?: unknown;
  taskId?: string;
  error?: string;
};

function getSecretKey() {
  return process.env.HIVE_V3_SECRET_KEY ?? process.env.HIVE_SECRET_KEY ?? process.env.HIVE_API_KEY;
}

function getBaseUrl() {
  return (process.env.HIVE_V3_BASE_URL ?? DEFAULT_HIVE_V3_BASE_URL).replace(/\/$/, "");
}

function getModel(kind: HiveSubmissionKind) {
  return kind === "text"
    ? process.env.HIVE_TEXT_MODEL ?? DEFAULT_HIVE_TEXT_MODEL
    : process.env.HIVE_VISUAL_MODEL ?? DEFAULT_HIVE_VISUAL_MODEL;
}

function getEndpoint(kind: HiveSubmissionKind) {
  return `${getBaseUrl()}/${getModel(kind).replace(/^\//, "")}`;
}

function getTaskId(response: unknown) {
  if (!response || typeof response !== "object") return undefined;
  const record = response as Record<string, unknown>;
  const candidate = record.task_id ?? record.id ?? record.taskId;
  return typeof candidate === "string" || typeof candidate === "number" ? String(candidate) : undefined;
}

async function postHiveV3(kind: HiveSubmissionKind, input: Record<string, string>) {
  const secretKey = getSecretKey();
  const endpoint = getEndpoint(kind);
  const model = getModel(kind);

  if (!secretKey) {
    return {
      endpoint,
      error: "HIVE_V3_SECRET_KEY is not configured.",
      model,
      ok: false,
    } satisfies HiveSubmitResult;
  }

  const response = await fetch(endpoint, {
    body: JSON.stringify({
      input: [input],
      processing_mode: "sync_with_fallback",
    }),
    headers: {
      Accept: "application/json",
      Authorization: `Bearer ${secretKey}`,
      "Content-Type": "application/json",
    },
    method: "POST",
  });

  const payload = await response.json().catch(() => null);

  return {
    endpoint,
    error: response.ok ? undefined : `Hive request failed with ${response.status}.`,
    model,
    ok: response.ok,
    response: payload,
    taskId: getTaskId(payload),
  } satisfies HiveSubmitResult;
}

export async function submitHiveTextSync(text: string) {
  return postHiveV3("text", { text: text.slice(0, 1024) });
}

export async function submitHiveVisualSync(url: string) {
  return postHiveV3("visual", { media_url: url });
}

