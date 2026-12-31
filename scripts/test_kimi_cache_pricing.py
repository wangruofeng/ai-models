import importlib.util
import json
from pathlib import Path
import unittest

ROOT = Path(__file__).resolve().parents[1]
SPEC = importlib.util.spec_from_file_location(
    "catalog_sync", ROOT / ".agents/skills/update-model-catalog/scripts/update_models.py"
)
SYNC = importlib.util.module_from_spec(SPEC)
SPEC.loader.exec_module(SYNC)


class KimiCachePricingTests(unittest.TestCase):
    def test_exact_first_party_cache_write(self):
        rows = SYNC.keyed(json.loads((ROOT / "data.json").read_text())["models"])
        for model_id, five, hour, output in (
            ("kimi-k3.1-pro", 2, 4, 10),
            ("kimi-k3.1-pro-highspeed", 4, 8, 20),
            ("kimi-k3", 3, 6, 15),
        ):
            key = ("moonshotai", model_id)
            with self.subTest(key=key):
                self.assertEqual(SYNC.MANUAL_OVERRIDES[key], {"cw": five})
                row = rows[key]
                self.assertEqual((row["cw"], row["in"], row["out"]), (five, five, output))
                for lang in ("zh", "en"):
                    self.assertIn(f"${five}", row["priceNote"][lang])
                    self.assertIn(f"${hour}", row["priceNote"][lang])
                    self.assertIn("TTL", row["priceNote"][lang])
                self.assertTrue(row["priceNote"]["source"].startswith("https://www.kimi.ai/"))
        self.assertNotIn(("qwen-token-plan", "kimi-k3.1-pro"), SYNC.MANUAL_OVERRIDES)
        self.assertNotIn(("nvidia", "moonshotai/kimi-k3.1-pro"), SYNC.MANUAL_OVERRIDES)

    def test_flash_routes_cache_ttl_and_normalized_china_price(self):
        rows = SYNC.keyed(json.loads((ROOT / "data.json").read_text())["models"])
        for provider, expected_in, expected_out, expected_read, source, five, hour in (
            ("moonshotai", 0.3, 1.2, 0.006, "https://platform.kimi.ai/docs/pricing/chat", "$0.30", "$0.60"),
            ("moonshotai-cn", 0.2991, 1.1966, 0.006, "https://platform.kimi.com/docs/pricing/chat", "¥2", "¥4"),
        ):
            key = (provider, "kimi-k3.2-flash")
            row = rows[key]
            self.assertEqual((row["in"], row["out"], row["cr"], row["cw"]),
                             (expected_in, expected_out, expected_read, expected_in))
            note = row["priceNote"]
            self.assertEqual(note, SYNC.MANUAL_OVERRIDES[key]["priceNote"])
            self.assertEqual(note["source"], source)
            self.assertEqual(note["verifiedAt"], "2026-12-31")
            for lang in ("zh", "en"):
                self.assertIn(five, note[lang])
                self.assertIn(hour, note[lang])
                self.assertIn("TTL", note[lang])
            original = {"p": provider, "id": key[1], "in": expected_in, "out": expected_out, "cr": expected_read, "cw": 0}
            SYNC.apply_manual_overrides(original)
            self.assertEqual(original["cw"], expected_in)
            self.assertEqual(original["priceNote"], note)
            self.assertEqual((original["in"], original["out"], original["cr"]),
                             (expected_in, expected_out, expected_read))
        # The China route keeps the same FX basis as source input, not a
        # permanently frozen USD number or the international price.
        cn = {"p": "moonshotai-cn", "id": "kimi-k3.2-flash", "in": 0.28, "cw": 0}
        SYNC.apply_manual_overrides(cn)
        self.assertEqual(cn["cw"], 0.28)
        for unknown in (None, 0, "Varies"):
            cn["in"] = unknown
            SYNC.apply_manual_overrides(cn)
            self.assertIsNone(cn["cw"])
        other = {"p": "opencode-go", "id": "kimi-k3.2-flash", "in": 0.3, "cw": 0.3}
        self.assertNotIn((other["p"], other["id"]), SYNC.MANUAL_OVERRIDES)
        before = dict(other)
        SYNC.apply_manual_overrides(other)
        self.assertEqual(other, before)
        self.assertEqual(rows[("opencode-go", "kimi-k3.2-flash")]["cw"], 0.3)

    def test_gemini_flash_cross_year_exact_routes(self):
        rows = SYNC.keyed(json.loads((ROOT / "data.json").read_text())["models"])
        for provider in ("google", "google-vertex"):
            for version in ("3.6", "3.7", "3.8"):
                key = (provider, f"gemini-{version}-flash")
                with self.subTest(key=key):
                    row = rows[key]
                    self.assertEqual((row["in"], row["out"], row["cr"], row["cw"]), (1.5, 7.5, 0.15, 0))
                    note = row["priceNote"]
                    self.assertEqual(SYNC.MANUAL_OVERRIDES[key], {"priceNote": note})
                    self.assertEqual(note["verifiedAt"], "2026-12-31")
                    for lang in ("zh", "en"):
                        for marker in ("2026-12-31", "2027-01-01", "$0.75/$3.75/$0.075", "$1.50/$7.50/$0.15", "Standard"):
                            self.assertIn(marker, note[lang])
                        self.assertEqual("2027-01-28" in note[lang], provider == "google-vertex" and version in ("3.6", "3.7"))
                        self.assertEqual("2026-11-19" in note[lang], provider == "google-vertex" and version == "3.6")
                        self.assertEqual("Global" in note[lang], provider == "google-vertex")
                    if provider == "google" and version == "3.7":
                        self.assertIn("API 请求自动转至 3.8", note["zh"])
                        self.assertIn("API requests route to 3.8", note["en"])
                        self.assertIn("https://aistudio.google.com/docs/models/gemini-3.7-flash", note["references"])
                        self.assertTrue(note["source"].endswith("#gemini-3.8-flash"))
                    fixture = {k: row[k] for k in ("p", "id", "in", "out", "cr", "cw")}
                    SYNC.apply_manual_overrides(fixture)
                    self.assertEqual(fixture["priceNote"], note)
                    self.assertEqual((fixture["in"], fixture["out"], fixture["cr"], fixture["cw"]), (1.5, 7.5, 0.15, 0))
        self.assertNotIn(("google", "gemini-3.8-flash-lite"), SYNC.MANUAL_OVERRIDES)
        self.assertNotIn(("opencode", "gemini-3.8-flash"), SYNC.MANUAL_OVERRIDES)
