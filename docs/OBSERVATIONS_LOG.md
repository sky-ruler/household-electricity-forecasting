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
