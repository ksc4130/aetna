import Database from "better-sqlite3";
import path from "path";

function inspect(dbPath: string) {
    const resolvedPath = path.resolve(__dirname, dbPath);
    const db = new Database(resolvedPath);

    console.log(`Connected to ${resolvedPath}`);

    const tables = db.prepare("SELECT name FROM sqlite_master WHERE type='table'").all() as { name: string }[];
    console.log('\nTables:');
    console.table(tables);
    console.log('\n');

    for (const t of tables) {
        const tableName = t.name;

        if (tableName.startsWith('vec_')) {
            // skipping sqlite-vec tables
            continue;
        }

        const schema = db.prepare(`PRAGMA table_info(${tableName})`).all();
        console.log(`Schema for ${tableName}`);
        console.table(schema);

        const rowCount = db.prepare(`SELECT count(*) as total FROM ${tableName}`).get() as { total: number };
        console.log(`\n row count for ${tableName}: ${rowCount.total}`);

        const rows = db.prepare(`SELECT * FROM ${tableName} LIMIT 20`).all();
        console.log(`\nfirst 20 rows in ${tableName}`);
        console.table(rows);
    }

    db.close();
}

inspect('../db/movies.db');
