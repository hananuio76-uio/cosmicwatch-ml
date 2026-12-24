
# CosmicWatch ML

## Near-Earth Asteroid Analysis Using Machine Learning

CosmicWatch ML is a machine learning extension of the CosmicWatch project. It uses historical asteroid close-approach data collected from NASA's Jet Propulsion Laboratory (JPL) Close-Approach Data API.

The project applies Scikit-learn regression algorithms to investigate the prediction of asteroid relative velocity.

## Project Objectives

- Analyze historical asteroid close-approach data.
- Perform exploratory data analysis.
- Clean and preprocess asteroid records.
- Build machine learning pipelines.
- Train and compare regression algorithms.
- Perform cross-validation and hyperparameter tuning.
- Evaluate model performance.
- Generate asteroid velocity predictions.

## Dataset

The dataset contains 3,461 asteroid close-approach records.

Data source: NASA JPL Close-Approach Data API

Database: SQLite

Table: asteroid_approaches

The dataset contains information including:

- Asteroid designation
- Orbit ID
- Julian date
- Close-approach date
- Close-approach distance
- Minimum distance
- Maximum distance
- Relative velocity
- Infinity velocity
- Absolute magnitude
- Diameter

## Technologies Used

- Python
- Pandas
- NumPy
- Matplotlib
- Seaborn
- Scikit-learn
- Joblib
- SQLite

## Project Structure

```text
ml/
|
|-- inspect_dataset.py
|-- eda.py
|-- preprocess.py
|-- train.py
|-- tune.py
|-- evaluate.py
|-- predict.py
|-- requirements.txt
|-- README.md
|
|-- data/
|   |-- asteroid_ml_dataset.csv
|
|-- models/
|   |-- linear_regression.pkl
|   |-- decision_tree.pkl
|   |-- random_forest.pkl
|   |-- gradient_boosting.pkl
|   |-- best_model.pkl
|
|-- reports/
    |-- correlation_matrix.png
    |-- feature_distributions.png
    |-- velocity_outliers.png
    |-- velocity_distribution.png
    |-- distance_distribution.png
    |-- model_comparison.csv
    |-- hyperparameter_results.csv
    |-- final_evaluation.csv
    |-- predictions.csv
    |-- actual_vs_predicted.png
    |-- residual_analysis.png
```

## Machine Learning Workflow

### 1. Dataset Inspection

Inspect the dataset structure, columns, data types, missing values and duplicate records.

### 2. Exploratory Data Analysis

Analyze feature distributions, correlations, outliers and relationships between asteroid characteristics.

### 3. Data Preprocessing

- Remove unnecessary columns.
- Remove features with excessive missing values.
- Extract year, month and day from approach dates.
- Prepare numerical features.
- Save the prepared dataset.

### 4. Model Training

Four regression algorithms are compared:

- Linear Regression
- Decision Tree Regressor
- Random Forest Regressor
- Gradient Boosting Regressor

### 5. Hyperparameter Tuning

GridSearchCV with a calendar-date-grouped time-series splitter is used to optimize the Gradient Boosting model. Both the 80/20 train-test boundary and every CV fold are aligned to calendar dates, so records from the same day are never split across train and test.

### 6. Model Evaluation

Models are evaluated using:

- Mean Absolute Error (MAE)
- Mean Squared Error (MSE)
- Root Mean Squared Error (RMSE)
- R² Score

### 7. Prediction

The trained model accepts asteroid features and generates an estimated relative velocity.

## Baseline Model Results

| Model | MAE | RMSE | R² |
|---|---:|---:|---:|
| Linear Regression | 3.4127 | 4.4991 | 0.0842 |
| Decision Tree | 4.9503 | 6.4521 | -0.8834 |
| Random Forest | 3.5223 | 4.5676 | 0.0561 |
| Gradient Boosting | 3.3405 | 4.3769 | 0.1333 |

## Final Model Results

The tuned Gradient Boosting model achieved:

| Metric | Result |
|---|---:|
| MAE | 3.3296 |
| MSE | 19.0048 |
| RMSE | 4.3594 |
| R² Score | 0.1402 |

Best hyperparameters:

- Learning Rate: 0.05
- Maximum Depth: 2
- Minimum Samples Leaf: 2
- Minimum Samples Split: 2
- Number of Estimators: 100

## Installation

Clone the repository:

```bash
git clone https://github.com/hananuio76-uio/cosmicwatch-ml.git
```

Install dependencies:

```bash
pip install -r ml/requirements.txt
```

## Execution

Run the scripts from the project root:

```bash
python ml/inspect_dataset.py
python ml/eda.py
python ml/preprocess.py
python ml/train.py
python ml/tune.py
python ml/evaluate.py
python ml/predict.py
```

## Limitations

The current model demonstrates limited predictive performance.

The R² score indicates that the selected features explain only a small portion of the variation in asteroid relative velocity.

Predictions are experimental and should not be used for operational asteroid-risk assessment.

## Future Improvements

- Explore additional scientifically relevant asteroid features.
- Investigate improved feature engineering.
- Compare additional regression algorithms.
- Improve prediction performance.
- Integrate ML predictions into the CosmicWatch dashboard.
- Track experiments using MLflow.

## Author

Hanan Ahmed

Project: CosmicWatch ML

Machine Learning: Scikit-learn
