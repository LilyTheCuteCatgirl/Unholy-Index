"""Validate the source entries and package a static website. No network access."""
import json
import re
import shutil
from pathlib import Path
from urllib.parse import urlsplit

from jsonschema import Draft202012Validator, FormatChecker

ROOT = Path(__file__).resolve().parents[1]
SLUG = re.compile(r"[a-z0-9]+(?:-+[a-z0-9]+)*")


def unique_object(pairs):
    result = {}
    for key, value in pairs:
        if key in result:
            raise ValueError(f"duplicate JSON property: {key}")
        result[key] = value
    return result


def read_json(path):
    return json.loads(path.read_text(encoding="utf-8-sig"), object_pairs_hook=unique_object)


def validate_entries(root=ROOT):
    schema = read_json(root / "schema.json")
    Draft202012Validator.check_schema(schema)
    validator = Draft202012Validator(schema, format_checker=FormatChecker())
    entries, errors, ids = [], [], {}
    for path in sorted((root / "data").rglob("*.json")):
        rel = path.relative_to(root / "data")
        if rel.parts[0] == "TEMPORARY FILE TO SHOW STRUCTURE":
            continue
        label = f"data/{rel.as_posix()}"
        try:
            entry = read_json(path)
        except (OSError, ValueError) as exc:
            errors.append(f"{label}: {exc}")
            continue
        issues = sorted(validator.iter_errors(entry), key=lambda e: e.json_path)
        if issues:
            errors.extend(f"{label} {e.json_path}: {e.message}" for e in issues)
            continue
        if len(rel.parts) != 4 or any(not SLUG.fullmatch(x) for x in (*rel.parts[:-1], path.stem)):
            errors.append(f"{label}: expected religion/work/book-or-comparisons/entry.json with lowercase slugs")
        if rel.parts[0] != entry["religion"]:
            errors.append(f"{label}: religion does not match directory")
        if entry["id"] in ids:
            errors.append(f"{label}: duplicate ID also used in {ids[entry['id']]}")
        ids[entry["id"]] = label
        refs = [p["reference"] for p in entry["passages"]]
        if len(refs) != len(set(refs)):
            errors.append(f"{label}: original passage references must be distinct")
        all_passages = list(entry["passages"])
        for lang, translation in entry.get("translations", {}).items():
            passages = translation.get("passages", [])
            originals = [p["originalReference"] for p in passages]
            if len(originals) != len(set(originals)) or not set(originals) <= set(refs):
                errors.append(f"{label}: {lang} translation has duplicate or unknown originalReference")
            all_passages.extend(passages)
        for source in [*entry.get("sources", []), *(s for p in all_passages for s in p["sources"])]:
            try:
                url = urlsplit(source["url"])
                if url.scheme not in {"http", "https"} or not url.hostname or url.username or url.password:
                    raise ValueError("expected HTTP(S) URL with hostname and no credentials")
                _ = url.port
            except ValueError as exc:
                errors.append(f"{label}: invalid source URL {source['url']!r}: {exc}")
        entries.append(entry)
    if not entries:
        errors.append("No valid entries found in data/.")
    if errors:
        raise ValueError("Validation failed:\n" + "\n".join(errors))
    return entries


def build(root=ROOT):
    entries = validate_entries(root)
    dist = root / "dist"
    staging = root / "dist.tmp"
    if staging.exists():
        shutil.rmtree(staging)
    try:
        shutil.copytree(root / "site", staging)
        generated = staging / "generated"
        generated.mkdir()
        (generated / "entries.json").write_text(json.dumps(entries, ensure_ascii=False, separators=(",", ":")) + "\n", encoding="utf-8")
        (staging / ".nojekyll").touch()
        if dist.exists():
            shutil.rmtree(dist)
        staging.rename(dist)
    finally:
        if staging.exists():
            shutil.rmtree(staging)
    print(f"Built {len(entries)} entries -> {dist}", flush=True)
    return entries


if __name__ == "__main__":
    try:
        build()
    except (ValueError, OSError) as exc:
        raise SystemExit(str(exc)) from exc
