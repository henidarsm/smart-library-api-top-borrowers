import { ReportModel } from '../models/reportModel.js';

export const ReportController = {
  // GET /api/reports/stats
  async getStats(req, res) {
    try {
      const stats = await ReportModel.getStats();
      res.json({
        message: "Statistik perpustakaan berhasil diambil.",
        data: stats
      });
    } catch (err) {
      res.status(500).json({ error: err.message });
    }
  }
};
