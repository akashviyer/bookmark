export const formatTitle = (title: string) => {
    const minorWords = new Set([
      "a", "an", "and", "as", "at", "but", "by", "for", "if", "in", "nor", "of", "on", "or", "so", "the", "to", "up", "yet"
    ]);
  
    return title
      .toLowerCase()
      .split(" ")
      .map((word, index, words) => {
        // Capitalize first and last word or if it's not in minorWords
        if (index === 0 || index === words.length - 1 || !minorWords.has(word)) {
          return word.charAt(0).toUpperCase() + word.slice(1);
        }
        return word;
      })
      .join(" ");
  };