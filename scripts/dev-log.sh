#!/bin/zsh
# scripts/dev-log.sh   (run by `npm run dev`)
#
# THE DEV SERVER, WITH ITS TERMINAL OUTPUT ALSO IN A FILE, live: `.dev-server.log` in this folder (the same idea as ESS and the intranet).
# The browser's side (console log/info/warn/error, uncaught errors, unhandled promise rejections, images/scripts that fail to load, failed fetch calls) is written live to `.browser-console.log` by app/api/dev/console, in development only.
# Both files start empty each time the server starts, are listed in .gitignore, and can be followed with:   tail -f .dev-server.log .browser-console.log
# Anything after the script name goes to `next dev`, so `npm run dev -- -p 3002` works (the whole-site start in ESS, `npm run dev:site`, uses that).
# `npm run dev:plain` is the old, unlogged start.

set -o pipefail
cd "${0:A:h}/.." || exit 1
: > .dev-server.log
: > .browser-console.log
next dev --webpack "$@" 2>&1 | tee .dev-server.log
