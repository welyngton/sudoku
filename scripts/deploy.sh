#!/usr/bin/env bash
# Gera o build e publica a pasta dist/ no branch gh-pages (GitHub Pages).
# O branch gh-pages contém apenas artefatos e é sobrescrito a cada publicação.
# Autor e committer vêm da configuração git do repositório.
set -euo pipefail
cd "$(dirname "$0")/.."

npm run build

remote="$(git remote get-url origin)"
name="$(git config user.name)"
email="$(git config user.email)"
rev="$(git rev-parse --short HEAD)"
tmp="$(mktemp -d)"
trap 'rm -rf "$tmp"' EXIT

cp -R dist/. "$tmp/"
touch "$tmp/.nojekyll"
git -C "$tmp" init -q -b gh-pages
git -C "$tmp" add -A
git -C "$tmp" -c user.name="$name" -c user.email="$email" commit -qm "Publica build de $rev"
git -C "$tmp" push -f "$remote" gh-pages
