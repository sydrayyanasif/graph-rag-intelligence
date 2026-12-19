import unittest

import experiment as e


class Tests(unittest.TestCase):
    def test_link(self):
        idx = e.index(e.load()["docs"])
        self.assertIn("cedar", dict(e.search(idx, "Atlas satellite imagery", k=2)))

    def test_empty(self):
        self.assertEqual(e.search(e.index(e.load()["docs"]), ""), [])

    def test_citation(self):
        self.assertIn("[reed]", e.answer(e.load()["docs"], [("reed", 1)]))
