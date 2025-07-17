// utils/fetchUsers.ts
import usersIndex from './algoliaClient';

export const fetchUsers = async (query: string) => {
  try {
    const response = await usersIndex.search(query, {
      hitsPerPage: 10,
    });

    return response.hits;
  } catch (error) {
    console.error("Algolia search error:", error);
    return [];
  }
};
