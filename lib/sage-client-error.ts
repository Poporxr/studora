export type SageClientError = { message: string; title: string; showPlans: boolean };
export function sageClientError(message: string, status?: number): SageClientError {
  if (message.includes("Research searches the internet")) return { message, title: "Choose how Sage should answer", showPlans: false };
  if (status === 401) return { message: "Your session has expired. Sign in again to continue.", title: "Sign in required", showPlans: false };
  if (/daily.*limit/i.test(message)) return { message, title: "Daily message limit reached", showPlans: true };
  if (/monthly.*credits|credits.*finished/i.test(message)) return { message, title: "Monthly credits used", showPlans: true };
  if (status === 402 || /paid plans?|upgrade|subscription required|pro required/i.test(message)) return { message, title: "Paid plan required", showPlans: true };
  return { message, title: status === 429 ? "Please wait a moment" : "Sage couldn't continue", showPlans: false };
}
export async function readSageError(response: Response) {
  const body = await response.json().catch(() => null);
  return sageClientError(typeof body?.error === "string" ? body.error : "Couldn't complete this request. Please try again.", response.status);
}
