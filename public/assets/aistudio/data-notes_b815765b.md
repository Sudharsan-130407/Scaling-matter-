# orders.csv: fictional practice data

Sixty invented orders from Sample Courier B.

| Column | Meaning |
|---|---|
| OrderID | Practice label B01 to B60 |
| Stops | Deliveries made earlier on the same route (0 to 8) |
| TrafficLevel | 1 (quiet roads) to 5 (very busy roads) |
| WeightG | Parcel weight in grams |
| Late | yes or no |

StandardScaler turns each column into "how many standard deviations from the column mean", so every feature is measured on a similar scale.

Local option without Colab: install Python 3, run `python -m pip install pandas scipy scikit-learn matplotlib notebook`, then start `jupyter notebook` in this folder.
