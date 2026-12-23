#!/bin/sh
# Finds the headless Chromium and Playwright already on this Mac, then runs one of the checks next to this file. No network is used.
export PWC="$(ls -d "$HOME"/.npm/_npx/*/node_modules/playwright-core 2>/dev/null | tail -1)" SHELL_BIN="$(ls "$HOME"/Library/Caches/ms-playwright/chromium_headless_shell-*/*/chrome-headless-shell 2>/dev/null | tail -1)"
[ -n "$PWC" ] && [ -n "$SHELL_BIN" ] || { echo "Playwright or its headless Chromium is not on this computer: check the pages in the built-in browser at 375 x 629 instead."; exit 1; }
f="$1"; shift; exec node "$(dirname "$0")/$f.js" "$@"
