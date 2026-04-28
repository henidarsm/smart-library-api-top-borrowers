import { LoanModel } from '../models/loanModel.js';

export const LoanController = {
  async createLoan(req, res) {
    const { book_id, member_id, due_date } = req.body;
    try {
      const loan = await LoanModel.createLoan(book_id, member_id, due_date);
      res.status(201).json({
        message: "Peminjaman berhasil dicatat!",
        data: loan
      });
    } catch (err) {
      // Jika stok habis atau ID salah, kirim status 400 (Bad Request)
      res.status(400).json({ error: err.message });
    }
  },

  async getLoans(req, res) {
    try {
      const loans = await LoanModel.getAllLoans();
      res.json(loans);
    } catch (err) {
      res.status(500).json({ error: err.message });
    }
  },

  async getTopBorrowers(req, res) {
    try {
      const borrowers = await LoanModel.getTopBorrowers();
      res.json({
        message: "Top 3 peminjam berhasil diambil.",
        data: borrowers
      });
    } catch (err) {
      res.status(500).json({ error: err.message });
    }
  },


  // PUT /api/loans/:id/return
  // Memproses pengembalian buku: ubah status, isi return_date, tambah stok
  async returnLoan(req, res) {
    try {
      const result = await LoanModel.returnBook(req.params.id);
      res.json({
        message: "Buku berhasil dikembalikan!",
        data: result
      });
    } catch (err) {
      res.status(400).json({ error: err.message });
    }
  }
};
