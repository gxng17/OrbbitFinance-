// ===================================================
// FinanceOrbit v2 - Enhanced & Refined Logic
// ===================================================

let exchangeRate = 1;

// Initialize event listeners when DOM loads
document.addEventListener("DOMContentLoaded", () => {
  // Attach real-time recalculation listeners
  const inputIds = [
    "total", "investmentPercent", "admin", "fly",
    "flyValue", "flyQty", "months", "balanceMonths",
    "balanceRate", "currency"
  ];

  inputIds.forEach(id => {
    const element = document.getElementById(id);
    if (element) {
      element.addEventListener("input", calculate);
      element.addEventListener("change", calculate);
    }
  });

  // Toggle absorber visibility logic
  const flyElement = document.getElementById("fly");
  if (flyElement) {
    flyElement.addEventListener("change", handleAbsorberToggle);
  }

  handleAbsorberToggle();
  calculate();
});

function handleAbsorberToggle() {
  const flyOption = document.getElementById("fly").value;
  const absorberFields = document.querySelectorAll(".absorber-control");
  
  absorberFields.forEach(field => {
    if (flyOption === "yes") {
      field.style.display = "block";
    } else {
      field.style.display = "none";
    }
  });
}

function formatMoney(value, currency) {
  const usdFormatter = new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: "USD",
    maximumFractionDigits: 2
  });
  
  const usd = usdFormatter.format(value);

  if (currency === "USD") {
    return `<span class="usd-text">${usd}</span>`;
  }

  const convertedValue = value * exchangeRate;
  
  // Format target currency gracefully
  let converted = "";
  try {
    converted = new Intl.NumberFormat("en-US", {
      style: "currency",
      currency: currency,
      maximumFractionDigits: 2
    }).format(convertedValue);
  } catch (e) {
    converted = `${currency} ${convertedValue.toFixed(2)}`;
  }

  return `
    <span class="usd-text">${usd}</span>
    <span style="color: var(--text-dim); font-weight: 300;"> / </span>
    <span class="cur-text">${converted}</span>
  `;
}

async function updateExchangeRate() {
  const currency = document.getElementById("currency").value;
  const rateBadge = document.getElementById("rateBadge");

  if (currency === "USD") {
    exchangeRate = 1;
    if (rateBadge) rateBadge.innerHTML = `<i class="fa-solid fa-check"></i> Base Currency: USD`;
    return;
  }

  try {
    const response = await fetch("https://open.er-api.com/v6/latest/USD");
    const data = await response.json();
    if (data && data.rates && data.rates[currency]) {
      exchangeRate = data.rates[currency];
      if (rateBadge) {
        rateBadge.innerHTML = `<i class="fa-solid fa-arrows-rotate"></i> 1 USD = ${exchangeRate.toFixed(4)} ${currency}`;
      }
    } else {
      exchangeRate = 1;
    }
  } catch (error) {
    console.error("Exchange rate fetch failed:", error);
    exchangeRate = 1;
    if (rateBadge) rateBadge.innerHTML = `<i class="fa-solid fa-triangle-exclamation"></i> Rate Offline (1:1)`;
  }
}

function getFincoInterest(months, flight) {
  if (flight === "yes") {
    return months <= 6 ? 3.99 : 6.99;
  }
  return months <= 6 ? 5.99 : 8.99;
}

function loanPayment(principal, annualRate, months) {
  if (principal <= 0 || months <= 0) return 0;
  const monthlyRate = (annualRate / 100) / 12;

  if (monthlyRate === 0) {
    return principal / months;
  }

  return (
    principal *
    monthlyRate *
    Math.pow(1 + monthlyRate, months)
  ) / (
    Math.pow(1 + monthlyRate, months) - 1
  );
}

