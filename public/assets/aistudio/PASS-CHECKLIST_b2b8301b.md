# Required checks
- [ ] Report the minimum and maximum of Stops, TrafficLevel and WeightG and name the feature that will dominate a distance calculation.
- [ ] Split with test_size=0.3, random_state=2 and stratify on Late, then report test accuracy of KNeighborsClassifier(n_neighbors=5) on raw features.
- [ ] Build a Pipeline of StandardScaler and the same classifier, fit it on the training rows only and report its test accuracy.
- [ ] Explain the accuracy change and why the scaler must learn its mean and spread from the training rows only.

Optional, not required for approval: Try MinMaxScaler, and separately drop WeightG, then compare every test accuracy in one small table.
