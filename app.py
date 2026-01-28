from flask import Flask, request, jsonify
from flask_cors import CORS
import requests
from bs4 import BeautifulSoup
from fuzzywuzzy import fuzz

app = Flask(__name__)
CORS(app)

def scrape_flipkart(query):
    # Basic Scraper Logic
    url = f"https://www.flipkart.com/search?q={query}"
    headers = {
        "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/91.0.4472.124 Safari/537.36",
        "Accept-Language": "en-US,en;q=0.9"
    }
    
    try:
        response = requests.get(url, headers=headers)
        soup = BeautifulSoup(response.text, "html.parser")
        
        products = soup.find_all("div", {"class": "_1AtVbE"})
        best_match = None
        highest_ratio = 0

        for p in products[:6]:
            try:
                title_elem = p.find("div", {"class": "_4rR01T"})
                price_elem = p.find("div", {"class": "_30jeq3"})
                
                if title_elem and price_elem:
                    title = title_elem.text
                    price = int(price_elem.text.replace("₹", "").replace(",", ""))
                    ratio = fuzz.ratio(query.lower(), title.lower())
                    
                    if ratio > 40 and price > 1000:
                        if ratio > highest_ratio:
                            highest_ratio = ratio
                            best_match = {
                                "platform": "Flipkart",
                                "price": price,
                                "rating": "4.5",
                                "link": "https://www.flipkart.com" + p.find("a", {"class": "_1fQZEK"})['href']
                            }
            except:
                continue
        return best_match
    except:
        return None

@app.route('/compare', methods=['POST'])
def compare_prices():
    data = request.json
    query = data.get('query')
    amazon_price = data.get('amazon_price')
    
    print(f"Searching for: {query}")
    
    results = []
    results.append({"platform": "Amazon", "price": amazon_price, "rating": "4.4", "link": "#"})
    
    flipkart_result = scrape_flipkart(query)
    if flipkart_result:
        results.append(flipkart_result)
    else:
        # Mock Data fallback if scraping fails
        results.append({"platform": "Flipkart (Mock)", "price": int(amazon_price * 0.95), "rating": "4.2", "link": "https://www.flipkart.com"})
        
    results.append({"platform": "Meesho", "price": int(amazon_price * 0.92), "rating": "3.9", "link": "https://www.meesho.com"})

    prices = [item['price'] for item in results if item['price'] > 0]
    
    return jsonify({
        "results": results,
        "stats": {"min": min(prices), "max": max(prices), "avg": int(sum(prices) / len(prices))}
    })

if __name__ == '__main__':
    app.run(debug=True, port=5000)