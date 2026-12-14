export function notFound(req, res) {
  res.status(404).json({ message: 'Route not found.' });
}

export function errorHandler(err, req, res, next) {
  if (err.code === '23505') return res.status(409).json({ message: 'Duplicate record.' });
  if (err.code === '23514') return res.status(400).json({ message: 'Value violates database constraint.' });
  console.error(err);
  res.status(err.status || 500).json({ message: err.message || 'Internal server error.' });
}
