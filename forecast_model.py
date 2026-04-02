import xgboost as xgb
from sklearn.metrics import mean_absolute_error, mean_squared_error
import numpy as np
import pandas as pd

class ForecastModel:
    """
    XGBoost-based demand forecasting model.
    """
    def __init__(self):
        self.model = xgb.XGBRegressor(objective='reg:squarederror', n_estimators=100)
        self.residuals_std = 0
        
    def train(self, X_train, y_train):
        """
        Trains the XGBoost model.
        """
        self.model.fit(X_train, y_train)
        
        # Calculate residuals on training data for confidence intervals
        predictions = self.model.predict(X_train)
        residuals = y_train - predictions
        self.residuals_std = np.std(residuals)
        
    def evaluate(self, X_test, y_test):
        """
        Evaluates the model.
        Returns metrics dict.
        """
        preds = self.model.predict(X_test)
        
        mae = mean_absolute_error(y_test, preds)
        rmse = np.sqrt(mean_squared_error(y_test, preds))
        
        # MAPE (handle division by zero)
        mask = y_test != 0
        mape = np.mean(np.abs((y_test[mask] - preds[mask]) / y_test[mask])) * 100
        
        return {
            "MAE": mae,
            "RMSE": rmse,
            "MAPE": mape
        }
        
    def predict(self, X_input):
        """
        Generates base forecast.
        """
        return self.model.predict(X_input)
        
    def get_confidence_interval(self, prediction):
        """
        Returns (lower, upper) bound using 1.96 * residual_std (95% CI assumption).
        """
        margin = 1.96 * self.residuals_std
        return prediction - margin, prediction + margin
