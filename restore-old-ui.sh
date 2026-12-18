#!/usr/bin/env bash
# Brings back the screens as they were before the "simple UI" change. The new look is saved in backups/simple-ui first.
set -e
cd "$(dirname "$0")"
rm -rf backups/simple-ui && mkdir -p backups/simple-ui && cp -r lms-frontend/src backups/simple-ui/src
rm -rf lms-frontend/src && cp -r backups/before-simple-ui/src lms-frontend/src
echo "Old design restored. Press Ctrl+F5 in the browser."
