# Viva Story 03: Preprocessing & Splitting (Placeholder — To Be Completed in Stage 4)

> **Status:** Pending Stage 4 execution.  
> Chronological train-test split boundaries, missing-value (`?`) handling (e.g., outage block treatment vs. imputation), resampling/lag-feature engineering, and scaler fitting rules will be documented here once implemented and verified.

## Key Constraints Already Locked In
- **Chronological Split First:** Split past (train) vs. future (test) **before** any imputation, lag target filtering, or scaling.
- **No Future Leakage:** Never fit scalers or imputers on the test set; never use future rows to fill past gaps.
- **Audit Note for Stage 4:** `2010-08` (`7,226` missing mins) and `2010-09` (`5,237` missing mins) sit near the end of the timeline and will likely fall inside the chronological test split.
