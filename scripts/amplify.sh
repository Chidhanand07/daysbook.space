#!/bin/bash
# Runs the AWS Amplify CLI. On this Mac, Homebrew's Python needs Homebrew's expat library.
[ -d /opt/homebrew/opt/expat/lib ] && export DYLD_LIBRARY_PATH=/opt/homebrew/opt/expat/lib
N=$(ls -d "$HOME"/.nvm/versions/node/v24.*/bin 2>/dev/null | tail -1); [ -n "$N" ] && export PATH="$N:$PATH"
exec aws amplifygen3 "$@"
