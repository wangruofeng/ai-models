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
