app.get('/api/db-status', async (_req, res) => {
  try {
    const summary = await getSqlDatabaseSummary();
    res.json({ connected: true, engine: 'SQL Server (SSMS)', database: 'moc_nhien_dining', tables: summary });
  } catch (err) {
    res.status(500).json({ connected: false, error: err.message });
  }
});