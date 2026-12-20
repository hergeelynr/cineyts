const API_BASE = "https://movies-api.accel.li/api/v2/";
const MovieAPI = {
  async list(params = {}) {
    const url = new URL("list_movies.json", API_BASE);
    url.searchParams.set("limit", params.limit || 20);
    url.searchParams.set("page", params.page || 1);
    url.searchParams.set("sort_by", params.sort_by || "year");
    if (params.query_term) url.searchParams.set("query_term", params.query_term);
    if (params.genre) url.searchParams.set("genre", params.genre);
    if (params.minimum_rating) url.searchParams.set("minimum_rating", params.minimum_rating);
    const response = await fetch(url);
    if (!response.ok) throw new Error(`Movie API returned ${response.status}`);
    const data = await response.json();
    return data.data || { movies: [], movie_count: 0 };
  },
  async details(id) {
    const url = new URL("movie_details.json", API_BASE);
    url.searchParams.set("movie_id", id);
    url.searchParams.set("with_images", "true");
    url.searchParams.set("with_cast", "true");
    const response = await fetch(url);
    if (!response.ok) throw new Error("Could not load movie details");
    return (await response.json()).data?.movie;
  }
};