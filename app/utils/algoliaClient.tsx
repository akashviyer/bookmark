import algoliasearch from 'algoliasearch';

// Load from .env
const appId = process.env.EXPO_PUBLIC_ALGOLIA_APPLICATION_ID!;
const apiKey = process.env.EXPO_PUBLIC_ALGOLIA_SEARCH_KEY!;
const indexName = process.env.EXPO_PUBLIC_ALGOLIA_USERS_INDEX!;

const client = algoliasearch(appId, apiKey);
const usersIndex = client.initIndex(indexName);

export default usersIndex;