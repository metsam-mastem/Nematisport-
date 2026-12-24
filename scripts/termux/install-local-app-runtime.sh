#!/data/data/com.termux/files/usr/bin/bash
set -euo pipefail
pkg install -y proot-distro
if [ ! -d "$PREFIX/var/lib/proot-distro/installed-rootfs/debian" ]; then proot-distro install debian; fi
proot-distro login debian -- bash -lc '
set -euo pipefail
apt-get update
apt-get install -y ca-certificates curl gnupg
install -d -m 0755 /etc/apt/keyrings
curl -fsSL https://deb.nodesource.com/gpgkey/nodesource-repo.gpg.key | gpg --dearmor -o /etc/apt/keyrings/nodesource.gpg
chmod a+r /etc/apt/keyrings/nodesource.gpg
echo "deb [signed-by=/etc/apt/keyrings/nodesource.gpg] https://deb.nodesource.com/node_22.x nodistro main" > /etc/apt/sources.list.d/nodesource.list
apt-get update
apt-get install -y nodejs
node --version
npm --version
'
echo "Debian proot Node.js runtime is ready."
