# Host deployment templates

These templates are examples for the future owner-controlled Linux server. They do not provision a server, change DNS, or activate production services.

## Caddy

1. Copy `Caddyfile.example` into the host's Caddy configuration location.
2. Replace `shop.example.com` with the confirmed production hostname.
3. Confirm DNS points to the host and TCP 80/443 are reachable.
4. Validate the configuration and reload Caddy using the installed package's documented commands.
5. Confirm HTTPS certificate issuance and that the origin app remains reachable only through loopback.

## Scheduled SQLite backups

1. On the host, inspect the Compose volume mountpoint:
   `docker volume inspect -f '{{ .Mountpoint }}' nematisport-data`.
2. Copy `backup.env.example` to `/etc/nematisport/backup.env`, set the actual database path and a separate encrypted backup destination, and restrict permissions (for example, root-only).
3. Adjust `WorkingDirectory` and `ExecStart` in the service unit if the release checkout is not `/opt/nematisport`.
4. Install the service and timer into the systemd unit directory, reload systemd, enable the timer, and inspect its next/last run.
5. Run one manual backup and verify both the SQLite integrity and SHA-256 sidecar.
6. Configure off-host encrypted replication and retention separately; a local backup directory alone is not disaster recovery.

The backup script accepts the destination as its first argument. The service template passes the destination through a small wrapper only if the host operator explicitly configures it; see the runbook for the direct command. Do not enable the timer until the host paths and backup destination have been verified.
