import { pool } from '../config/db.js';

export const ReportModel = {
  // Mengambil ringkasan statistik perpustakaan dalam satu query paralel
  async getStats() {
    const [books, authors, categories, borrowed] = await Promise.all([
      pool.query('SELECT COUNT(*)::int AS total FROM books'),
      pool.query('SELECT COUNT(*)::int AS total FROM authors'),
      pool.query('SELECT COUNT(*)::int AS total FROM categories'),
      pool.query("SELECT COUNT(*)::int AS total FROM loans WHERE status = 'BORROWED'")
    ]);

    return {
      total_books: books.rows[0].total,
      total_authors: authors.rows[0].total,
      total_categories: categories.rows[0].total,
      total_active_loans: borrowed.rows[0].total
    };
  }
};
