# TAKARAN supplemental registry — USDA FoodData Central, October 2026

Source [USDA Agricultural Research Service, FoodData Central, Global Branded Food Products Database](https://fdc.nal.usda.gov/download-datasets/), branded food CSV released 2026-10-29. [CC0 1.0](https://fdc.nal.usda.gov/). [Data documentation](https://fdc.nal.usda.gov/GBFPD_Documentation/). Industry-provided labels, standardized per 100 g by USDA for retained products. Market US. Do not infer equivalent nutrient values for a similarly named Indonesian variant. No label buffer or meal adjustment. Match exact product and verify current packaging before use.

## Build and verify

Use Python 3.12 with DuckDB 2.0.1 installed in an isolated build environment. From a clean working directory containing the three scripts, run the following with TAKARAN_FOODS set to the existing catalog.

```sh
curl -fLSs https://fdc.nal.usda.gov/fdc-datasets/FoodData_Central_branded_food_csv_2026-10-29.zip -o branded.zip
echo '8083c1ee3d64d34b2ce5339bfca691b5c46cc675e51a938a64cb7c7eb9eab5e5  branded.zip' | sha256sum -c -
unzip -j branded.zip '*/food.csv' '*/food_nutrient.csv' '*/branded_food.csv' '*/nutrient.csv'
python extract.py
TAKARAN_FOODS=/absolute/path/to/public/foods.json python build.py
python verify.py
```

Run python pack.py and publish only its catalog directory under public/catalog. Never ship the temporary files. Build input foods.json SHA256 497df521c965e87c5598d1954809afa42f8b925851f544c1191eb39661348457.

## Rules and limits

2,010,212 source revisions. Retain latest published US record per left-padded GTIN using publication date, modification date and FDC ID, then exclude discontinued entries, non-gram or ambiguous units, missing brand/product, invalid GTIN checksums, incomplete macros/energy and implausible quantities. Protein, fat, carbohydrates and energy are USDA nutrient IDs 1003, 1004, 1005 and 1008. Use original declared values. Reject macro mass above 100 g or energy discrepancy greater than max(20 kcal, 10% of published energy). Filter potential non-food categories and deduplicate normalized brand plus title after removing common package-weight and size terms. Include the first 100,000 qualifying identities in deterministic descending publication order with FDC ID as tiebreaker. A retained SKU has one GTIN and one FDC revision. Stable local product ID should be based on GTIN14 rather than revision. Each emitted file includes arrays in the order described by usda-index.json. Retrieve source details by FDC ID.

Automated checks do not prove product availability today, lab accuracy, human approval, or complete semantic deduplication across renamed products. Packages with different wording can still represent the same food. Excludes mL-based items. Count independently from the 46,465 historical raw records. This is a US packaged-product subset of the broader Indonesia-first plan. No nationwide merchant coverage or final PRD sign-off is implied.
