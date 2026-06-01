import { config } from "dotenv";

config({ path: ".env" });
config({ path: ".env.local", override: true });

async function main() {
  const { dispatchDueAdminMessages } = await import(
    "../lib/admin-message-dispatcher"
  );
  const { default: prisma } = await import("../lib/prisma");
  const result = await dispatchDueAdminMessages({
    messageLimit: Number(process.env.ADMIN_MESSAGE_DISPATCH_LIMIT ?? 5),
    recipientBatchSize: Number(
      process.env.ADMIN_MESSAGE_RECIPIENT_BATCH_SIZE ?? 100,
    ),
  });

  console.log(JSON.stringify(result, null, 2));
  await prisma.$disconnect();
}

main().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
