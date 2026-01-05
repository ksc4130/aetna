import { Injectable } from "@tsed/di";
import { BaseRepository } from "./BaseRepository";
import { eq, sql } from "drizzle-orm";
import * as schema from '../db/schema';
import { MovieWithRatingsAndEnrichment } from "../services/MoviesService";

@Injectable()
export class MovieAnalyticsRepository extends BaseRepository {
    private getSelectFields() {
        return {
            // Movie fields
            movieId: schema.movies.movieId,
            imdbId: schema.movies.imdbId,
            title: schema.movies.title,
            overview: schema.movies.overview,
            productionCompanies: schema.movies.productionCompanies,
            releaseDate: schema.movies.releaseDate,
            budget: schema.movies.budget,
            revenue: schema.movies.revenue,
            runtime: schema.movies.runtime,
            language: schema.movies.language,
            genres: schema.movies.genres,
            status: schema.movies.status,
            // Aggregated ratings
            avgRating: sql<number>`AVG(${schema.ratings.rating})`,
            ratingCount: sql<number>`COUNT(${schema.ratings.rating})`,
            // Enrichment attributes
            sentiment: schema.enrichedAttributes.sentiment,
            budgetTier: schema.enrichedAttributes.budgetTier,
            revenueTier: schema.enrichedAttributes.revenueTier,
            effectivenessScore: schema.enrichedAttributes.effectivenessScore,
            targetAudience: schema.enrichedAttributes.targetAudience
        };
    }

    getMoviesWithFullDetails(movieId: number): MovieWithRatingsAndEnrichment | null {
        const result = this.db
            .select(this.getSelectFields())
            .from(schema.movies)
            .leftJoin(schema.ratings, eq(schema.movies.movieId, schema.ratings.movieId))
            .leftJoin(schema.enrichedAttributes, eq(schema.enrichedAttributes.movieId, schema.movies.movieId))
            .where(eq(schema.movies.movieId, movieId))
            .groupBy(schema.movies.movieId)
            .get();

        if (!result) return null;

        return this.mapToMovieWithRatingsAndEnrichment(result);
    }

    getTopRatedMovies(limit: number = 80): MovieWithRatingsAndEnrichment[] {
        const results = this.db
            .select(this.getSelectFields())
            .from(schema.movies)
            .leftJoin(schema.ratings, eq(schema.movies.movieId, schema.ratings.movieId))
            .leftJoin(schema.enrichedAttributes, eq(schema.enrichedAttributes.movieId, schema.movies.movieId))
            .orderBy(sql`COUNT(${schema.ratings.rating}) DESC`)
            .groupBy(schema.movies.movieId)
            .limit(limit)
            .all();

        return results.map(r => this.mapToMovieWithRatingsAndEnrichment(r));
    }

    getUserRatingsWithMovieDetails(userId: number) {
        return this.db
            .select({
                // Rating fields
                ratingId: schema.ratings.ratingId,
                userId: schema.ratings.userId,
                movieId: schema.ratings.movieId,
                rating: schema.ratings.rating,
                timestamp: schema.ratings.timestamp,
                // Movie fields as nested object
                movie: {
                    movieId: schema.movies.movieId,
                    imdbId: schema.movies.imdbId,
                    title: schema.movies.title,
                    overview: schema.movies.overview,
                    productionCompanies: schema.movies.productionCompanies,
                    releaseDate: schema.movies.releaseDate,
                    budget: schema.movies.budget,
                    revenue: schema.movies.revenue,
                    runtime: schema.movies.runtime,
                    language: schema.movies.language,
                    genres: schema.movies.genres,
                    status: schema.movies.status,
                }
            })
            .from(schema.ratings)
            .leftJoin(schema.movies, eq(schema.ratings.movieId, schema.movies.movieId))
            .where(eq(schema.ratings.userId, userId))
            .all();
    }

    private mapToMovieWithRatingsAndEnrichment(row: any): MovieWithRatingsAndEnrichment {
        return {
            movieId: row.movieId,
            imdbId: row.imdbId || "",
            title: row.title || "Unknown",
            overview: row.overview,
            productionCompanies: row.productionCompanies,
            releaseDate: row.releaseDate,
            budget: row.budget,
            revenue: row.revenue,
            runtime: row.runtime,
            language: row.language,
            genres: row.genres,
            status: row.status,
            avgRating: row.avgRating,
            ratingCount: row.ratingCount ?? 0,
            enrichmentAttributes: {
                sentiment: row.sentiment,
                budgetTier: row.budgetTier,
                revenueTier: row.revenueTier,
                effectivenessScore: row.effectivenessScore,
                targetAudience: row.targetAudience
            }
        };
    }
}