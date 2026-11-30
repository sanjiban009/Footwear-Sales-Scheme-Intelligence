"""Regenerate the synthetic workbook and the dashboard's offline data."""
import json
import random
from pathlib import Path
from openpyxl import Workbook
from openpyxl.styles import Font, PatternFill
from openpyxl.utils import get_column_letter

root = Path(__file__).resolve().parent
rng = random.Random(2026)
# Scheme parameters and state demand factors are fictional.
profiles = [
    ("Premium occasion", "Festive bundle", "Brand stores", 2100, 930, .47, .09, .025, 2800),
    ("Premium occasion", "Season-end markdown", "Brand stores", 1950, 970, .22, .24, .06, 2400),
    ("School shoes", "Back-to-school rebate", "Brand stores", 870, 450, .55, .07, .025, 1300),
    ("Everyday comfort", "Multi-pair offer", "Dealer network", 1150, 570, .32, .10, .032, 2100),
    ("Value slippers", "Dealer volume slab", "Dealer network", 310, 155, .59, .10, .018, 1600),
    ("Value slippers", "Stock clearance", "Dealer network", 280, 158, .45, .16, .034, 1000),
    ("Sports & athleisure", "Festive voucher", "Marketplace", 1190, 590, .60, .12, .073, 3100),
    ("Sports & athleisure", "Marketplace flash sale", "Marketplace", 1350, 710, .37, .23, .11, 4500),
    ("Lifestyle sneakers", "Online cashback", "Marketplace", 1480, 730, .51, .14, .078, 3900),
    ("Lifestyle sneakers", "End-of-season offer", "Brand stores", 1590, 790, .43, .15, .048, 2300),
]
markets = [
    ("Delhi", "North", 1.02), ("Uttar Pradesh", "North", 1.23),
    ("Rajasthan", "North", .76), ("Punjab", "North", .78),
    ("West Bengal", "East", 1.05), ("Odisha", "East", .68),
    ("Maharashtra", "West", 1.35), ("Gujarat", "West", .97),
    ("Karnataka", "South", 1.10), ("Tamil Nadu", "South", 1.08),
    ("Telangana", "South", .85), ("Kerala", "South", .76),
]
fields = ["fy_start", "fy_month", "state_ut", "category", "scheme", "channel", "region",
          "baseline_pairs", "sold_pairs", "returned_pairs", "price_ex_gst", "unit_cogs",
          "discount_inr", "activation_inr", "other_variable_inr"]
rows = []
for fy in range(2022, 2026):
    for month in range(1, 13):
        for cat, scheme, channel, price, cogs, lift, discount, returns, activation in profiles:
            for state, region, factor in markets:
                season = [1.02,1.12,1.17,1.08,.91,1.04,1.30,1.35,1.07,.89,.95,1.08][month-1]
                if cat == "School shoes" and month <= 4:
                    season *= 1.38
                base = round(185 * factor * season * (1 + .065 * (fy - 2022)) * rng.uniform(.81, 1.19))
                promo_lift = lift + rng.uniform(-.19,.19) + (.07 if month in (7,8) and "Festive" in scheme else 0)
                sold = round(base * (1 + promo_lift))
                returned = round(sold * returns * rng.uniform(.65,1.45))
                unit_price = round(price * (1 + (fy - 2022) * .029))
                unit_cogs = round(cogs * (1 + (fy - 2022) * .037))
                rows.append([fy, month, state, cat, scheme, channel, region, base, sold, returned, unit_price,
                             unit_cogs, round((sold-returned)*unit_price*discount*rng.uniform(.88,1.12)),
                             round(activation*rng.uniform(.72,1.25)),
                             round(sold*(35 if channel == "Marketplace" else 5)+returned*38)])

data = root / "data"
data.mkdir(exist_ok=True)
(data / "schemes.js").write_text("const fields = " + json.dumps(fields) + ";\nconst facts = " +
    json.dumps(rows, separators=(",",":")) + ";\n")
book = Workbook()
sheet = book.active
sheet.title = "Scheme Facts"
sheet.append(fields)
for row in rows:
    sheet.append(row)
sheet.auto_filter.ref = sheet.dimensions
sheet.freeze_panes = "H2"
notes = book.create_sheet("Definitions")
for entry in [
    ("Field", "Definition"), ("fy_start", "April start year of the Indian financial year"),
    ("fy_month", "1 = April through 12 = March"), ("state_ut", "Indian state or union territory assigned to the synthetic scheme observation"),
    ("region", "Dashboard market grouping for the state or union territory"),
    ("baseline_pairs", "Synthetic expected net pairs without a scheme"),
    ("sold_pairs", "Promoted pairs shipped before returns"), ("returned_pairs", "Pairs returned after shipment"),
    ("price_ex_gst", "Synthetic realized list price before promotion and GST"),
    ("unit_cogs", "Cost per retained pair. Returned units assumed restockable"),
    ("discount_inr", "Total discount applied to retained pairs"),
    ("activation_inr", "Fixed campaign execution cost allocated to the row"),
    ("other_variable_inr", "Incremental channel and return handling costs attributable to the scheme"),
]:
    notes.append(entry)
for tab in book:
    for cell in tab[1]:
        cell.fill = PatternFill("solid", fgColor="102344")
        cell.font = Font(color="FFFFFF", bold=True)
    for column in tab.columns:
        values = [str(cell.value or "") for cell in column]
        tab.column_dimensions[get_column_letter(column[0].column)].width = max(14, max(map(len, values))+3)
book.save(data / "Footwear_Scheme_Dataset.xlsx")
