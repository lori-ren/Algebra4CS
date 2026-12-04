#!/usr/bin/env bash
set -euo pipefail

# List available Codex model IDs dynamically from local Codex configuration:
# 1. If ~/.codex/config.toml sets `model_catalog_json`, read that file first.
# 2. Otherwise (or additionally) fall back to ~/.codex/models_cache.json.
# Prints "<slug>\t<display_name>\t<description>" per visible model.

CODEX_HOME_DIR="${CODEX_HOME:-${HOME}/.codex}"
CONFIG_FILE="${CODEX_HOME_DIR}/config.toml"
CACHE_FILE="${CODEX_HOME_DIR}/models_cache.json"

node -e '
const fs = require("fs");
const path = require("path");

const configFile = process.argv[1];
const cacheFile = process.argv[2];

let catalogPath = null;
if (fs.existsSync(configFile)) {
  const toml = fs.readFileSync(configFile, "utf8");
  const m = toml.match(/^\s*model_catalog_json\s*=\s*[\x27"]([^\x27"]+)[\x27"]/m);
  if (m) catalogPath = m[1];
}

const sourceFile = catalogPath && fs.existsSync(catalogPath) ? catalogPath : cacheFile;
if (!sourceFile || !fs.existsSync(sourceFile)) {
  console.error("Error: no Codex model catalog or models_cache.json found.");
  process.exit(1);
}

const data = JSON.parse(fs.readFileSync(sourceFile, "utf8"));
const models = Array.isArray(data.models) ? data.models : [];
const visible = models
  .filter((m) => m && m.slug && m.visibility !== "hide")
  .sort((a, b) => (a.priority ?? 9999) - (b.priority ?? 9999));

const list = visible.length > 0 ? visible : models.filter((m) => m && m.slug);
for (const m of list) {
  const desc = (m.description || "").replace(/\s+/g, " ").trim();
  console.log(`${m.slug}\t${m.display_name || m.slug}\t${desc}`);
}
' "${CONFIG_FILE}" "${CACHE_FILE}"
