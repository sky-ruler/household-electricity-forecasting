# Viva Story 01: Environment & Setup (What, How, Why, Where)

## What We Set Up
We built a clean, isolated Python `3.11.9` project workspace at `C:\Users\skyru\Desktop\Projects\MLC Project IX` with dedicated folders for code (`notebooks/`), documentation (`docs/`), results (`outputs/figures/`, `outputs/tables/`), and raw data (`data/raw/`), plus a local virtual environment (`.venv`) and a registered Jupyter kernel (`mlc-p9`).

## How We Set It Up
1. **Hardware & OS Check:** Inspected the machine (Windows 11 Home 64-bit, Intel Core i7-13650HX with 14 cores / 20 logical processors, 23.71 GB total RAM with ~8.0 GB available, ~58.3 GB free disk space).
2. **Python Version Choice:** Even though Python `3.14.3` was the system default, we chose **Python `3.11.9`** inside `.venv` because `3.14` is very new and `3.11.9` guarantees prebuilt, stable wheels for `pandas 3.1.2`, `numpy 2.4.6`, `matplotlib 3.11.2`, `seaborn 0.13.2`, `scikit-learn 1.9.1`, and `jupyter 1.1.1`.
3. **Network / Install Note:** All packages downloaded cleanly over a mobile hotspot connection (~25–717 KB/s) with zero dependency conflicts or C++ compiler errors, taking `613.90 MB` on disk.
4. **Version Control:** Initialized Git on `main` and added `.gitignore` so `.venv/` and the 126.80 MB raw dataset (`household_power_consumption.txt`) are not bloated into Git history.

## Why It Matters (Viva Talking Points)
- **Why `.venv`?** Isolates project libraries so updates or other coursework never break our code, and makes our environment reproducible.
- **Why check RAM before loading data?** With ~8 GB free RAM out of 23.71 GB, loading 2+ million rows takes ~370 MB in pandas (`float64`), so we know to watch memory when creating lag features or training Random Forests.
- **Where is everything stored?** Raw data stays untouched in the project root; audit scripts live in `notebooks/`; tables go to `outputs/tables/`; decisions and notes live in `docs/`.
