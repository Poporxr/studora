const allowedPdfUrls = new Set([
  "https://www.orimi.com/pdf-test.pdf",
  "https://www.rd.usda.gov/sites/default/files/pdf-sample_0.pdf",
  "https://ontheline.trincoll.edu/images/bookdown/sample-local-pdf.pdf",
  "https://pdfobject.com/pdf/sample.pdf",
]);

export async function GET(request: Request) {
  const requestUrl = new URL(request.url);
  const targetUrl = requestUrl.searchParams.get("url");
  const download = requestUrl.searchParams.get("download") === "1";

  if (!targetUrl || !allowedPdfUrls.has(targetUrl)) {
    return new Response("PDF URL is not allowed.", { status: 400 });
  }

  const response = await fetch(targetUrl, { cache: "no-store" });

  if (!response.ok || !response.body) {
    return new Response("Unable to fetch PDF.", { status: 502 });
  }

  const fileName = targetUrl.split("/").pop() || "submission-preview.pdf";

  return new Response(response.body, {
    headers: {
      "Content-Disposition": `${download ? "attachment" : "inline"}; filename="${fileName}"`,
      "Content-Type": response.headers.get("content-type") || "application/pdf",
      "X-Content-Type-Options": "nosniff",
    },
  });
}
