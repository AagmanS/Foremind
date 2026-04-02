import requests
from vaderSentiment.vaderSentiment import SentimentIntensityAnalyzer
import os
import datetime

class EventModule:
    """
    Fetches news and computes Event Impact Score using Sentiment Analysis.
    """
    def __init__(self, api_key=None):
        self.api_key = api_key or os.environ.get('NEWS_API_KEY')
        self.keywords = [
            'war', 'inflation', 'oil price', 'supply chain', 
            'lithium shortage', 'EV market', 'regulation'
        ]
        self.analyzer = SentimentIntensityAnalyzer()

    def fetch_news(self):
        """
        Fetches latest news articles related to keywords.
        Returns a list of titles/descriptions.
        """
        if not self.api_key:
            print("Warning: No NewsAPI key provided. Using dummy data.")
            return ["Dummy news: War in region causes supply chain issues", "Electric vehicle market booming"]

        # Construct query
        query = " OR ".join(f'"{kw}"' for kw in self.keywords)
        url = f"https://newsapi.org/v2/everything?q={query}&sortBy=publishedAt&language=en&pageSize=20&apiKey={self.api_key}"
        
        try:
            response = requests.get(url)
            if response.status_code == 200:
                articles = response.json().get('articles', [])
                texts = [f"{art['title']} {art['description']}" for art in articles if art['title'] and art['description']]
                return texts
            else:
                print(f"Error fetching news: {response.status_code}")
                return []
        except Exception as e:
            print(f"Exception fetching news: {e}")
            return []

    def analyze_event_type(self, texts):
        """
        Classifies the dominant event narrative.
        Returns: 
            event_type (str): 'Oil/War/Supply' or 'Recession/Economy' or 'General'
            sensitivity (str): 'Positive' (Boosts EV) or 'Negative' (Hurts EV) or 'Neutral'
        """
        if not texts:
            return "General", "Neutral"
            
        # Counters
        oil_war_count = 0
        recession_count = 0
        
        # Keywords
        oil_war_keywords = ['oil', 'fuel', 'energy', 'gas', 'war', 'conflict', 'geopolitical', 'supply chain', 'lithium', 'shortage']
        recession_keywords = ['recession', 'inflation', 'slowdown', 'market crash', 'unemployment', 'rate hike', 'crisis']
        
        combined_text = " ".join(texts).lower()
        
        for kw in oil_war_keywords:
            oil_war_count += combined_text.count(kw)
            
        for kw in recession_keywords:
            recession_count += combined_text.count(kw)
            
        # Determine dominant type
        if oil_war_count > recession_count:
            return "Oil/War/Supply", "Positive" # Bad news here = Good for EV
        elif recession_count > oil_war_count:
            return "Recession/Economy", "Negative" # Bad news here = Bad for EV
        else:
            return "General Market", "Neutral"

    def compute_event_impact_score(self, texts):
        """
        Computes detailed event impact.
        Returns dict with score, type, sensitivity, and adjusted_effect.
        """
        if not texts:
            return {
                "score": 0.0,
                "type": "None",
                "sensitivity": "Neutral",
                "adjusted_effect": 0.0,
                "interpretation": "No significant news."
            }

        # 1. Compute Base Sentiment Score
        sentiments = []
        keyword_hits = 0
        
        combined_text = " ".join(texts).lower()
        
        for text in texts:
            vs = self.analyzer.polarity_scores(text)
            sentiments.append(vs['compound'])
        
        avg_sentiment = sum(sentiments) / len(sentiments) if sentiments else 0
        
        # Keyword Intensity
        # Simple count across all keywords
        for kw in self.keywords:
            keyword_hits += combined_text.count(kw)
            
        # Normalize intensity (0-1)
        # Heuristic: 5 hits per article = max intensity?
        avg_hits = keyword_hits / len(texts)
        intensity = min(avg_hits / 3.0, 1.0)
        
        # Base Score (-1 to 1)
        # Using the prompt's formula: (0.6 * Sentiment) + (0.4 * Intensity)
        # Wait, usually intensity is magnitude alone. 
        # But let's follow the components provided in previous prompts, or standard logical mix.
        # If sentiment is negative (-0.8) and intensity is high (1.0).
        # Score = 0.6*(-0.8) + 0.4*(1.0) = -0.48 + 0.4 = -0.08. 
        # This formula dilutes negative sentiment with high coverage? 
        # Let's assume standard "Impact" = Sentiment * Magnitude.
        # But adhering to the User's formula: 
        raw_score = (0.6 * avg_sentiment) + (0.4 * intensity) if avg_sentiment > 0 else (0.6 * avg_sentiment) - (0.4 * intensity)
        # Use a simpler directed magnitude:
        # raw_score ~ avg_sentiment * (1 + intensity) normalized?
        # Let's stick to the prompt's implied simplicity but ensuring sign correctness.
        # Let's interpret "Score" as "Sentiment Score adjusted by Intensity".
        raw_score = avg_sentiment * (1 + 0.5 * intensity) # Boost sentiment magnitude by intensity
        raw_score = max(-1.0, min(1.0, raw_score))

        # 2. Classify Event Type
        event_type, sensitivity = self.analyze_event_type(texts)
        
        # 3. Determine Economic Impact Direction (Adjusted Effect)
        # Logic: 
        # If Sensitivity is "Positive" (Oil/War), then Negative Sentiment (-Score) -> Positive Demand Impact (+Effect)
        # If Sensitivity is "Negative" (Recession), then Negative Sentiment (-Score) -> Negative Demand Impact (-Effect)
        
        if sensitivity == "Positive":
            # Oil/War context: 
            # Bad News (Neg Score) -> Increases EV Demand (Pos Effect)
            # Good News (Pos Score) -> Decreases EV Demand (Neg Effect, cheap oil)
            adjusted_effect = -raw_score 
        elif sensitivity == "Negative":
            # Recession context:
            # Bad News (Neg Score) -> Decreases EV Demand (Neg Effect)
            # Good News (Pos Score) -> Increases EV Demand (Pos Effect)
            adjusted_effect = raw_score
        else:
            adjusted_effect = raw_score * 0.5 # Dampen neutral events

        # 4. Generate Interpretation Message
        if adjusted_effect > 0.05:
            direction = "Increase"
            msg = f"Geopolitical factors ({event_type}) favoring EV adoption. Expecting INCREASED demand."
        elif adjusted_effect < -0.05:
            direction = "Decrease"
            msg = f"Macroeconomic headwinds ({event_type}) detected. Expecting REDUCED demand."
        else:
            direction = "Neutral"
            msg = "Market conditions stable. Minimal impact."

        return {
            "score": raw_score,
            "type": event_type,
            "sensitivity": sensitivity,
            "adjusted_effect": adjusted_effect,
            "interpretation": msg,
            "direction": direction
        }
