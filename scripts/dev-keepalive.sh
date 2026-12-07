#!/bin/bash
# Keepalive launcher: restarts the Next.js dev server if it exits.
cd /home/z/my-project
while true; do
  bun run dev >> dev.log 2>&1
  echo "[keepalive] dev server exited ($?), restarting in 2s..." >> dev.log
  sleep 2
done
