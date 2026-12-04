"""Verify stored CEFR evidence against a local official WFF XML.
Usage: python3 scripts/vocabulary/verify-wff.py /path/to/words.xml
Does not infer CEFR or approve new words. Original Vietnamese teaching labels
require semantic review separately from this factual source check.
"""
import hashlib
import json
from pathlib import Path
import re
import sys
import xml.etree.ElementTree as ET
pool = json.loads((Path(__file__).parents[2] / "src/lib/word-families/approved-vocabulary.json").read_text())
source_path = Path(sys.argv[1])
assert hashlib.sha256(source_path.read_bytes()).hexdigest() == pool["source"]["sha256"], "Source changed; review before updating."
clean = lambda s: re.sub("<[^>]+>", "", s).strip()
records = set()
for section in ET.parse(source_path).getroot().iter("section"):
    for word in section.findall("word"):
        records.add((clean(section.findtext("headWord", "")), clean(section.findtext("headWordDescription", "")), word.findtext("name", "").strip(), word.findtext("type", "").strip(), word.findtext("level", "").strip(), clean(word.findtext("description", ""))))
count = 0
for family in pool["families"]:
    for variant in family["variants"]:
        assert variant["cefr"] in ("B1", "B2")
        assert set(variant["accepted"]) == {e["answer"] for e in variant["evidence"]}
        for e in variant["evidence"]:
            assert (e["headword"], e["headword_description"], e["answer"], e["source_pos"], e["cefr"], e["source_sense"]) in records, (family["root"], e)
            assert e["cefr"] in ("B1", "B2")
            count += 1
print(f"Verified {count} form/POS/sense CEFR records across {len(pool['families'])} roots; no inferred levels.")
