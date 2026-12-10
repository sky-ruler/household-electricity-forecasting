# Learning & Viva Preparation Guide — Group G.N-9

Plain-language explanations and viva talking points for core machine learning concepts used in **Project 9: Household Electricity Consumption Prediction**.

---

## 1. Regression
- **Plain-Language Explanation:** Regression is a type of supervised machine learning where the computer learns to predict a **continuous number** (like `1.45 kW` of electricity, house price, or temperature) rather than a category/label (like "spam" or "not spam", which is classification).
- **In Our Project:** Our target `Global_active_power` is a continuous measurement in kilowatts, so predicting it is a regression problem.
- **Viva Talking Point:** *"We use regression because our target variable, `Global_active_power`, is a continuous numerical quantity measured in kilowatts, not a discrete category."*

## 2. Time Series Data
- **Plain-Language Explanation:** Time series data is a sequence of measurements recorded in **chronological order** over time (for example, every minute, hour, or day). Unlike a normal spreadsheet where rows are independent people or houses, in time series data **each row depends on what happened just before it** (e.g., electricity usage at 7:01 PM is closely related to 7:00 PM).
- **In Our Project:** The dataset records household electricity usage minute-by-minute over nearly four years, so order matters and patterns repeat daily and seasonally.
- **Viva Talking Point:** *"Our dataset is a time series where observations are ordered by timestamp. Because consecutive rows are correlated in time, we cannot treat rows as independent samples."*

## 3. Chronological vs. Random Split
- **Plain-Language Explanation:** A **random split** shuffles all rows like a deck of cards and puts 80% in training and 20% in testing. A **chronological split** keeps time in order: the earlier 80% of dates go into training, and the later 20% go into testing.
- **Why It Matters:** If you shuffle time series data randomly, the model can "peek" at 7:02 PM in training to guess 7:01 PM in testing—that is cheating! In real life, we only have past data to predict the future.
- **Viva Talking Point:** *"We use a chronological train-test split—training on earlier dates and testing on later dates—because a random split would let the model learn from future timestamps and give unrealistically high accuracy."*

## 4. Data Leakage
- **Plain-Language Explanation:** Data leakage happens when information from outside the training data—especially from the **future** or from **variables that directly give away the answer**—accidentally sneaks into the model during training. This makes test scores look amazing in the lab, but the model fails in the real world.
- **In Our Project (Two Types of Leakage to Avoid):**
  1. **Preprocessing leakage:** Computing averages, missing-value fills, or scaling parameters on the whole dataset before splitting (must fit only on the training set!).
  2. **Feature / physical-formula leakage:** `Global_intensity` (current in amps) and `Voltage` at the exact same timestamp are linked to `Global_active_power` by the electrical power formula ($P \approx V \times I / 1000$). Using same-time `Global_intensity` to predict `Global_active_power` is trivial leakage, which is why our primary model uses **lagged (past) features** to forecast future consumption.
- **Viva Talking Point:** *"We prevent both preprocessing leakage—by splitting chronologically before fitting any imputer or scaler—and feature leakage—by forecasting future power from lagged past values instead of same-timestamp `Global_intensity`."*

## 5. Evaluation Metrics: MAE, MSE, RMSE, $R^2$, and Adjusted $R^2$
- **MAE (Mean Absolute Error):** The average of $|y_{\text{actual}} - y_{\text{predicted}}|$. Easy to interpret because it is in the same unit as the target (kilowatts) and treats all errors equally.
- **MSE (Mean Squared Error):** The average of $(y_{\text{actual}} - y_{\text{predicted}})^2$. Squaring punishes large errors much more heavily than small ones, though its unit is $\text{kW}^2$.
- **RMSE (Root Mean Squared Error):** $\sqrt{\text{MSE}}$. Brings the unit back to kilowatts (like MAE) while still penalizing big mistakes more than MAE does.
- **$R^2$ (Coefficient of Determination):** Measures what fraction of the variance in actual electricity usage our model explains (1.0 is perfect, 0.0 is no better than always guessing the average).
- **Adjusted $R^2$:** A modified version of $R^2$ that **penalizes adding extra features that do not actually help**. While normal $R^2$ never decreases when you add more columns, Adjusted $R^2$ only goes up if the new feature improves the model more than expected by chance.
- **Viva Talking Point:** *"MAE and RMSE tell us the average error in kilowatts (with RMSE penalizing large spikes more), while $R^2$ and Adjusted $R^2$ tell us how much variance we explain—with Adjusted $R^2$ ensuring we don't artificially inflate scores by adding useless features."*

