import type { Prisma } from "@/generated/prisma/client";

/** The Prisma client, or a transaction handle: repositories accept either. */
export type DbClient = Prisma.TransactionClient;
