import { BetterSQLite3Database } from "drizzle-orm/better-sqlite3";
import { DatabaseConnectionManager } from "../db/connection/DatabaseConnectionManager";
import * as schema from '../db/schema';
import Database from "better-sqlite3";
import { Inject } from "@tsed/di";

export abstract class BaseRepository {
    @Inject()
    protected connectionManager!: DatabaseConnectionManager;

    protected get db(): BetterSQLite3Database<typeof schema> {
        return this.connectionManager.getDrizzleInstance();
    }

    protected get rawDb(): Database.Database {
        return this.connectionManager.getRawConnection();
    }
}