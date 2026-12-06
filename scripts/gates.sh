#!/usr/bin/env bash
# Roda os gates (sintaxe, regras estruturais, estado e testes automatizados) em container.
set -euo pipefail
cd "$(dirname "$0")/.."
docker compose build -q app
docker compose run --rm --no-deps app npm run gates
