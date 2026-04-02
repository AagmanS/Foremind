import pandas as pd
import numpy as np
import matplotlib.pyplot as plt
import os

from data_loader import DataLoader
from feature_engineering import FeatureEngineer
from forecast_model import ForecastModel

def generate_error_plot():
    file_path = "Walmart.csv"
    if not os.path.exists(file_path):
        file_path = "../Walmart.csv"
    if not os.path.exists(file_path):
        # Fallback to temp_data.csv if available
        file_path = "temp_data.csv"
        
    print(f"Loading data from {file_path}...")
    loader = DataLoader(file_path)
    raw_df = loader.load_data()
    
    print("Engineering features...")
    fe = FeatureEngineer()
    processed_df = fe.create_features(raw_df)
    
    print("Splitting data...")
    X_train, X_test, y_train, y_test, feature_names = fe.split_data(processed_df)
    
    print("Training model...")
    model = ForecastModel()
    model.train(X_train[feature_names], y_train)
    
    print("Generating predictions...")
    y_pred = model.predict(X_test[feature_names])
    
    print("Calculating prediction error...")
    errors = y_test - y_pred
    
    print("Handling outliers...")
    errors = errors[np.abs(errors) < 10000]
    
    print("Plotting histogram...")
    plt.figure(figsize=(10, 6))
    plt.hist(errors, bins=30, edgecolor='black', alpha=0.75)
    plt.axvline(x=0, color='red', linestyle='--', linewidth=2, label='Zero Error')
    plt.xlabel("Prediction Error (Actual - Predicted)")
    plt.ylabel("Frequency")
    plt.title("Error Distribution of Demand Forecasting Model")
    plt.legend()
    plt.grid(True)
    
    print("Saving plot...")
    plt.tight_layout()
    plt.savefig('error_distribution_final.png', bbox_inches='tight')
    plt.close()
    print("Success: Plot saved to error_distribution_final.png")

if __name__ == "__main__":
    generate_error_plot()
