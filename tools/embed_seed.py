#!/usr/bin/env python3
"""Replace the seed JSON inside the migration with a content file.
Usage: python3 tools/embed_seed.py . [content.json]"""
import sys, json, re, pathlib
root = pathlib.Path(sys.argv[1])
src = pathlib.Path(sys.argv[2]) if len(sys.argv) > 2 else (root / "content.seed.json")
content = json.loads(src.read_text())
assert content.get("version") == 1, "content must have \"version\": 1"
raw = json.dumps(content, ensure_ascii=False)
assert "$seed$" not in raw
mig = next((root / "supabase" / "migrations").glob("*_site_cms_init.sql"))
sql = mig.read_text()
new, n = re.subn(r"\$seed\$.*?\$seed\$", lambda m: "$seed$" + raw + "$seed$", sql, count=1, flags=re.S)
assert n == 1, "seed block not found"
mig.write_text(new)
print(f"Embedded {src.name} ({len(raw)} bytes) into {mig.name}")
