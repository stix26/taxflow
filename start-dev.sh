#!/bin/bash
# Start TaxFlow dev environment with consistent JWT_SECRET across all services
set -e

SCRIPT_DIR="$(cd "$(dirname "$0")" && pwd)"
cd "$SCRIPT_DIR"

JWT_SECRET=$(grep JWT_SECRET server/.env 2>/dev/null | cut -d= -f2-)
JWT_SECRET="${JWT_SECRET:-$(node -e "console.log(require('crypto').randomBytes(64).toString('hex'))")}"

echo "Starting TaxFlow dev environment..."
echo "  API:    http://localhost:3001"
echo "  UI:     http://localhost:5173"
echo "  Engine: http://localhost:8080"

for port in 3001 5173 8080; do
  pid=$(lsof -ti :$port 2>/dev/null) && kill "$pid" 2>/dev/null || true
done
sleep 1

cd "$SCRIPT_DIR/server"
JWT_SECRET="$JWT_SECRET" npm run dev > /tmp/server.log 2>&1 &
echo "Server started (PID $!)"

cd "$SCRIPT_DIR/client"
npm run dev > /tmp/client.log 2>&1 &
echo "Client started (PID $!)"

cd "$SCRIPT_DIR/tax-engine"
JWT_SECRET="$JWT_SECRET" ./bin/tax-engine > /tmp/engine.log 2>&1 &
echo "Engine started (PID $!)"

sleep 3
echo ""
curl -sf http://localhost:3001/api/health > /dev/null && echo " API: OK" || echo " API: FAIL"
curl -sf http://localhost:5173/ > /dev/null && echo " UI:  OK" || echo " UI:  FAIL"
curl -sf http://localhost:8080/health > /dev/null && echo " Engine: OK" || echo " Engine: FAIL"
