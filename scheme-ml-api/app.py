from flask import Flask, request, jsonify
from flask_cors import CORS
import pickle
import numpy as np

app = Flask(__name__)
CORS(app)

# Load saved model and encoders
model = pickle.load(open('scheme_model.pkl', 'rb'))
encoders = pickle.load(open('label_encoders.pkl', 'rb'))

FEATURES = [
    'Age', 'Monthly_Income_INR', 'Num_Dependents', 'Years_At_Address',
    'Gender', 'State', 'Rural_Urban', 'BPL_Card', 'Ration_Card',
    'Aadhar_Linked', 'Has_Bank_Account', 'Disability', 'Chronic_Illness',
    'Lives_Alone', 'Widow_Widower', 'Family_Support', 'Land_Ownership',
    'Education_Level', 'Applied_Before', 'Scheme_Name'
]

TEXT_COLS = [
    'Gender', 'State', 'Rural_Urban', 'BPL_Card', 'Ration_Card',
    'Aadhar_Linked', 'Has_Bank_Account', 'Disability', 'Chronic_Illness',
    'Lives_Alone', 'Widow_Widower', 'Family_Support', 'Land_Ownership',
    'Education_Level', 'Applied_Before', 'Scheme_Name'
]

@app.route('/health', methods=['GET'])
def health():
    return jsonify({'status': 'ok', 'message': 'ML API is running!'})

@app.route('/predict', methods=['POST'])
def predict():
    try:
        data = request.get_json()
        user = data['user_profile']
        schemes = data['eligible_schemes']

        results = []
        for scheme in schemes:
            user['Scheme_Name'] = scheme
            row = []
            for feat in FEATURES:
                val = user.get(feat, 0)
                if feat in TEXT_COLS:
                    le = encoders[feat]
                    if str(val) in le.classes_:
                        val = le.transform([str(val)])[0]
                    else:
                        val = 0
                row.append(val)

            proba = model.predict_proba([row])[0][1]
            results.append({
                'scheme_name': scheme,
                'prediction_score': round(proba * 100, 1)
            })

        results.sort(key=lambda x: x['prediction_score'], reverse=True)
        return jsonify({'status': 'success', 'ranked_schemes': results})

    except Exception as e:
        return jsonify({'status': 'error', 'message': str(e)}), 400

if __name__ == '__main__':
    app.run(debug=True, port=5001)
