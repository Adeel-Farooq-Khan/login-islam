import * as SQLite from "expo-sqlite";

// Database instance
let db: SQLite.SQLiteDatabase | null = null;

// Initialize database
export const initDatabase = async (): Promise<SQLite.SQLiteDatabase> => {
  if (!db) {
    db = await SQLite.openDatabaseAsync("quran.db");
  }
  return db;
};

// Get database instance
export const getDatabase = (): SQLite.SQLiteDatabase | null => {
  return db;
};

// Interfaces
export interface Surah {
  id: number;
  name_arabic: string;
  name_english: string;
  name_simple: string;
  verses_count: number;
  revelation_place: string;
}

export interface Verse {
  id: number;
  verse_key: string;
  verse_number: number;
  chapter_id: number;
  text_indopak: string;
  text_uthmani: string;
  juz_number: number;
}

export interface Juz {
  juz_number: number;
  surah_count: number;
  verse_count: number;
}

// Database Queries
export const DatabaseService = {
  // Get all Surahs
  getAllSurahs: async (): Promise<any[]> => {
    try {
      const database = await initDatabase();
      const result = await database.getAllAsync<any>(
        "SELECT name FROM sqlite_master WHERE type='table'"
      );
      return result;
    } catch (error) {
      console.error("Error fetching surahs:", error);
      return [];
    }
  },

  // Get Surah by ID
  getSurahById: async (id: number): Promise<Surah | null> => {
    try {
      const database = await initDatabase();
      const result = await database.getFirstAsync<Surah>(
        "SELECT * FROM chapters WHERE id = ?",
        [id]
      );
      return result;
    } catch (error) {
      console.error("Error fetching surah:", error);
      return null;
    }
  },

  // Get verses by Surah ID
  getVersesBySurahId: async (surahId: number): Promise<Verse[]> => {
    try {
      const database = await initDatabase();
      const result = await database.getAllAsync<Verse>(
        "SELECT * FROM verses WHERE chapter_id = ? ORDER BY verse_number ASC",
        [surahId]
      );
      return result;
    } catch (error) {
      console.error("Error fetching verses:", error);
      return [];
    }
  },

  // Get all Juz
  getAllJuz: async (): Promise<Juz[]> => {
    try {
      const database = await initDatabase();
      const result = await database.getAllAsync<Juz>(`
        SELECT 
          juz_number,
          COUNT(DISTINCT chapter_id) as surah_count,
          COUNT(*) as verse_count
        FROM verses
        GROUP BY juz_number
        ORDER BY juz_number ASC
      `);
      return result;
    } catch (error) {
      console.error("Error fetching juz:", error);
      return [];
    }
  },

  // Get verses by Juz number
  getVersesByJuzNumber: async (juzNumber: number): Promise<Verse[]> => {
    try {
      const database = await initDatabase();
      const result = await database.getAllAsync<Verse>(
        "SELECT * FROM verses WHERE juz_number = ? ORDER BY id ASC",
        [juzNumber]
      );
      return result;
    } catch (error) {
      console.error("Error fetching juz verses:", error);
      return [];
    }
  },

  // Search Surahs
  searchSurahs: async (query: string): Promise<Surah[]> => {
    try {
      const database = await initDatabase();
      const searchTerm = `%${query}%`;
      const result = await database.getAllAsync<Surah>(
        `SELECT * FROM chapters 
         WHERE name_english LIKE ? 
         OR name_simple LIKE ? 
         OR name_arabic LIKE ?
         ORDER BY id ASC`,
        [searchTerm, searchTerm, searchTerm]
      );
      return result;
    } catch (error) {
      console.error("Error searching surahs:", error);
      return [];
    }
  },

  // Get verse by verse key
  getVerseByKey: async (verseKey: string): Promise<Verse | null> => {
    try {
      const database = await initDatabase();
      const result = await database.getFirstAsync<Verse>(
        "SELECT * FROM verses WHERE verse_key = ?",
        [verseKey]
      );
      return result;
    } catch (error) {
      console.error("Error fetching verse:", error);
      return null;
    }
  },

  // Get verses range
  getVersesRange: async (
    surahId: number,
    startVerse: number,
    endVerse: number
  ): Promise<Verse[]> => {
    try {
      const database = await initDatabase();
      const result = await database.getAllAsync<Verse>(
        `SELECT * FROM verses 
         WHERE chapter_id = ? 
         AND verse_number BETWEEN ? AND ?
         ORDER BY verse_number ASC`,
        [surahId, startVerse, endVerse]
      );
      return result;
    } catch (error) {
      console.error("Error fetching verse range:", error);
      return [];
    }
  },

  // Close database connection
  closeDatabase: async (): Promise<void> => {
    try {
      if (db) {
        await db.closeAsync();
        db = null;
      }
    } catch (error) {
      console.error("Error closing database:", error);
    }
  },
};

export default DatabaseService;
