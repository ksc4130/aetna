import { Injectable, ProviderScope } from "@tsed/di";
import Database from "better-sqlite3";
import { BetterSQLite3Database, drizzle } from "drizzle-orm/better-sqlite3";
import path from "path";
import * as sqliteVec from 'sqlite-vec';
import * as schema from '../schema';

@Injectable({
    scope: ProviderScope.SINGLETON
})
export class DatabaseConnectionManager {
    private readonly DB_PATH = path.resolve(__dirname, '../../../../db/movies.db');
    private dbConnection: Database.Database | null = null;
    private dbInstance: BetterSQLite3Database<typeof schema> | null = null;

    getRawConnection(): Database.Database {
        if (!this.dbConnection) {
            this.dbConnection = new Database(this.DB_PATH);
            sqliteVec.load(this.dbConnection);
        }
        return this.dbConnection;
    }

    getDrizzleInstance(): BetterSQLite3Database<typeof schema> {
        if (!this.dbInstance) {
            this.getRawConnection();
            this.dbInstance = drizzle(this.dbConnection!, { schema });
        }
        return this.dbInstance;
    }

    closeConnections(): void {
        if (this.dbConnection) {
            this.dbConnection.close();
            this.dbConnection = null;
            this.dbInstance = null;
        }
    }
}