#!/usr/bin/env bash
# 重新部署到 Cloudflare Pages（项目 huangweibao-park）
# 认证二选一：先执行 `npx wrangler login`；或设置环境变量 CLOUDFLARE_API_TOKEN（多账号时再设 CLOUDFLARE_ACCOUNT_ID）
set -euo pipefail
cd "$(dirname "$0")/.."
DIST="$(mktemp -d)"
trap 'rm -rf "$DIST"' EXIT
cp index.html 黄未宝梦幻王国.html "$DIST"/
npx --yes wrangler pages deploy "$DIST" --project-name=huangweibao-park --branch=main --commit-dirty=true "$@"
