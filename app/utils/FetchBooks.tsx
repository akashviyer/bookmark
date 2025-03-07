import validGenres from "../constants/genres";
import { Book } from "@/app/assets/types";
import { formatTitle } from "./FormatTitle";

export const fetchBooks = async (searchQuery: string): Promise<Book[]> => {
  if (!searchQuery) return [];

  try {
    const response = await fetch(
      `https://openlibrary.org/search.json?q=${encodeURIComponent(searchQuery)}&limit=20&fields=key,title,author_name,first_publish_year,cover_i,subject`
    );
    const data = await response.json();

    const seenBooks = new Set();
    const filteredBooks = data.docs
      .map((book: Book) => {
        const titleFormatted = formatTitle(book.title);
        const isBoxSet = /(box set)/i.test(titleFormatted);
        const author = book.author_name ? book.author_name.join(", ").toLowerCase() : "unknown";
        const isStudyGuide =
          /(study guide|quicklet|student workbook|supersummary|cliffsnotes|review)/i.test(titleFormatted) ||
          /(supersummary|sparknotes|cliffsnotes)/i.test(author);

        const bookKey = `${titleFormatted}-${author}`;

        if (book.cover_i && !isBoxSet && !isStudyGuide && !seenBooks.has(bookKey)) {
          seenBooks.add(bookKey);

          const formattedSubjects =
            book.subject?.map((subject) =>
              subject.toLowerCase().replace(/\b\w/g, (char) => char.toUpperCase())
            ) || [];

          const genres = formattedSubjects.filter((subject) => validGenres.has(subject));

          return {
            ...book,
            title: titleFormatted, // Properly formatted title
            subject: genres.length > 0 ? genres : ["N/A"],
          };
        }
        return null;
      })
      .filter(Boolean);

    return filteredBooks;
  } catch (error) {
    console.error("Error fetching books:", error);
    return [];
  }
};
