# Observations & Anomaly Log — Group G.N-9

A running log of every subtle finding, data quirk, missing-value pattern, and hardware/software note discovered during the project for the final report and viva.

---

## Stage 1: Workspace & Environment Inspection (2026-12-04)

### Hardware & OS
- **Workspace Path:** `C:\Users\skyru\Desktop\Projects\MLC Project IX`
- **OS:** Microsoft Windows 11 Home Single Language (64-bit, Build 26300)
- **CPU:** 13th Gen Intel(R) Core(TM) i7-13650HX (14 cores, 20 logical processors)
- **RAM:** 23.71 GB total physical RAM; 8.09 GB available at inspection time (~15.6 GB already in use by OS/background apps — worth noting before loading 2M+ row DataFrames or training large Random Forests).
- **Disk:** C: drive has 63.34 GB free out of 474.71 GB total (plenty of space for the 126.80 MB dataset and outputs).

### Software & Python Environment
- **Git:** `git version 2.54.0.windows.1` (installed and working).
- **Default Python (`python` on PATH):** Python 3.14.3 (`C:\Python314\python.exe`).
- **Secondary Python (`py -3.11`):** Python 3.11.9 (`C:\Users\skyru\AppData\Local\Programs\Python\Python311\python.exe`).
- **Installed Packages (Python 3.14.3):**
  - `numpy`: `2.4.3`
  - `pandas`: **NOT INSTALLED**
  - `matplotlib`: **NOT INSTALLED**
  - `seaborn`: **NOT INSTALLED**
  - `scikit-learn`: **NOT INSTALLED**
  - `jupyter` / `notebook` / `jupyterlab`: **NOT INSTALLED** (`jupyter` CLI not found on PATH)
- **Installed Packages (Python 3.11.9):** None of the data science packages (`pandas`, `numpy`, `matplotlib`, `seaborn`, `scikit-learn`, `jupyter`) are installed yet.
- **Note / Risk:** Python 3.14.3 is very recent; before installing packages in Stage 2, we should verify prebuilt wheel availability or consider creating a project virtual environment (`.venv`) using Python 3.11.9 or 3.14.3 so all dependencies install cleanly without needing C/C++ build tools.

### Raw Dataset Discovery
- **File Found:** `C:\Users\skyru\Desktop\Projects\MLC Project IX\household_power_consumption.txt`
- **Size:** 132,960,755 bytes (126.80 MB)
- **Other Workspace File:** `ML_Project_Catalogue_for_Students.pdf` (458,236 bytes) is also present in the workspace root.
- **Handling Note:** The raw `.txt` file is currently in the workspace root and has NOT been modified, renamed, or moved.

---

## Stage 2: Stable Virtual Environment on Python 3.11.9 (2026-12-04)

### Virtual Environment & Package Installation
- **Virtual Environment:** `C:\Users\skyru\Desktop\Projects\MLC Project IX\.venv` created using Python `3.11.9` (`C:\Users\skyru\AppData\Local\Programs\Python\Python311\python.exe`).
- **Pip Upgrade:** Upgraded `pip` from `24.0` to `26.3` inside `.venv`.
- **Installed Core Package Versions (all verified via import inside `.venv`):**
  - `pandas`: `3.1.2`
  - `numpy`: `2.4.6`
  - `matplotlib`: `3.11.2`
  - `seaborn`: `0.13.2`
  - `scikit-learn`: `1.9.1` (plus `scipy 1.17.1`, `joblib 1.6.0`, `threadpoolctl 3.8.0`)
  - `ipykernel`: `7.4.0`
  - `jupyter`: `1.1.1` (`jupyterlab 4.6.7`, `nbconvert 7.17.2`)
  - `notebook`: `7.6.5`
- **Pip Warnings / Notices:** No dependency conflicts or build errors occurred; all packages installed cleanly from prebuilt `win_amd64` / `py3-none-any` wheels. Download speeds were modest (~25 KB/s to ~717 KB/s), so the full install took several minutes.
- **Jupyter Kernel:** Registered `mlc-p9` (`"Python 3.11 (MLC Project 9)"`) in `C:\Users\skyru\AppData\Roaming\jupyter\kernels\mlc-p9`.

### Disk & Memory Notes
- **`.venv` Size:** `613.90 MB` on disk.
- **Disk Space:** `C:` free disk space went from `63.34 GB` (Stage 1) to `58.29 GB` (Stage 2) due to `.venv` and pip's download cache.
- **Memory:** `7.99 GB` available RAM out of `23.71 GB` total. Keep memory usage in mind when loading the 2M+ row dataset into `pandas` (using `float32` or explicit dtypes if needed).

---

## Stage 3: Raw Dataset Audit (2026-12-04)

### Dimensions, Memory & Chronology
- **Script:** `notebooks/00_raw_data_audit.py` (read-only; `household_power_consumption.txt` untouched).
- **Summary Table:** `outputs/tables/01_raw_data_audit.csv`.
- **Shape:** `2,075,259` rows × `9` columns (`Date`, `Time`, `Global_active_power`, `Global_reactive_power`, `Voltage`, `Global_intensity`, `Sub_metering_1`, `Sub_metering_2`, `Sub_metering_3`).
- **RAM Footprint (`deep=True`):** `369.99 MB` (`387,965,784` bytes) with `Date`/`Time` as `str` and numeric columns as `float64`.
- **Date Range:** `2006-12-16 17:24:00` to `2010-11-26 21:02:00`.
- **Chronological Integrity:** Strictly monotonic increasing (`True`), `0` duplicate timestamps, `0` duplicate rows, `0` skipped minutes (`2,075,258` transitions, all exactly 1 minute).

### Missing Values (`?`) & Outage Blocks
- **Missing Count:** Exactly `25,979` rows (`1.2518%`) have `?` in **all 7 numeric columns simultaneously**; `Date` and `Time` have `0` missing values.
- **Contiguous Outages:** `71` contiguous missing blocks total. Longest blocks:
  - `2010-08-17 21:02:00` to `2010-08-22 21:27:00` (`7,226` mins / `120.4` hrs)
  - `2010-09-25 03:56:00` to `2010-09-28 19:12:00` (`5,237` mins / `87.3` hrs)
  - `2007-04-28 00:21:00` to `2007-04-30 14:23:00` (`3,723` mins / `62.0` hrs)
  - `2009-06-13 00:30:00` to `2009-06-15 07:34:00` (`3,305` mins / `55.1` hrs)
  - `2010-01-12 14:53:00` to `2010-01-14 19:01:00` (`3,129` mins / `52.1` hrs)
- **Stage 4 Implication:** `2010-08` and `2010-09` have large multi-day outages near the end of the dataset (likely in the chronological test set), so we must handle missing blocks carefully without leaking across time.

### Summary Statistics & Leakage Verification
- **Negative Values:** `0` across all 7 numeric columns.
- **`Global_active_power`:** `min = 0.076`, `median = 0.602`, `mean = 1.091615`, `max = 11.122`, `std = 1.057294` kW (right-skewed).
- **Pearson Correlations with `Global_active_power`:** `Global_intensity = 0.998889` (physics-formula leakage confirmed), `Sub_metering_3 = 0.638555`, `Sub_metering_1 = 0.484401`, `Sub_metering_2 = 0.434569`, `Voltage = -0.399762`, `Global_reactive_power = 0.247017`.