async function calculate() {
  await updateExchangeRate();

  const currency = document.getElementById("currency").value;
  const total = Number(document.getElementById("total").value) || 0;

  if (total <= 0) {
    document.getElementById("output").innerHTML = `
      <div class="waiting-state">
        <i class="fa-solid fa-calculator"></i>
        <p>Please enter a valid Total Investment Amount to view the breakdown.</p>
      </div>
    `;
    return;
  }

  const investmentPercent = Number(document.getElementById("investmentPercent").value);
  const adminCost = Number(document.getElementById("admin").value);
  const flightOption = document.getElementById("fly").value;
  const flightValue = Number(document.getElementById("flyValue").value);
  const flightQty = Number(document.getElementById("flyQty").value);
  const fincoMonths = Number(document.getElementById("months").value);
  const balanceMonths = Number(document.getElementById("balanceMonths").value);
  const balanceRate = Number(document.getElementById("balanceRate").value);

  // Core Calculations
  const initialInvestment = total * investmentPercent;
  const todayPercentage = initialInvestment * 0.25;
  const paymentToday = todayPercentage + adminCost;

  const fincoBase = initialInvestment * 0.75;
  const flightTotal = flightOption === "yes" ? flightValue * flightQty : 0;
  const fincoAmount = fincoBase + flightTotal;
  const fincoInterest = getFincoInterest(fincoMonths, flightOption);
  const fincoMonthly = loanPayment(fincoAmount, fincoInterest, fincoMonths);

  const balanceAmount = total * 0.60;
  const balanceMonthly = loanPayment(balanceAmount, balanceRate, balanceMonths);
  const totalMonthly = fincoMonthly + balanceMonthly;

  // Render Premium Summary Output
  document.getElementById("output").innerHTML = `
    <!-- Top Highlight Metric Card -->
    <div class="metric-highlight-card">
      <div class="metric-label">Combined Total Monthly Payment</div>
      <div class="metric-value">${formatMoney(totalMonthly, currency)}</div>
      <div class="metric-subtitle">Finco (${fincoMonths} mos) + Balance (${balanceMonths} mos)</div>
    </div>

    <!-- Sale Information Breakdown -->
    <div class="breakdown-group">
      <div class="breakdown-title">
        <i class="fa-solid fa-receipt"></i> Sale Breakdown
      </div>
      <table class="summary-table">
        <tr>
          <td>Total Investment</td>
          <td>${formatMoney(total, currency)}</td>
        </tr>
        <tr>
          <td>Initial Investment <span class="badge">${(investmentPercent * 100).toFixed(0)}%</span></td>
          <td>${formatMoney(initialInvestment, currency)}</td>
        </tr>
        <tr>
          <td>25% Required Today</td>
          <td>${formatMoney(todayPercentage, currency)}</td>
        </tr>
        <tr>
          <td>Administration Cost</td>
          <td>${formatMoney(adminCost, currency)}</td>
        </tr>
        <tr style="border-top: 1px dashed var(--border-color);">
          <td><strong>Total Payment Due Today</strong></td>
          <td><strong>${formatMoney(paymentToday, currency)}</strong></td>
        </tr>
      </table>
    </div>

    <!-- Finco Financing Breakdown -->
    <div class="breakdown-group">
      <div class="breakdown-title">
        <i class="fa-solid fa-plane-departure"></i> Finco Financing
      </div>
      <table class="summary-table">
        <tr>
          <td>Finco Base (75%)</td>
          <td>${formatMoney(fincoBase, currency)}</td>
        </tr>
        <tr>
          <td>Flight Absorber</td>
          <td>${flightOption === "yes" ? `${flightQty} × ${formatMoney(flightValue, currency)} (${formatMoney(flightTotal, currency)})` : 'None'}</td>
        </tr>
        <tr>
          <td>Total Finco Loan Amount</td>
          <td>${formatMoney(fincoAmount, currency)}</td>
        </tr>
        <tr>
          <td>Finco Term & Rate</td>
          <td>${fincoMonths} Months @ <span class="cur-text">${fincoInterest}%</span> APR</td>
        </tr>
        <tr>
          <td><strong>Finco Monthly Payment</strong></td>
          <td><strong>${formatMoney(fincoMonthly, currency)}</strong></td>
        </tr>
      </table>
    </div>

    <!-- Balance Financing Breakdown -->
    <div class="breakdown-group">
      <div class="breakdown-title">
        <i class="fa-solid fa-scale-balanced"></i> Balance Financing (60%)
      </div>
      <table class="summary-table">
        <tr>
          <td>Balance Financed Amount</td>
          <td>${formatMoney(balanceAmount, currency)}</td>
        </tr>
        <tr>
          <td>Balance Term & Interest</td>
          <td>${balanceMonths} Months @ <span class="cur-text">${balanceRate}%</span> APR</td>
        </tr>
        <tr>
          <td><strong>Balance Monthly Payment</strong></td>
          <td><strong>${formatMoney(balanceMonthly, currency)}</strong></td>
        </tr>
      </table>
    </div>
  `;
}

function resetQuote() {
  document.getElementById("total").value = "35000";
  document.getElementById("investmentPercent").value = "0.40";
  document.getElementById("admin").value = "1920";
  document.getElementById("fly").value = "no";
  document.getElementById("flyValue").value = "1980";
  document.getElementById("flyQty").value = "1";
  document.getElementById("months").value = "8";
  document.getElementById("balanceMonths").value = "60";
  document.getElementById("balanceRate").value = "16.9";
  document.getElementById("currency").value = "USD";

  exchangeRate = 1;
  handleAbsorberToggle();
  calculate();

  const totalInput = document.getElementById("total");
  if (totalInput) totalInput.focus();
}

function copyQuoteToClipboard() {
  const outputText = document.getElementById("output").innerText;
  navigator.clipboard.writeText(outputText).then(() => {
    alert("Quote summary copied to clipboard!");
  }).catch(err => {
    console.error("Failed to copy text: ", err);
  });
}
