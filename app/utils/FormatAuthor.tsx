export function formatAuthors(authors: string | string[]) {
    if (!authors) return "";
    
    // Split the string into an array and trim each entr
    const authorsArray = typeof authors === 'string' ? authors.split(",").map(author => author.trim()).filter(Boolean) : authors;
    
    // Normalize each author to remove consecutive repeated words
    const normalizedAuthors = authorsArray.map(author => {
      const words = author.split(/\s+/);
      return words.filter((word, index) => index === 0 || word !== words[index - 1]).join(" ");
    });
    
    // Remove duplicates using a Set
    const uniqueAuthors = [...new Set(normalizedAuthors)];
    
    // Join into a single string and prepend "by "
    const authorsJoined = uniqueAuthors.join(", ");
    return authorsJoined ? `by ${authorsJoined}` : "";
  }
  