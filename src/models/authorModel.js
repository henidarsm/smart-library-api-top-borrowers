import { pool } from '../config/db.js';

export const AuthorModel = {
  // Mengambil semua penulis, dengan opsi pencarian berdasarkan nama
  async getAll(search) {
    if (search) {
      const query = 'SELECT * FROM authors WHERE name ILIKE $1 ORDER BY name ASC';
      const result = await pool.query(query, [`%${search}%`]);
      return result.rows;
    }
    const result = await pool.query('SELECT * FROM authors ORDER BY name ASC');
    return result.rows;
  },

  async getById(id) {
    const result = await pool.query('SELECT * FROM authors WHERE id = $1', [id]);
    return result.rows[0];
  },

  async create(name, nationality) {
    const query = 'INSERT INTO authors (name, nationality) VALUES ($1, $2) RETURNING *';
    const result = await pool.query(query, [name, nationality]);
    return result.rows[0];
  },

  async update(id, name, nationality) {
    const query = `
      UPDATE authors 
      SET name = COALESCE($1, name), 
          nationality = COALESCE($2, nationality) 
      WHERE id = $3 RETURNING *
    `;
    const result = await pool.query(query, [name, nationality, id]);
    return result.rows[0];
  },

  async delete(id) {
    const result = await pool.query('DELETE FROM authors WHERE id = $1 RETURNING *', [id]);
    if (result.rowCount === 0) {
      throw new Error('Penulis tidak ditemukan.');
    }
    return { message: "Penulis berhasil dihapus." };
  }
};
