import io
import sys
import tempfile
import unittest
from contextlib import redirect_stdout
from datetime import date
from pathlib import Path
from unittest import mock

from ddt import cli


class FixedClock:
    def today(self) -> date:
        return date(2026, 3, 1)


def run_cli(db_path: Path, *args: str) -> tuple[int, str]:
    out = io.StringIO()
    argv = ["ddt", "--db", str(db_path), *args]
    with mock.patch.object(sys, "argv", argv), mock.patch.object(cli, "Clock", FixedClock), redirect_stdout(out):
        code = cli.main()
    return code, out.getvalue()


class TestListCommand(unittest.TestCase):
    def setUp(self):
        self._dir = tempfile.TemporaryDirectory()
        self.db = Path(self._dir.name) / "test.db"
        run_cli(self.db, "add", "--title", "Choose the launch date", "--category", "Product",
                "--impact", "4", "--stress", "3", "--created", "2026-02-01")
        run_cli(self.db, "add", "--title", "Pick a payments vendor", "--category", "Engineering",
                "--impact", "3", "--stress", "2", "--created", "2026-02-10")
        run_cli(self.db, "resolve", "--id", "2", "--resolved", "2026-02-20")

    def tearDown(self):
        self._dir.cleanup()

    def test_list_hides_resolved_decisions(self):
        code, out = run_cli(self.db, "list")
        self.assertEqual(code, 0)
        self.assertIn("Choose the launch date", out)
        self.assertNotIn("Pick a payments vendor", out)

    def test_list_all_includes_resolved_decisions(self):
        code, out = run_cli(self.db, "list", "--all")
        self.assertEqual(code, 0)
        self.assertIn("Choose the launch date", out)
        self.assertIn("Resolved decisions:", out)
        self.assertIn("#2 [Engineering] resolved=2026-02-20  Pick a payments vendor", out)

    def test_list_all_keeps_active_scores_unchanged(self):
        _, plain = run_cli(self.db, "list")
        _, everything = run_cli(self.db, "list", "--all")
        active_line = [l for l in plain.splitlines() if "Choose the launch date" in l][0]
        self.assertIn(active_line, everything)


if __name__ == "__main__":
    unittest.main()
