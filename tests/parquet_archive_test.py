# SPDX-FileCopyrightText: 2026 DX-TRACE contributors
# SPDX-License-Identifier: MIT
import gzip
import hashlib
import importlib.util
import json
from pathlib import Path
import tempfile
import unittest

try:
    import duckdb
except ImportError:
    duckdb = None


@unittest.skipIf(duckdb is None, "Install tools/requirements-archive.txt for Parquet tests")
class ParquetArchiveTest(unittest.TestCase):
    def test_projection_and_tamper(self):
        spec = importlib.util.spec_from_file_location("archive_parquet", Path(__file__).resolve().parents[1] / "tools/archive-parquet.py")
        mod = importlib.util.module_from_spec(spec)
        spec.loader.exec_module(mod)
        with tempfile.TemporaryDirectory() as tmp:
            source = Path(tmp) / "archive"
            source.mkdir()
            row = {"key":json.dumps(["ws-a","d","one"]),"workspace":"ws-a","device":"d","recorded":"2026-10-01T00:00:00.000Z","fingerprint":"a"*64}
            row["payload"] = {"id":"d:one","device":"d","recorded":row["recorded"],"temperature":4.5}
            body = gzip.compress((json.dumps(row)+"\n").encode())
            (source/"readings.jsonl.gz").write_bytes(body)
            (source/"manifest.json").write_text(json.dumps({"schema":"dxtrace.telemetry.archive/v1","workspace":"ws-a","month":"2026-10","rows":1,"sha256":hashlib.sha256(body).hexdigest(),"bytes":len(body)}))
            target = Path(tmp) / "parquet"
            result = mod.export_partition(source, target)
            self.assertEqual(result["rows"], 1)
            self.assertEqual(mod.verify_partition(target), result)
            with duckdb.connect() as db:
                self.assertEqual(db.execute("SELECT device FROM read_parquet(?)",[str(target/"readings.parquet")]).fetchone()[0],"d")
            with self.assertRaises(ValueError):
                mod.export_partition(source, target)
            with (target/"readings.parquet").open("ab") as stream:
                stream.write(b"tampered")
            with self.assertRaises(ValueError):
                mod.verify_partition(target)
