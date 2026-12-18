import { db } from "@/lib/db";
import type { DbClient } from "./client";
import { contentRepository } from "./contentRepository";
import { gamificationRepository } from "./gamificationRepository";
import { progressRepository } from "./progressRepository";
import { statsRepository } from "./statsRepository";
import { userRepository } from "./userRepository";

// Layer 3: the only folder allowed to import the database client
// (enforced by no-restricted-imports in eslint.config.mjs).

export function createRepositories(client: DbClient) {
  return {
    content: contentRepository(client),
    progress: progressRepository(client),
    gamification: gamificationRepository(client),
    users: userRepository(client),
    stats: statsRepository(client),
  };
}

export type Repositories = ReturnType<typeof createRepositories>;

/** Repositories on the shared connection pool (no transaction). */
export const repositories: Repositories = createRepositories(db);

/**
 * Runs `work` in one database transaction: every write made through the
 * repositories it receives is committed together, or rolled back together
 * if anything throws.
 */
export type UnitOfWork = <T>(work: (repos: Repositories) => Promise<T>) => Promise<T>;

export const inTransaction: UnitOfWork = (work) => db.$transaction((tx) => work(createRepositories(tx)));
