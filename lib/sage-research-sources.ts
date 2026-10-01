type ResearchSource = { title: string; url?: string };

function getHostname(url?: string) {
  if (!url) return "Reference unavailable";
  try {
    return new URL(url).hostname.replace(/^www\./, "");
  } catch {
    return url;
  }
}

export function extractResearchSources(response: unknown): ResearchSource[] {
  if (!response || typeof response !== "object") return [];
  const choices = (response as { choices?: unknown }).choices;
  if (!Array.isArray(choices)) return [];
  const message = choices[0] && typeof choices[0] === "object" ? (choices[0] as { message?: unknown }).message : null;
  if (!message || typeof message !== "object") return [];
  const tools = (message as { executed_tools?: unknown }).executed_tools;
  if (!Array.isArray(tools)) return [];

  const sources: ResearchSource[] = [];
  const seen = new Set<string>();

  for (const tool of tools) {
    if (!tool || typeof tool !== "object") continue;
    const browserResults = (tool as { browser_results?: unknown }).browser_results;
    if (Array.isArray(browserResults)) {
      for (const result of browserResults) {
        const url = result && typeof result === "object" ? (result as { url?: unknown }).url : null;
        if (typeof url !== "string" || !/^https?:\/\//i.test(url) || seen.has(url)) continue;
        seen.add(url);
        sources.push({ title: getHostname(url), url });
        if (sources.length >= 5) return sources;
      }
    }
    const searchResults = (tool as { search_results?: unknown }).search_results;
    const results = searchResults && typeof searchResults === "object" ? (searchResults as { results?: unknown }).results : null;
    if (!Array.isArray(results)) continue;

    for (const result of results) {
      if (!result || typeof result !== "object") continue;
      const title = (result as { title?: unknown }).title;
      const url = (result as { url?: unknown }).url;
      if (typeof title !== "string" || typeof url !== "string" || seen.has(url)) continue;
      seen.add(url);
      sources.push({ title, url });
      if (sources.length >= 5) return sources;
    }
  }

  return sources;
}

export function extractMarkdownSources(text: string): ResearchSource[] {
  const sources: ResearchSource[] = [];
  const seen = new Set<string>();
  const linkPattern = /\[([^\]]+)\]\((https?:\/\/[^)\s]+)\)/g;

  for (const match of text.matchAll(linkPattern)) {
    const title = match[1]?.trim();
    const url = match[2]?.trim();
    if (!title || !url || seen.has(url)) continue;
    seen.add(url);
    sources.push({ title, url });
    if (sources.length >= 5) break;
  }

  return sources;
}

function normalizeResearchMarkdown(text: string) {
  let normalized = text
    .replace(/^(\s*#{1,6})\s*Short\s*answer\b/gim, "$1 Short answer")
    .replace(/^(\s*#{1,6})\s*Shortanswer\b/gim, "$1 Short answer")
    .replace(/^(\s*#{1,6})\s*Keypoints\b/gim, "$1 Key points")
    .replace(/^(\s*#{1,6})\s*Workedexample\b/gim, "$1 Worked example")
    .replace(/^(\s*#{1,6})\s*Commonmistakes\b/gim, "$1 Common mistakes")
    .replace(/^(\s*#{1,6})\s*Nextsteps\b/gim, "$1 Next steps");

  normalized = normalized.replace(
    /(^|\n)(##\s+Short answer)\s*[:\-]\s*(\S[^\n]*)/i,
    (_match, prefix: string, heading: string, answer: string) => `${prefix}${heading}\n\n**Bottom line:** ${answer.trim()}`,
  );

  normalized = normalized.replace(
    /(^|\n)(##\s+Short answer)\s*\n+([A-Za-z][A-Za-z\s]{2,32}):\s*([^\n]+)/i,
    (_match, prefix: string, heading: string, label: string, answer: string) =>
      `${prefix}${heading}\n\n**${label.trim()}:** ${answer.trim()}`,
  );

  normalized = normalized.replace(
    /(^|\n)(##\s+Short answer)\s*\n+(?!\*\*|[-*+]\s|\d+[.)]\s|##\s+)([\s\S]*?)(?=\n##\s+|$)/i,
    (_match, prefix: string, heading: string, body: string) => {
      const trimmed = body.trim();
      if (!trimmed || trimmed.startsWith("**")) return `${prefix}${heading}\n\n${trimmed}`;
      return `${prefix}${heading}\n\n**Bottom line:** ${trimmed}`;
    },
  );

  return normalized;
}

export function appendCompactSources(text: string, sources: ResearchSource[]) {
  const normalizedText = normalizeResearchMarkdown(text)
    .replace(/(^|\n)##\s+Sources[\s\S]*?(?=\n##\s+|\s*$)/i, "")
    .replace(/(^|\n)##\s+References[\s\S]*?(?=\n##\s+|\s*$)/i, "")
    .trim();

  if (sources.length === 0) return normalizedText;
  const referenceLines = [
    "",
    "## References",
    "",
    ...sources.map((source) =>
      source.url
        ? `- [${source.title}](${source.url}) - ${getHostname(source.url)}`
        : `- ${source.title} - ${getHostname(source.url)}`,
    ),
  ];

  if (/(^|\n)##\s+Confidence/i.test(normalizedText)) {
    return normalizedText.replace(/(\n##\s+Confidence)/i, `${referenceLines.join("\n")}\n$1`);
  }

  return [
    normalizedText,
    ...referenceLines,
    "",
    "## Confidence",
    "",
    `Based on ${sources.length} web source${sources.length === 1 ? "" : "s"}. Updated just now.`,
  ].join("\n");
}

