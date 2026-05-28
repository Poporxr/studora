import { PrismaClient } from "../app/generated/prisma/client"; 
import { PrismaPg } from "@prisma/adapter-pg"; 
const globalForPrisma = global as unknown as {
  prisma: PrismaClient | undefined; 
}; 
const adapter = new PrismaPg({
  connectionString: process.env.DATABASE_URL, 
}); 
function hasCurrentPrismaDelegates(
  client: PrismaClient | undefined,
): client is PrismaClient {
  return Boolean(
    client &&
      "postBookmark" in client &&
      "resourceReport" in client &&
      "adminMessage" in client,
  );
}

const prisma =
  hasCurrentPrismaDelegates(globalForPrisma.prisma)
    ? globalForPrisma.prisma
    : new PrismaClient({
        adapter, 
      }); 
if (process.env.NODE_ENV !== "production") globalForPrisma.prisma = prisma; 
export default prisma; 
