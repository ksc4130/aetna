import { Injectable } from "@tsed/di";
import { BaseRepository } from "./BaseRepository";
import { eq, sql } from "drizzle-orm";
import * as schema from '../db/schema';

@Injectable()
export class EnrichedAttributeRepository extends BaseRepository {
    findByMovieId(movieId: number) {
        return this.db.select()
            .from(schema.enrichedAttributes)
            .where(eq(schema.enrichedAttributes.movieId, movieId))
            .get();
    }

    upsert (movieId: number, attributes: {
        sentiment: string;
        budgetTier: string;
        revenueTier: string;
        effectivenessScore: number;
        targetAudience: string;
    }) {
        return this.db.insert(schema.enrichedAttributes)
            .values({
                movieId,
                ...attributes,
                enrichedAt: Date.now()
            })
            .onConflictDoUpdate({
                target: schema.enrichedAttributes.movieId,
                set: {
                    ...attributes,
                    enrichedAt: Date.now()
                }
            })
            .run();
    }

    initTable() {
    this.db.run(sql`
      CREATE TABLE IF NOT EXISTS enriched_attributes (
        movieId INTEGER PRIMARY KEY REFERENCES movies(movieId),
        sentiment TEXT,
        budgetTier TEXT,
        revenueTier TEXT,
        effectivenessScore REAL,
        targetAudience TEXT,
        enrichedAt INTEGER
      )
    `);
  }
}
