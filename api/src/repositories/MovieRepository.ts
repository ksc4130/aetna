import { Injectable } from "@tsed/di";
import { BaseRepository } from "./BaseRepository";
import * as schema from '../db/schema';
import { eq, inArray } from "drizzle-orm";

@Injectable()
export class MovieRepository extends BaseRepository {
    findById(movieId: number) {
        return this.db.select()
            .from(schema.movies)
            .where(eq(schema.movies.movieId, movieId))
            .get()
    }

    findByIds(movieIds: number[]) {
        if (movieIds.length === 0) return [];

        return this.db.select()
            .from(schema.movies)
            .where(inArray(schema.movies.movieId, movieIds))
            .all();
    }

    findAll(limit?: number) {
        const query = this.db.select()
            .from(schema.movies);

        if (limit) {
            query.limit(limit);
        }

        return query.all()
    }
}