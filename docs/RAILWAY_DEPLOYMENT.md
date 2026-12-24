# Optional remote deployment profile

Nematisport is local-first. The supported baseline is Termux + SQLite + llama.cpp on one Android device.

A remote Node.js deployment is separate and not the default. If Railway is used later:
- attach durable persistent storage for the SQLite database;
- bind the app to the platform-provided port;
- configure secure remote operator authentication;
- never expose the loopback llama.cpp endpoint publicly;
- design remote backups, concurrency and recovery before multi-user operation.

The Termux scripts are not Railway deployment scripts. The local runtime requires neither Supabase nor Vercel.
