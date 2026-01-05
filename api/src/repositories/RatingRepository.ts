import { Injectable } from "@tsed/di";
import { BaseRepository } from "./BaseRepository";
import { eq, sql } from "drizzle-orm";
import * as schema from '../db/schema';

@Injectable()
export class RatingRepository extends BaseRepository {
    findByUserId(userId: number) {
        return this.db.select()
            .from(schema.ratings)
            .where(eq(schema.ratings.userId, userId))
            .all();
    }

    findDistinctUserIds(): number[] {
        const result = this.db
            .selectDistinct({userId: schema.ratings.userId})
            .from(schema.ratings)
            .all();

        return result.map(r => r.userId);
    }

    getAverageRatingForMovie(movieId: number) {
        const result = this.db
            .select({
                avgRating: sql<number>`AVG(${schema.ratings.rating})`,
                ratingCount: sql<number>`COUNT(${schema.ratings.rating})`
            })
            .from(schema.ratings)
            .where(eq(schema.ratings.movieId, movieId))
            .get();

        return {
            avgRating: result?.avgRating ?? null,
            ratingCount: result?.ratingCount ?? 0
        };
    }
}