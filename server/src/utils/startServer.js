// Starts the HTTP server and gives a clear message if the port is already taken
// (for example, when the API is already running in another terminal).
export function startServer(app, port, onReady) {
  const server = app.listen(port);
  server.on('listening', onReady);
  server.on('error', (err) => {
    if (err.code === 'EADDRINUSE') {
      console.error(`\nPort ${port} is already in use — the API is probably already running in another terminal.`);
      console.error('Stop that one (Ctrl+C) or set a different PORT in server/.env.\n');
    } else {
      console.error('Server failed to start:', err.message);
    }
    process.exit(1);
  });
  return server;
}
