import pandas as pd
import numpy as np

class FeatureEngineer:
    """
    Handles feature engineering for the demand forecasting model.
    """
    def __init__(self):
        pass

    def create_features(self, df, is_future=False):
        """
        Creates lag features, rolling means, and date-related features.
        
        Args:
            df (pd.DataFrame): Input dataframe.
            is_future (bool): If True, we are generating features for a future row 
                              and expect lags to be manually provided or pre-computed
                              before calling this if relying on shift(). 
                              Actually, for future forecasting, we usually construct 
                              the single row manually in the app. 
                              
                              However, to keep this method robust:
                              If we just want to add Time features (Month, Week), 
                              we can do that here. Lags must be handled carefully.
            
        Returns:
            pd.DataFrame: Dataframe with new features.
        """
        df = df.copy()
        
        # Time-based features
        if 'Date' in df.columns:
            df['Month'] = df['Date'].dt.month
            df['Week_Number'] = df['Date'].dt.isocalendar().week.astype(int)
        
        # If we are processing historical data (not a single future row context where we might already have lags)
        if not is_future:
            # Lag features (Target: Weekly_Sales_Units)
            if 'Weekly_Sales_Units' in df.columns:
                df['Lag_1'] = df['Weekly_Sales_Units'].shift(1)
                df['Lag_2'] = df['Weekly_Sales_Units'].shift(2)
                
                # Rolling mean
                df['Rolling_Mean_4'] = df['Weekly_Sales_Units'].shift(1).rolling(window=4).mean()
                
                # Drop rows with NaN values created by lags/rolling (only for training data)
                df = df.dropna().reset_index(drop=True)
            
        return df

    def split_data(self, df, target_col='Weekly_Sales_Units', test_size=0.2):
        """
        Splits data into train and test sets respecting time series order.
        
        Args:
            df (pd.DataFrame): Dataframe with features.
            target_col (str): Name of target column.
            
        Returns:
            X_train, X_test, y_train, y_test, features
        """
        # Ensure we don't include rows where target is NaN (if any slipped through)
        df = df.dropna(subset=[target_col]).copy()
        
        split_idx = int(len(df) * (1 - test_size))
        
        train = df.iloc[:split_idx]
        test = df.iloc[split_idx:]
        
        # Select features: all numeric columns except Target and Date
        numeric_cols = df.select_dtypes(include=[np.number, bool]).columns.tolist()
        features = [col for col in numeric_cols if col not in [target_col, 'Date']]
        
        X_train = train[features]
        y_train = train[target_col]
        X_test = test[features]
        y_test = test[target_col]
        
        return X_train, X_test, y_train, y_test, features
