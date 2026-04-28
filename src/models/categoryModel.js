import { pool } from '../config/db.js';

export const CategoryModel = {
  // Mengambil semua kategori, dengan opsi pencarian berdasarkan nama
  async getAll(search) {
    if (search) {
      const query = 'SELECT * FROM categories WHERE name ILIKE $1 ORDER BY name ASC';
      const result = await pool.query(query, [`%${search}%`]);
      return result.rows;
    }
    const result = await pool.query('SELECT * FROM categories ORDER BY name ASC');
    return result.rows;
  },

  async getById(id) {
    const result = await pool.query('SELECT * FROM categories WHERE id = $1', [id]);
    return result.rows[0];
  },

  async create(name) {
    const query = 'INSERT INTO categories (name) VALUES ($1) RETURNING *';
    const result = await pool.query(query, [name]);
    return result.rows[0];
  },

  async update(id, name) {
    const query = 'UPDATE categories SET name = $1 WHERE id = $2 RETURNING *';
    const result = await pool.query(query, [name, id]);
    return result.rows[0];
  },

  async delete(id) {
    const result = await pool.query('DELETE FROM categories WHERE id = $1 RETURNING *', [id]);
    if (result.rowCount === 0) {
      throw new Error('Kategori tidak ditemukan.');
    }
    return { message: "Kategori berhasil dihapus." };
  }
};
