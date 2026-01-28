chrome.runtime.onMessage.addListener((req, sender, sendResponse) => {
    if (req.type === "START_SEARCH") {
        const q = req.query;
        // Search everyone EXCEPT the current site
        if (!sender.url.includes("amazon")) searchAmazon(q, sender.tab.id);
        if (!sender.url.includes("flipkart")) searchFlipkart(q, sender.tab.id);
        if (!sender.url.includes("meesho")) searchMeesho(q, sender.tab.id);
        if (!sender.url.includes("ajio")) searchAjio(q, sender.tab.id);
    }
});

// --- AMAZON ---
async function searchAmazon(query, tabId) {
    try {
        const res = await fetch(`https://www.amazon.in/s?k=${encodeURIComponent(query)}`);
        const html = await res.text();
        const price = html.match(/class="a-price-whole">([\d,]+)</);
        const rating = html.match(/class="a-icon-alt">([\d\.]+) out of 5 stars/);
        if (price) sendData(tabId, "Amazon", "amazon.in", "₹" + price[1], rating ? rating[1] : "N/A");
    } catch (e) { console.log("Amazon fail", e); }
}

// --- FLIPKART ---
async function searchFlipkart(query, tabId) {
    try {
        const res = await fetch(`https://www.flipkart.com/search?q=${encodeURIComponent(query)}`);
        const html = await res.text();
        const price = html.match(/₹[\d,]{2,10}/); // Generic rupee match
        const rating = html.match(/class="[^"]*XQDdHH[^"]*"[^>]*>([\d\.]+)<\/div>/);
        if (price) sendData(tabId, "Flipkart", "flipkart.com", price[0], rating ? rating[1] : "N/A");
    } catch (e) { console.log("Flipkart fail", e); }
}

// --- MEESHO ---
async function searchMeesho(query, tabId) {
    try {
        const res = await fetch(`https://www.meesho.com/search?q=${encodeURIComponent(query)}`);
        const html = await res.text();
        const price = html.match(/₹(\d+)/);
        if (price) sendData(tabId, "Meesho", "meesho.com", "₹" + price[1], "4.0");
    } catch (e) { console.log("Meesho fail", e); }
}

// --- AJIO ---
async function searchAjio(query, tabId) {
    try {
        const res = await fetch(`https://www.ajio.com/api/search?text=${encodeURIComponent(query)}`);
        const json = await res.json();
        if (json.products && json.products.length > 0) {
            const item = json.products[0];
            sendData(tabId, "AJIO", "ajio.com", "₹" + item.price.value, item.averageRating || "N/A");
        }
    } catch (e) { console.log("Ajio fail", e); }
}

function sendData(tabId, platform, domain, price, rating) {
    chrome.tabs.sendMessage(tabId, {
        type: "RESULT_DATA",
        data: { platform, domain, price, rating }
    });
}