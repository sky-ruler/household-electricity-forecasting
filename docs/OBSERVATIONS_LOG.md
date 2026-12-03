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
