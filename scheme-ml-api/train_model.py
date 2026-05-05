
import pandas as pd
import numpy as np
from sklearn.ensemble import RandomForestClassifier
from sklearn.preprocessing import LabelEncoder
from sklearn.model_selection import train_test_split
from sklearn.metrics import accuracy_score, classification_report
import pickle

# 1. Load the dataset
df = pd.read_csv('dataset.csv')

# 2. Columns to use as input features
FEATURES = [
    'Age', 'Monthly_Income_INR', 'Num_Dependents', 'Years_At_Address',
    'Gender', 'State', 'Rural_Urban', 'BPL_Card', 'Ration_Card',
    'Aadhar_Linked', 'Has_Bank_Account', 'Disability', 'Chronic_Illness',
    'Lives_Alone', 'Widow_Widower', 'Family_Support', 'Land_Ownership',
    'Education_Level', 'Applied_Before', 'Scheme_Name'
]

# 3. Encode text columns into numbers
TEXT_COLS = [
    'Gender', 'State', 'Rural_Urban', 'BPL_Card', 'Ration_Card',
    'Aadhar_Linked', 'Has_Bank_Account', 'Disability', 'Chronic_Illness',
    'Lives_Alone', 'Widow_Widower', 'Family_Support', 'Land_Ownership',
    'Education_Level', 'Applied_Before', 'Scheme_Name'
]

encoders = {}
for col in TEXT_COLS:
    le = LabelEncoder()
    df[col] = le.fit_transform(df[col].astype(str))
    encoders[col] = le

# 4. Split data
X = df[FEATURES]
y = df['Approved']
X_train, X_test, y_train, y_test = train_test_split(X, y, test_size=0.2, random_state=42)

# 5. Train Random Forest model
model = RandomForestClassifier(n_estimators=100, random_state=42)
model.fit(X_train, y_train)

# 6. Print accuracy
y_pred = model.predict(X_test)
print(f'Accuracy: {accuracy_score(y_test, y_pred)*100:.1f}%')
print(classification_report(y_test, y_pred))

# 7. Save model and encoders
pickle.dump(model, open('scheme_model.pkl', 'wb'))
pickle.dump(encoders, open('label_encoders.pkl', 'wb'))
print('Model saved as scheme_model.pkl')
print('Encoders saved as label_encoders.pkl')
