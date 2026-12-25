"""Check address links and the coordinate conversion against the parcel layer."""
from math import hypot
import re
import unittest

import addresses


class AddressTests(unittest.TestCase):
    def setUp(self):
        self.addresses = addresses.rows(addresses.TABLE)
        self.linked, self.points, self.skipped = addresses.link(
            self.addresses, addresses.rows(addresses.PARCELS))

    def test_every_address_is_searchable(self):
        self.assertEqual(self.skipped, 0)
        self.assertEqual(len(self.linked) + len(self.points), len(self.addresses))

    def test_points_match_state_plane_parcels(self):
        # A loc_id is a point in its parcel, written in state-plane feet.
        lots = {label: loc for label, loc, _ in self.linked}
        gaps = []
        for a in self.addresses[::50]:
            if a["full_addr"] in lots:
                x, y = map(int, re.fullmatch(r"[A-Z]_(\d+)_(\d+)", lots[a["full_addr"]]).groups())
                u, v = addresses.local(float(a["latitude"]), float(a["longitude"]))
                gaps.append(hypot(u + addresses.ORIGIN[0] - x, v + addresses.ORIGIN[1] - y))
        gaps.sort()
        self.assertGreater(len(gaps), 300)
        self.assertLess(gaps[len(gaps) // 2], 40)


if __name__ == "__main__":
    unittest.main()
