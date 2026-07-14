import "dotenv/config";

import prisma from "../lib/prisma";
import { processDocumentEmbeddings } from "../lib/embeddings-service";

async function main() {
  const rows = await prisma.$queryRaw<Array<{ uploadedDocumentId: string }>>`
    SELECT DISTINCT "uploadedDocumentId"
    FROM "UploadedDocumentChunk"
    WHERE embedding IS NULL
  `;

  console.info(`Backfilling embeddings for ${rows.length} document(s)...`);

  let succeeded = 0;
  let failed = 0;

  for (const [index, row] of rows.entries()) {
    try {
      await processDocumentEmbeddings(row.uploadedDocumentId);
      succeeded += 1;
      console.info(`[${index + 1}/${rows.length}] embedded ${row.uploadedDocumentId}`);
    } catch (error) {
      failed += 1;
      console.error(`[${index + 1}/${rows.length}] failed ${row.uploadedDocumentId}`, error);
    }
  }

  console.info(`Done. ${succeeded} succeeded, ${failed} failed.`);
}

main()
  .catch((error) => {
    console.error(error);
    process.exitCode = 1;
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
