import { pool } from '../config/db.js';

export const LoanModel = {
  async createLoan(book_id, member_id, due_date) {
    const client = await pool.connect(); // Menggunakan client untuk transaksi
    try {
      await client.query('BEGIN'); // Mulai transaksi database

      // 1. Cek ketersediaan buku
      const bookCheck = await client.query('SELECT available_copies FROM books WHERE id = $1', [book_id]);
      if (bookCheck.rows.length === 0) {
        throw new Error('Buku tidak ditemukan.');
      }
      if (bookCheck.rows[0].available_copies <= 0) {
        throw new Error('Buku sedang tidak tersedia (stok habis).');
      }

      // 2. Kurangi stok buku
      await client.query('UPDATE books SET available_copies = available_copies - 1 WHERE id = $1', [book_id]);

      // 3. Catat transaksi peminjaman
      const loanQuery = `
        INSERT INTO loans (book_id, member_id, due_date) 
        VALUES ($1, $2, $3) RETURNING *
      `;
      const result = await client.query(loanQuery, [book_id, member_id, due_date]);

      await client.query('COMMIT'); // Simpan semua perubahan
      return result.rows[0];
    } catch (error) {
      await client.query('ROLLBACK'); // Batalkan jika ada error
      throw error;
    } finally {
      client.release();
    }
  },

  async getAllLoans() {
    const query = `
      SELECT l.*, b.title as book_title, m.full_name as member_name 
      FROM loans l
      JOIN books b ON l.book_id = b.id
      JOIN members m ON l.member_id = m.id
      ORDER BY l.loan_date DESC
    `;
    const result = await pool.query(query);
    return result.rows;
  },

  async getTopBorrowers() {
    const query = `
      WITH member_loan_stats AS (
        SELECT
          m.id AS member_id,
          COUNT(l.id)::int AS total_loans,
          MAX(l.loan_date) AS last_loan_date
        FROM members m
        JOIN loans l ON l.member_id = m.id
        GROUP BY m.id
      ),
      favorite_books AS (
        SELECT
          l.member_id,
          b.title,
          COUNT(l.id)::int AS borrow_count,
          ROW_NUMBER() OVER (
            PARTITION BY l.member_id
            ORDER BY COUNT(l.id) DESC, b.title ASC
          ) AS rank
        FROM loans l
        JOIN books b ON b.id = l.book_id
        GROUP BY l.member_id, b.title
      )
      SELECT
        json_build_object(
          'id', m.id,
          'full_name', m.full_name,
          'email', m.email,
          'member_type', m.member_type,
          'joined_at', m.joined_at
        ) AS member,
        mls.total_loans,
        fb.title AS favorite_book,
        mls.last_loan_date
      FROM member_loan_stats mls
      JOIN members m ON m.id = mls.member_id
      LEFT JOIN favorite_books fb
        ON fb.member_id = mls.member_id AND fb.rank = 1
      ORDER BY mls.total_loans DESC, mls.last_loan_date DESC, m.full_name ASC
      LIMIT 3
    `;

    const result = await pool.query(query);
    return result.rows;
  },


  // Endpoint khusus untuk pengembalian buku (Return Logic)
  // Mengubah status loan menjadi RETURNED, mengisi return_date,
  // dan menambah kembali available_copies pada tabel books.
  // Semua dilakukan dalam transaksi: gagal di tengah => rollback.
  async returnBook(loan_id) {
    const client = await pool.connect();
    try {
      await client.query('BEGIN');

      // 1. Cek loan ada dan belum dikembalikan
      const loanCheck = await client.query('SELECT * FROM loans WHERE id = $1', [loan_id]);
      if (loanCheck.rows.length === 0) {
        throw new Error('Data peminjaman tidak ditemukan.');
      }
      const loan = loanCheck.rows[0];
      if (loan.status === 'RETURNED') {
        throw new Error('Buku ini sudah dikembalikan sebelumnya.');
      }

      // 2. Update status loan menjadi RETURNED + isi return_date
      const updateLoan = await client.query(
        `UPDATE loans 
         SET status = 'RETURNED', return_date = CURRENT_DATE 
         WHERE id = $1 RETURNING *`,
        [loan_id]
      );

      // 3. Tambah kembali available_copies di tabel books
      await client.query(
        'UPDATE books SET available_copies = available_copies + 1 WHERE id = $1',
        [loan.book_id]
      );

      await client.query('COMMIT');
      return updateLoan.rows[0];
    } catch (error) {
      await client.query('ROLLBACK');
      throw error;
    } finally {
      client.release();
    }
  }
};
