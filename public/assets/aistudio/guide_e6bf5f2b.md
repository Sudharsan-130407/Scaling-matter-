Download the self-contained starter pack by opening https://api.edbytes.in/api/v1/public/curriculum/TASK-AIM-03/starter.zip in your browser. Extract it and read START-HERE.md. All practice records and examples in the pack are synthetic.

Preparation: Google Colab (free Google account) or local Python 3 with pandas and scikit-learn. No paid plan or API key; knowing how a distance is measured helps. Estimated hands-on time: 2–3 hours. Downloads, installations and final rendering may need additional time; take breaks and ask support if setup fails.

Open the named starting files described in START-HERE.md. Keep an untouched copy and save your own work in a separate folder. EXAMPLE-OUTPUT.md explains the target result without replacing your own work.

Required check 1: Report the minimum and maximum of Stops, TrafficLevel and WeightG and name the feature that will dominate a distance calculation.

Required check 2: Split with test_size=0.3, random_state=2 and stratify on Late, then report test accuracy of KNeighborsClassifier(n_neighbors=5) on raw features.

Required check 3: Build a Pipeline of StandardScaler and the same classifier, fit it on the training rows only and report its test accuracy.

Required check 4: Explain the accuracy change and why the scaler must learn its mean and spread from the training rows only.

Use PASS-CHECKLIST.md to verify only the required checks. Optional stretch: Try MinMaxScaler, and separately drop WeightG, then compare every test accuracy in one small table. Skipping stretch work does not reduce completion eligibility.

Test one ordinary case and one relevant boundary or failure case using dummy data. Explain what you changed and one thing you learned; do not upload real passwords, tokens, contact lists or patient/financial records.

Submit One view-only Google Colab link to your notebook with both accuracies and your explanation, or a view-only Google Drive link to the .ipynb file. Put any companion link in the note. Confirm view-only access in a private browser window; public social posting and a public GitHub account are not compulsory. Video evidence must be a Google Drive view-only link; YouTube links are not accepted for this task. Pending or approved evidence stays locked until a mentor requests a revision.
