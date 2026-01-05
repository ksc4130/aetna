import { Inject, Injectable } from "@tsed/di";
import { MovieRepository } from "../repositories/MovieRepository";
import { OpenAiService } from "./OpenAiService";
import { EMBEDDING_MODEL } from "../config";
import { EnrichedAttributeRepository } from "../repositories/EnrichedAttributeRepository";
import { MovieAnalyticsRepository } from "../repositories/MovieAnalyticsRepository";
import { DatabaseConnectionManager } from "../db/connection/DatabaseConnectionManager";
import { EmbeddingService } from "./EmbeddingService";

export interface MovieWithRatingsAndEnrichment {
    movieId: number;
    imdbId: string;
    title: string;
    overview: string | null;
    productionCompanies: string | null;
    releaseDate: string | null;
    budget: number | null;
    revenue: number | null;
    runtime: number | null;
    language: string | null;
    genres: string | null;
    status: string | null;
    avgRating: number | null;
    ratingCount: number;
    enrichmentAttributes?: {
        sentiment: string | null,
        budgetTier: string | null,
        revenueTier: string | null,
        effectivenessScore: number | null,
        targetAudience: string | null
    }
}

@Injectable()
export class MoviesService {

    @Inject()
    private movieRepository!: MovieRepository;

    @Inject()
    private enrichedAttributeRepository!: EnrichedAttributeRepository;

    @Inject()
    private movieAnalyticsRepository!: MovieAnalyticsRepository;

    @Inject()
    private connectionManager!: DatabaseConnectionManager;

    @Inject()
    private openAiService!: OpenAiService;

    @Inject()
    private embeddingService!: EmbeddingService;

    async embed(text: string): Promise<number[]> {
        const response = await this.openAiService.getOpenAIClient().embeddings.create({
            model: EMBEDDING_MODEL,
            input: text,
        });
        return response.data[0].embedding;
    }

    async searchSimilar(
        query: string,
        limit: number = 50
    ): Promise<{ results: { movieId: number; score: number }[]; enhancedQuery: string }> {
        const count = this.embeddingService.getEmbeddingCount();
        if (count === 0) return { results: [], enhancedQuery: query };

        // Enhance query for better semantic matching
        const enhancedQuery = await this.openAiService.enhanceSearchQuery(query);
        const queryVector = await this.embed(enhancedQuery);
        const dbResults = this.connectionManager.getRawConnection()
            .prepare(`
      SELECT movie_id, distance
      FROM movie_vectors
      WHERE embedding MATCH ? AND k = ?
    `)
            .all(this.embeddingService.toBlob(queryVector), limit) as { movie_id: number; distance: number }[];

        return {
            results: dbResults.map(r => ({
                movieId: r.movie_id,
                score: 1 - r.distance / 2
            })),
            enhancedQuery
        };
    }

    getMoviesByIds(movieIds: number[]) {
        return this.movieRepository.findByIds(movieIds);
    }

    getEnrichedAttributeByMovieId(movieId: number) {
        return this.enrichedAttributeRepository.findByMovieId(movieId);
    }

    saveEnrichedAttribute(
        movieId: number,
        attributes: {
            sentiment: string;
            budgetTier: string;
            revenueTier: string;
            effectivenessScore: number;
            targetAudience: string;
        }
    ): void {
        this.enrichedAttributeRepository.upsert(movieId, attributes);
    }

    getSampleMoviesWithRatings(
        limit: number = 80
    ): MovieWithRatingsAndEnrichment[] {
        return this.movieAnalyticsRepository.getTopRatedMovies(limit);
    }

    getMovieWithRatingsAndEnrichment(movieId: number): MovieWithRatingsAndEnrichment | null {
        return this.movieAnalyticsRepository.getMoviesWithFullDetails(movieId);
    }

}