## 6. Feature Scaling (Linear Regression vs. Decision Trees / Random Forests)
- **Plain-Language Explanation:** Feature scaling puts different numerical columns (for example, `Voltage` around 240 V vs. `Sub_metering_1` around 0–40 Wh) onto a similar numerical range (such as mean 0, standard deviation 1).
- **Why Linear Regression Needs It:** Linear Regression (especially with regularization or gradient-based solvers) multiplies each feature by a weight. Features with huge numbers can dominate or distort weight updates and make interpretation/optimization unstable unless scaled.
- **Why Decision Trees & Random Forests Do NOT Need It:** Trees split data using yes/no threshold questions like `"Is Voltage > 238.5?"`. Multiplying or shifting a column's scale does not change the order of values, so the tree makes the exact same splits!
- **Viva Talking Point:** *"Linear models are sensitive to feature magnitudes because they combine weighted sums, so we fit a scaler on the training set for them. Tree-based models like Decision Trees and Random Forests only care about threshold ordering, so they are scale-invariant."*

## 7. Virtual Environment & Reproducible Dependencies
- **Plain-Language Explanation:** A virtual environment (`.venv`) is an isolated, self-contained folder inside your project that holds its own copy of Python and its own installed libraries (`pandas`, `scikit-learn`, etc.). It is completely separate from the global Python installed on your computer.
- **Why We Isolate Project Packages:** Different projects often need different versions of Python or libraries (for example, our project uses Python `3.11.9` in `.venv` instead of the system's newer `3.14.3` so all ML libraries install smoothly from prebuilt wheels). Keeping packages inside `.venv` prevents one project's updates from breaking another project and ensures anyone running our code gets the exact same environment.
- **Viva Talking Point:** *"We created a local `.venv` with Python 3.11.9 so all our data science libraries are isolated, stable, and reproducible without conflicting with other Python versions or projects on the machine."*

## 8. Resampling Time Series
- **Plain-Language Explanation:** Resampling changes the time step of a time series—for example, combining 60 one-minute readings into 1 hourly reading (downsampling).
- **In Our Project:** We downsampled 1-minute readings to `1h` using the **mean** for power/voltage/current and the **sum** for sub-meterings (Watt-hours), requiring at least 30 valid minutes (`min_count=30`) so half-empty hours are not distorted.
- **Viva Talking Point:** *"Hourly resampling reduces minute-level noise and frames a practical 1-hour-ahead forecasting problem, while requiring at least 30 valid minutes per hour prevents partial outages from skewing hourly totals."*

## 9. Lagged & Rolling Features
- **Plain-Language Explanation:** A **lag feature** is a past value (like electricity usage 1 hour ago or 24 hours ago) used to predict the future. A **rolling feature** summarizes a recent window of time (like the average or standard deviation over the last 3 hours).
- **In Our Project:** We compute lags (`1h`, `2h`, `3h`, `24h`, `168h`) and rolling stats (`3h` mean/std, `24h` mean) on a **strictly contiguous hourly clock grid** so a lag never accidentally jumps across a multi-day outage.
- **Viva Talking Point:** *"Lags give the model memory of recent usage, yesterday's same hour, and last week's same hour—and computing them on a continuous hourly grid guarantees outages never corrupt the time offset."*

## 10. Cyclical Encoding with Sin/Cos
- **Plain-Language Explanation:** Hours of the day (0 to 23) wrap around in a circle: 23:00 (11 PM) is only 1 hour away from 00:00 (midnight), even though the numbers 23 and 0 look far apart to a linear model. By converting `hour` into `sin(2π·hour/24)` and `cos(2π·hour/24)`, 23:00 and 00:00 sit right next to each other.
- **In Our Project:** We apply `sin`/`cos` encoding to `hour` (24h cycle), `day_of_week` (7d cycle), and `month` (12m cycle) for the target timestamp `t + 1h`.
- **Viva Talking Point:** *"Sine and cosine encoding preserves the circular continuity of time—so linear models understand that 11 PM is right next to midnight and December is right next to January."*

## 11. Exploratory Data Analysis (EDA) & Avoiding Test Peeking
- **Plain-Language Explanation:** EDA means summarizing and plotting your data (averages, extremes, correlations, and trends) before building models so you understand what is happening. **Test peeking** is looking at the test set during EDA, which can subconsciously bias your feature choices.
- **In Our Project:** We ran EDA (`notebooks/02_eda_and_plots_part1.py`) strictly on `train_1h.csv` (`23,576` rows), leaving validation and test untouched.
- **Viva Talking Point:** *"We performed EDA exclusively on the training split so our insights about evening peaks and winter seasonality never leak information from the 2010 validation or test periods."*

## 12. Seasonality & Daily Load Profiles
- **Plain-Language Explanation:** **Daily load profile** is how electricity usage rises and falls over 24 hours (low at night, high at breakfast and dinner). **Seasonality** is how usage shifts across months of the year (higher in winter for heating/lighting, lower in summer).
- **In Our Project:** In the training set, usage bottoms out at `03:00` (`0.44 kW`), peaks at `21:00` (`1.92 kW`), and is nearly 3× higher in December (`1.52 kW`) than in August (`0.57 kW`).
- **Viva Talking Point:** *"Our EDA confirmed strong daily and yearly seasonality—evening peaks at 8–9 PM and winter peaks in December–January—which directly justifies our `hour_sin/cos`, `month_sin/cos`, `lag_24h`, and `lag_168h` features."*

## 13. Bias-Variance Tradeoff & Overfitting
- **Plain-Language Explanation:** **Underfitting (high bias)** happens when a model is too simple to capture real patterns (like a straight line trying to fit complex evening spikes). **Overfitting (high variance)** happens when a model is too flexible and memorizes random noise in the training set instead of general patterns.
- **In Our Project:** An unpruned `DecisionTree` (`max_depth=None, min_samples_leaf=1`) achieved `Train_RMSE = 0.0000` (100% memorization!) but scored `Val_RMSE = 0.8170` (`R2 = 0.1581`). Pruning it to `max_depth=8, min_samples_leaf=50` raised `Train_RMSE` to `0.5514` while slashing `Val_RMSE` to `0.5650`.
- **Viva Talking Point:** *"We proved overfitting directly on our validation split: an unpruned Decision Tree memorized the training set with zero error but collapsed on validation, whereas limiting tree depth and leaf size dramatically improved generalization."*

## 14. Tree Ensembles vs. Linear Models
- **Plain-Language Explanation:** **Linear models** (`LinearRegression`, `Ridge`) add up weighted features in a straight line—great as a fast baseline, but they struggle with non-linear interactions (e.g., "if it's 8 PM AND winter AND water heater was just on"). **Tree ensembles** combine many decision trees: **Random Forest** averages many deep trees in parallel (bagging) to reduce variance, while **Gradient Boosting** (`HistGradientBoostingRegressor`) builds shallow trees sequentially, each fixing the previous trees' mistakes.
- **Viva Talking Point:** *"Gradient Boosting outperformed Random Forest and Linear/Ridge models on validation (`RMSE 0.5127` vs `0.5227` and `0.5777`) because sequential tree boosting captures non-linear interactions between time-of-day and appliance usage."*

## 15. Adjusted $R^2$ & Feature Selection
- **Plain-Language Explanation:** Normal $R^2$ always stays the same or goes up when you add more input columns—even random junk columns! **Adjusted $R^2$** adds a mathematical penalty for the number of features $p$ relative to sample size $n$, so it only increases if a new feature improves predictions more than chance.
- **In Our Project:** Adding features from `F1` (5) -> `F2` (8) -> `F3` (18) -> `F4` (23) raised `Adjusted_R2` from `0.5825` -> `0.5850` -> `0.6356` -> `0.6669`, proving every feature group earns its keep.
- **Viva Talking Point:** *"We used Adjusted $R^2$ alongside RMSE on the validation set to verify that all 23 features genuinely improved forecasting accuracy rather than inflating $R^2$."*

## 16. Residuals & Error Analysis
- **Plain-Language Explanation:** A **residual** is simply `Actual − Predicted` for each hour. If a model is unbiased, residuals should cluster symmetrically around `0.0 kW`. A positive residual (`> 0`) means the household used *more* power than predicted (e.g., an unexpected oven/heater spike); a negative residual (`< 0`) means it used *less* than predicted.
- **In Our Project:** On `test_1h.csv`, our winning model has `mean residual = -0.0237 kW` (almost zero bias) and `std = 0.4435 kW`, with a light positive tail (`max = +3.5303 kW`) during sudden appliance spikes.
- **Viva Talking Point:** *"Our residual distribution is centered right near zero (`-0.024 kW`), showing no systematic bias, while the positive tail reflects unpredictable sudden appliance turn-ons."*

## 17. Test Set Discipline & Leakage Proof
- **Plain-Language Explanation:** **Test set discipline** means locking the test set away until every modeling decision is final, then evaluating **once**—so you never tune hyperparameters to the test set. **Leakage proof** means showing experimentally what happens if a leaky variable sneaks in.
- **In Our Project:** Same-hour estimation *with* `Global_intensity` gives `R² = 0.9991` (`RMSE = 0.021 kW`) because of $P \approx V \times I / 1000$, whereas removing it drops same-hour `R²` to `0.8395`, and honest 1h-ahead forecasting scores `R² = 0.6087` (`RMSE = 0.444 kW`).
- **Viva Talking Point:** *"We evaluated on `test_1h.csv` exactly once after locking hyperparameters on validation, and proved that excluding same-hour `Global_intensity` prevents trivial `0.999` physics-law leakage."*

## 18. Reproducible Notebooks & Top-to-Bottom Execution
- **Plain-Language Explanation:** Running cells out of order in Jupyter can hide bugs if variables from deleted cells stay in memory. **Top-to-bottom execution from a clean start** (using `jupyter nbconvert --execute`) restarts Python from scratch and runs cell 1 through the last cell in order, with a fixed `RANDOM_STATE = 42`.
- **In Our Project:** `notebooks/Project_9_Household_Electricity_Prediction.ipynb` runs cleanly from start to finish on our `mlc-p9` kernel (`nbconvert --execute`) with embedded outputs and all 6 plots.
- **Viva Talking Point:** *"We verified our notebook by executing it top-to-bottom in a fresh kernel via `nbconvert` with fixed random seeds (`RANDOM_STATE = 42`), guaranteeing anyone can reproduce our exact numbers."*

---

## Stage 8: Cross-Validation, Target Transforms & Ensembling (Any-Day/Time Upgrade)

- **TimeSeriesSplit (Chronological Cross-Validation)** — *Depth: Medium.* Splitting training+validation data into multiple past-trains-future folds so every fold respects time order and never leaks future rows into the past.
- **Out-of-Fold (OOF) Predictions** — *Depth: Light.* Collecting predictions on each validation fold from models that never saw that fold during training, so ensemble weights can be checked honestly.
- **log1p / expm1 Target Transform (`TransformedTargetRegressor`)** — *Depth: Medium.* Power usage is right-skewed (mostly low, occasional big spikes); training on $\log(1 + y)$ stabilizes variance and improves $R^2$ when inverted back with $e^{\hat{y}} - 1$.
- **VotingRegressor Ensemble (`HistGradientBoosting` + `ExtraTrees` + `RandomForest` + `MLP`)** — *Depth: Medium.* Combining diverse model families (boosted trees, randomized trees, neural network) reduces individual model errors and beats every single model alone.
- **Viva Talking Point:** *"We tuned our 30-feature Any-Day/Time ensemble using 5-fold `TimeSeriesSplit` on `train+val` only (OOF $R^2 = 0.8761$), then tested it once on the held-out test set to reach $R^2 = 0.8813$ (`88.13%`, with `81.77%` of predictions within `±0.25 kW`) and zero `Global_intensity` leakage."*
