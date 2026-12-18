#!/bin/sh
set -e
cd "$(dirname "$0")/../.."
docker build -f docker/mcp/Dockerfile -t folio-mcp-test .
docker run --rm --cpus 2 --memory 1g folio-mcp-test "$@"
