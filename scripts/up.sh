#!/usr/bin/env bash
# Sobe o produto (build + seed automática no start). Pode rodar várias vezes.
set -euo pipefail
cd "$(dirname "$0")/.."
docker compose up -d --build --wait
echo
echo "Catraca no ar:"
echo "  WEB (vitrine e área do organizador): http://localhost:3000"
echo "  API de parceiros:                    http://localhost:3000/api/partner  (header X-Api-Key)"
