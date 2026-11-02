import { unified } from "unified";
import remarkParse from "remark-parse";
import remarkGfm from "remark-gfm";
import remarkRehype from "remark-rehype";
import rehypeSanitize from "rehype-sanitize";
import { toHtml } from "hast-util-to-html";

// Raw HTML is never enabled. Sanitization also strips unsafe link protocols.
const markdown = unified().use(remarkParse).use(remarkGfm).use(remarkRehype).use(rehypeSanitize);

export function renderAdminMessageMarkdown(body: string) {
  return toHtml(markdown.runSync(markdown.parse(body)));
}
