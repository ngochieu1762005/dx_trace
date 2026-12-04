# SPDX-FileCopyrightText: 2026 DX-TRACE contributors
# SPDX-License-Identifier: MIT
"""Verified, private Parquet projection of a closed telemetry archive."""
import argparse
import gzip
import hashlib
import json
import os
from pathlib import Path
import re
import shutil
import tempfile

import duckdb

HEX = re.compile(r"[a-f0-9]{64}")
MONTH = re.compile(r"\d{4}-(0[1-9]|1[0-2])")


def digest(path):
    with path.open("rb") as stream:
        return hashlib.file_digest(stream, "sha256").hexdigest()


def metadata(path, schema):
    with path.open(encoding="utf-8") as stream:
        value = json.load(stream)
    if value.get("schema") != schema or not isinstance(value.get("workspace"), str) or not value["workspace"] or not isinstance(value.get("rows"), int) or not 0 <= value["rows"] or not MONTH.fullmatch(value.get("month", "")):
        raise ValueError("Invalid partition manifest")
    return value


def read_rows(source, m):
    file = source / "readings.jsonl.gz"
    if digest(file) != m["sha256"] or file.stat().st_size != m["bytes"]:
        raise ValueError("Source checksum mismatch")
    previous = None
    with gzip.open(file, "rt", encoding="utf-8", newline="") as stream:
        for index, raw in enumerate(stream, 1):
            if index > m["rows"] or len(raw) > 1024 * 1024:
                raise ValueError("Unexpected archive size")
            row = json.loads(raw)
            payload = row["payload"]
            key = (row["recorded"], row["key"])
            if (row["workspace"] != m["workspace"] or not row["recorded"].startswith(m["month"]+"-")
                or payload["recorded"] != row["recorded"] or payload["device"] != row["device"]
                or not payload["id"].startswith(row["device"]+":")
                or json.loads(row["key"]) != [row["workspace"], row["device"], payload["id"][len(row["device"])+1:]]
                or not HEX.fullmatch(row["fingerprint"]) or (previous is not None and key <= previous)):
                raise ValueError("Archive row scope or ordering mismatch")
            previous = key
            yield (index, row["workspace"], row["device"], row["recorded"], row["fingerprint"], raw.rstrip("\n"))


def connect():
    return duckdb.connect(config={"threads": 2, "memory_limit": "512MB", "enable_external_access": True})


def projection_hash(rows):
    count = 0
    h = hashlib.sha256()
    for row in rows:
        count += 1
        h.update(row[-1].encode("utf-8") + b"\n")
    return count, h.hexdigest()


def verify_partition(root):
    m = metadata(root / "manifest.json", "dxtrace.telemetry.parquet/v1")
    path = root / "readings.parquet"
    if not HEX.fullmatch(m.get("sourceSha256", "")) or digest(path) != m["parquetSha256"]:
        raise ValueError("Parquet checksum mismatch")
    with connect() as db:
        cursor = db.execute("SELECT ordinal,workspace,device,recorded,fingerprint,raw FROM read_parquet(?) ORDER BY ordinal", [str(path)])
        def rows():
            expected = 1
            while True:
                batch = cursor.fetchmany(2048)
                if not batch:
                    break
                for row in batch:
                    raw = json.loads(row[-1])
                    if (row[0] != expected or row[1] != m["workspace"] or not row[3].startswith(m["month"]+"-")
                        or [raw[k] for k in ("workspace","device","recorded","fingerprint")] != list(row[1:5])):
                        raise ValueError("Parquet scope or projection mismatch")
                    expected += 1
                    yield row
        if projection_hash(rows()) != (m["rows"], m["contentSha256"]):
            raise ValueError("Parquet row digest mismatch")
    return m


def export_partition(source, target):
    source, target = Path(source).resolve(), Path(target).absolute()
    m = metadata(source / "manifest.json", "dxtrace.telemetry.archive/v1")
    if target.exists() or target.is_symlink() or source == target or source in target.parents:
        raise ValueError("Choose a new directory outside the source partition")
    target.parent.mkdir(mode=0o700, parents=True, exist_ok=True)
    lock = target.with_name(target.name+".lock")
    lock.mkdir(mode=0o700)
    stage = None
    try:
        stage = Path(tempfile.mkdtemp(prefix=".parquet-", dir=target.parent))
        out = stage / "readings.parquet"
        count = 0
        h = hashlib.sha256()
        with connect() as db:
            db.execute("CREATE TABLE telemetry (ordinal BIGINT, workspace VARCHAR, device VARCHAR, recorded VARCHAR, fingerprint VARCHAR, raw VARCHAR)")
            batch = []
            for row in read_rows(source, m):
                count += 1
                h.update(row[-1].encode("utf-8")+b"\n")
                batch.append(row)
                if len(batch) == 2048:
                    db.executemany("INSERT INTO telemetry VALUES (?, ?, ?, ?, ?, ?)", batch)
                    batch.clear()
            if batch:
                db.executemany("INSERT INTO telemetry VALUES (?, ?, ?, ?, ?, ?)", batch)
            if count != m["rows"]:
                raise ValueError("Source row count mismatch")
            quoted = str(out).replace("'", "''")
            db.execute("COPY (SELECT * FROM telemetry ORDER BY ordinal) TO '"+quoted+"' (FORMAT PARQUET, COMPRESSION ZSTD)")
        out.chmod(0o600)
        result = {"schema":"dxtrace.telemetry.parquet/v1","workspace":m["workspace"],"month":m["month"],"rows":count,
                  "sourceSha256":m["sha256"],"contentSha256":h.hexdigest(),"parquetSha256":digest(out)}
        (stage / "manifest.json").write_text(json.dumps(result, indent=2)+"\n", encoding="utf-8")
        (stage / "manifest.json").chmod(0o600)
        verify_partition(stage)
        if target.exists() or target.is_symlink():
            raise ValueError("Target already exists")
        stage.rename(target)
        return result
    finally:
        if stage and stage.exists():
            shutil.rmtree(stage)
        lock.rmdir()


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    sub = parser.add_subparsers(dest="command", required=True)
    export = sub.add_parser("export")
    export.add_argument("source", type=Path)
    export.add_argument("target", type=Path)
    check = sub.add_parser("verify")
    check.add_argument("partition", type=Path)
    query = sub.add_parser("query")
    query.add_argument("partition", type=Path)
    query.add_argument("--workspace", required=True)
    query.add_argument("--device", required=True)
    query.add_argument("--limit", type=int, default=100)
    args = parser.parse_args()
    os.umask(0o077)
    if args.command == "export":
        print(json.dumps(export_partition(args.source, args.target)))
    elif args.command == "verify":
        print(json.dumps(verify_partition(args.partition)))
    else:
        m = verify_partition(args.partition)
        if args.workspace != m["workspace"] or not 1 <= args.limit <= 1000:
            raise ValueError("Invalid workspace or limit")
        with connect() as db:
            for (raw,) in db.execute("SELECT raw FROM read_parquet(?) WHERE workspace=? AND device=? ORDER BY recorded DESC,ordinal DESC LIMIT ?", [str(args.partition / "readings.parquet"), args.workspace,args.device,args.limit]).fetchall():
                print(raw)


if __name__ == "__main__":
    main()
