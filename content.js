let pricesArray = [];

// 1. Get Title from current page (Supports Amazon, Flipkart, Meesho, Myntra, Ajio)
function getProductTitle() {
    const host = window.location.hostname;
    let title = "";

    if (host.includes("amazon")) {
        title = document.getElementById("productTitle")?.innerText;
    } else if (host.includes("flipkart")) {
        title = document.querySelector(".VU-ZEz")?.innerText || document.querySelector("h1")?.innerText;
    } else if (host.includes("meesho")) {
        title = document.querySelector("h1")?.innerText;
    } else if (host.includes("myntra")) {
        title = (document.querySelector(".pdp-title")?.innerText || "") + " " + (document.querySelector(".pdp-name")?.innerText || "");
    } else if (host.includes("ajio")) {
        title = document.querySelector(".prod-name")?.innerText;
    }

    // Clean title for better search results
    if (title) return title.split("(")[0].split(",")[0].trim();
    return null;
}

// 2. Create the Widget UI
function createOverlay() {
    if (document.getElementById("pricesync-widget")) return;
    const div = document.createElement("div");
    div.id = "pricesync-widget";
    div.innerHTML = `
        <div class="ps-header">
            <h3>PriceSync ⚡</h3>
            <button class="ps-close" onclick="document.getElementById('pricesync-widget').remove()">×</button>
        </div>
        <div class="ps-stats">
            <div class="ps-stat-box"><span class="stat-label">Lowest</span><span class="stat-val val-green" id="ps-low">--</span></div>
            <div class="ps-stat-box"><span class="stat-label">Avg</span><span class="stat-val val-blue" id="ps-avg">--</span></div>
            <div class="ps-stat-box"><span class="stat-label">Highest</span><span class="stat-val val-red" id="ps-high">--</span></div>
        </div>
        <table class="ps-table"><tbody id="ps-results"></tbody></table>
    `;
    document.body.appendChild(div);
}

// 3. Add Data to Widget
function addRow(data) {
    const tbody = document.getElementById("ps-results");
    tbody.innerHTML += `
        <tr>
            <td class="ps-platform"><img src="https://www.google.com/s2/favicons?domain=${data.domain}" width="16"/> ${data.platform}</td>
            <td>${data.price}</td>
            <td>⭐ ${data.rating}</td>
        </tr>
    `;
    
    // Update Stats
    let num = parseInt(data.price.replace(/[^\d]/g, ''));
    if (!isNaN(num)) {
        pricesArray.push(num);
        document.getElementById("ps-low").innerText = "₹" + Math.min(...pricesArray).toLocaleString();
        document.getElementById("ps-high").innerText = "₹" + Math.max(...pricesArray).toLocaleString();
        document.getElementById("ps-avg").innerText = "₹" + Math.floor(pricesArray.reduce((a,b)=>a+b,0)/pricesArray.length).toLocaleString();
    }
}

// 4. Run Logic
const title = getProductTitle();
if (title) {
    console.log("PriceSync Searching:", title);
    createOverlay();
    chrome.runtime.sendMessage({ type: "START_SEARCH", query: title });
}

chrome.runtime.onMessage.addListener((msg) => {
    if (msg.type === "RESULT_DATA") addRow(msg.data);
});