#!/usr/bin/env bash
# Derruba tudo que o up.sh iniciou (containers e rede). O volume de dados é mantido.
set -euo pipefail
cd "$(dirname "$0")/.."
docker compose down --remove-orphans
