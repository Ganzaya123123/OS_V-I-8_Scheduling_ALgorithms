"""Хязгаар, нэр, BOM-ын тест (БД2 аудитаас нэмсэн)."""
import os, subprocess, sys, tempfile, unittest
sys.path.insert(0, os.path.join(os.path.dirname(__file__), "..", "src"))
from schedulers import ValidationError, run_schedule

P = lambda n, b, a=0, p=1: {"name": n, "burst": b, "arrival": a, "priority": p}
ROOT = os.path.join(os.path.dirname(__file__), "..")


class Limits(unittest.TestCase):
    def test_too_many_slices_rejected_fast(self):
        with self.assertRaises(ValidationError) as c:
            run_schedule([P("A", 100000), P("B", 100000), P("C", 100000)], "RR", 1)
        self.assertIn("Хэт олон зүсмэл", c.exception.errors[0])

    def test_worst_case_priority_rr_rejected(self):
        with self.assertRaises(ValidationError):
            run_schedule([P(f"P{i}", 100000) for i in range(50)], "PRIORITY_RR", 1)

    def test_larger_quantum_is_accepted(self):
        r = run_schedule([P("A", 100000), P("B", 100000), P("C", 100000)], "RR", 100)
        self.assertEqual(r["total_time"], 300000)

    def test_slice_limit_not_applied_to_fcfs(self):
        r = run_schedule([P("A", 100000), P("B", 100000)], "FCFS", 1)
        self.assertEqual(len(r["segments"]), 2)

    def test_name_too_long(self):
        with self.assertRaises(ValidationError) as c:
            run_schedule([P("x" * 31, 1)], "FCFS")
        self.assertIn("30 тэмдэгт", c.exception.errors[0])

    def test_cyrillic_name_ok(self):
        r = run_schedule([P("Процесс-1", 2), P("Өргөн_Ү", 3)], "FCFS")
        self.assertEqual([x["name"] for x in r["processes"]], ["Процесс-1", "Өргөн_Ү"])

    def test_cli_handles_utf8_bom(self):
        with tempfile.NamedTemporaryFile("w", suffix=".txt", delete=False, encoding="utf-8-sig") as f:
            f.write("T1, 4, 20\nT2, 2, 25\n")
        try:
            out = subprocess.run([sys.executable, os.path.join(ROOT, "src", "cli.py"), f.name, "FCFS"],
                                 capture_output=True, text=True)
        finally:
            os.unlink(f.name)
        self.assertEqual(out.returncode, 0)
        self.assertNotIn("\ufeff", out.stdout)


if __name__ == "__main__":
    unittest.main()
