import numpy as np

class GreenScore:
    """
    Computes sustainability score for the supply chain.
    """
    def __init__(self):
        pass
        
    def compute_score(self, distance, fuel_index, inventory, forecast):
        """
        Computes Green Score (0-100).
        
        Factors:
        - Transport Distance: Lower is better.
        - Fuel Price Index: Higher implies more expensive/polluting logistics potentially (or just cost). 
          Actually, high fuel price usually discourages transport, but here we treat it as an external factor.
          Let's assume we want to minimize distance * fuel impact.
        - Overstock Risk: (Inventory - Forecast) / Forecast. High overstock = waste = bad.
        
        Formula (Heuristic):
        Score = 100 
                - (Normalized Distance * 30) 
                - (Normalized Fuel Impact * 20) 
                - (Overstock Penalty * 50)
        """
        
        # 1. Transport Distance Score (0-30 penalty)
        # Assume max reasonable distance is 5000km for normalization
        norm_dist = min(distance / 5000, 1.0)
        dist_penalty = norm_dist * 30
        
        # 2. Fuel Impact (0-20 penalty)
        # Assume max fuel index is 200
        norm_fuel = min(fuel_index / 200, 1.0)
        fuel_penalty = norm_fuel * 20
        
        # 3. Overstock Risk (0-50 penalty)
        # Ratio of inventory exceeding forecast
        if forecast > 0:
            overstock_ratio = max(0, (inventory - forecast) / forecast)
        else:
            overstock_ratio = 1.0 if inventory > 0 else 0
            
        # Cap ratio at 1 (100% overstock) for max penalty
        overstock_penalty = min(overstock_ratio, 1.0) * 50
        
        score = 100 - dist_penalty - fuel_penalty - overstock_penalty
        return max(0, round(score, 2))

    def get_recommendation(self, score):
        if score >= 80:
            return "Excellent sustainability! Low carbon footprint and efficient inventory."
        elif score >= 50:
            return "Moderate. optimize transport routes and reduce overstock buffer."
        else:
            return "Critical. High carbon footprint or significant overstock waste. Consider local sourcing."
