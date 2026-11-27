export const numberToWords = (num: number): string => {
  if (num === 0) return "Zero";

  const ones = [
    "",
    "One",
    "Two",
    "Three",
    "Four",
    "Five",
    "Six",
    "Seven",
    "Eight",
    "Nine",
  ];
  const tens = [
    "",
    "",
    "Twenty",
    "Thirty",
    "Forty",
    "Fifty",
    "Sixty",
    "Seventy",
    "Eighty",
    "Ninety",
  ];
  const teens = [
    "Ten",
    "Eleven",
    "Twelve",
    "Thirteen",
    "Fourteen",
    "Fifteen",
    "Sixteen",
    "Seventeen",
    "Eighteen",
    "Nineteen",
  ];

  const convertHundreds = (n: number): string => {
    if (n === 0) return "";
    if (n < 10) return ones[n];
    if (n < 20) return teens[n - 10];
    if (n < 100)
      return tens[Math.floor(n / 10)] + (n % 10 ? " " + ones[n % 10] : "");
    return (
      ones[Math.floor(n / 100)] +
      " Hundred" +
      (n % 100 ? " " + convertHundreds(n % 100) : "")
    );
  };

  const crore = Math.floor(num / 10000000);
  const lakh = Math.floor((num % 10000000) / 100000);
  const thousand = Math.floor((num % 100000) / 1000);
  const remainder = Math.floor(num % 1000);

  let words = "";
  if (crore > 0) words += convertHundreds(crore) + " Crore ";
  if (lakh > 0) words += convertHundreds(lakh) + " Lakh ";
  if (thousand > 0) words += convertHundreds(thousand) + " Thousand ";
  if (remainder > 0) words += convertHundreds(remainder);

  return words.trim() + " ONLY";
};

// Builds the printed invoice (A5) shared by the website and the Android app.
// The template below was moved unchanged from the Invoices page.
export function buildInvoicePrintHtml(invoice: any, settings: any): string {
    // Use actual CGST and SGST values from invoice
    const cgstAmount = invoice.cgstAmount || 0;
    const sgstAmount = invoice.sgstAmount || 0;
    const cgstRate = invoice.cgstRate || 0;
    const sgstRate = invoice.sgstRate || 0;

    // Format date as DD/MM/YYYY
    const formatDate = (date: Date) => {
      const d = new Date(date);
      const day = String(d.getDate()).padStart(2, "0");
      const month = String(d.getMonth() + 1).padStart(2, "0");
      const year = d.getFullYear();
      return `${day}/${month}/${year}`;
    };

    // Format currency helper
    const formatCurrency = (amount: number) => {
      return amount.toFixed(2);
    };

    const html = `
    <!DOCTYPE html>
    <html>
    <head>
      <meta charset="UTF-8">
      <title>Invoice ${invoice.invoiceNumber}</title>
      <style>
        /* Define the Gold Color for Branding */
        :root {
          --brand-gold: #B8860B;
          --brand-dark: #000;
        }

        @page {
          size: A5 portrait;
          margin: 0.5cm;
        }

        body {
          font-family: 'Arial', sans-serif;
          font-size: 10px;
          margin: 0 auto;
          max-width: 550px;
          padding: 15px;
          box-sizing: border-box;
          line-height: 1.3;
          color: var(--brand-dark);
          -webkit-print-color-adjust: exact;
          print-color-adjust: exact;
        }

        .container {
          width: 100%;
          border: 1px solid var(--brand-dark);
          padding: 10px;
          box-sizing: border-box;
          position: relative;
        }

        .paid-watermark {
          position: absolute;
          top: 50%;
          left: 50%;
          transform: translate(-50%, -50%) rotate(-25deg);
          font-size: 80px;
          font-weight: bold;
          color: rgba(0, 200, 0, 0.1);
          letter-spacing: 10px;
          pointer-events: none;
          z-index: 0;
        }

        .content-wrapper {
          position: relative;
          z-index: 1;
        }

        /* Header Section Styling */
        .header {
          display: flex;
          flex-direction: column;
          align-items: center;
          text-align: center;
          border-bottom: 2px solid var(--brand-dark);
          padding-bottom: 5px;
          margin-bottom: 5px;
        }

        .header-top {
          display: flex;
          justify-content: space-between;
          width: 100%;
          margin-bottom: 5px;
        }

        .header-top .left, .header-top .right {
          font-size: 11px;
          font-weight: bold;
        }

        .header-middle {
          display: flex;
          align-items: center;
          width: 100%;
          justify-content: center;
          margin-bottom: 5px;
        }

        .header-logo {
          width: 80px;
          height: 80px;
          margin-right: 15px;
        }

        .header-logo img {
          width: 100%;
          height: 100%;
          object-fit: cover;
          border-radius: 5px;
        }

        .header-title {
          font-size: 24px;
          font-weight: bold;
          margin: 0;
          line-height: 1;
          color: var(--brand-gold);
        }

        .header-address {
          font-size: 12px;
          margin: 0;
          font-weight: bold;
          border-bottom: 1px solid var(--brand-dark);
          padding-bottom: 2px;
          width: 100%;
          text-align: center;
          color: var(--brand-dark);
        }

        .header-slogan {
          font-size: 10px;
          margin: 2px 0 0 0;
          font-style: italic;
          text-align: center;
        }

        /* Details Section Styling */
        .details-grid {
          display: grid;
          grid-template-columns: 1fr 1fr;
          gap: 5px;
          font-size: 10px;
          margin-bottom: 5px;
        }

        .details-row {
          display: flex;
          margin-bottom: 2px;
          padding-bottom: 2px;
          border-bottom: 1px dashed #ccc;
          gap: 5px;
        }

        .details-row span:first-child {
          min-width: 100px;
          flex-shrink: 0;
        }

        .details-row span:last-child {
          flex: 1;
          text-align: left;
        }

        /* Item Table Styling */
        .item-table {
          width: 100%;
          border-collapse: collapse;
          margin-bottom: 5px;
          table-layout: fixed;
        }

        .item-table th, .item-table td {
          border: 1px solid var(--brand-dark);
          padding: 3px;
          text-align: center;
          font-size: 9px;
          vertical-align: top;
          word-wrap: break-word;
        }

        .item-table th {
          font-weight: bold;
          background-color: var(--brand-gold);
          color: white;
        }

        .item-table td.description {
          text-align: left;
          padding-left: 5px;
        }

        .item-table .lab-charge-row td {
          border: 1px solid var(--brand-dark);
          border-top: none;
          text-align: left;
          padding-left: 10px;
        }

        .item-table .lab-charge-row td:last-child {
          text-align: right;
          padding-right: 5px;
        }

        .item-table colgroup col:nth-child(1) { width: 28%; }
        .item-table colgroup col:nth-child(2) { width: 8%; }
        .item-table colgroup col:nth-child(3) { width: 5%; }
        .item-table colgroup col:nth-child(4) { width: 12%; }
        .item-table colgroup col:nth-child(5) { width: 10%; }
        .item-table colgroup col:nth-child(6) { width: 17%; }
        .item-table colgroup col:nth-child(7) { width: 20%; }

        /* Summary Section Styling */
        .summary-section {
          display: flex;
          justify-content: space-between;
          margin-top: 5px;
          font-size: 10px;
          width: 100%;
        }

        .summary-left, .summary-right {
          width: 49%;
        }

        .summary-left table {
          width: 100%;
          border-collapse: collapse;
          margin-top: 5px;
        }

        .summary-left table td {
          border: none;
          padding: 1px 0;
          font-size: 10px;
        }

        .summary-right .total-line {
          display: flex;
          justify-content: space-between;
          margin-bottom: 2px;
          font-size: 10px;
        }

        .summary-right .total-line.grand-total {
          font-weight: bold;
          font-size: 12px;
          border-top: 1px solid var(--brand-gold);
          padding-top: 3px;
          margin-top: 5px;
          color: var(--brand-dark);
        }

        /* Tax Breakdown Styling */
        .tax-breakdown-table {
          width: 55%;
          margin-top: 10px;
          margin-bottom: 10px;
        }

        .tax-breakdown-table th, .tax-breakdown-table td {
          border: 1px solid var(--brand-dark);
          padding: 3px;
          text-align: center;
          font-size: 9px;
        }

        .tax-breakdown-table th {
          background-color: var(--brand-gold);
          color: white;
        }

        /* Footer Styling */
        .footer-note {
          text-align: center;
          font-size: 10px;
          border-top: 1px solid var(--brand-dark);
          padding-top: 5px;
          margin-top: 10px;
        }

        .item-table .empty-row td {
          height: 25px;
          border: 1px solid var(--brand-dark);
        }
      </style>
    </head>
    <body>
      <div class="container">
        ${
          invoice.status === "paid"
            ? '<div class="paid-watermark">MJ</div>'
            : ""
        }
        <div class="content-wrapper">
        <div class="header">
          <div class="header-top">
            <span class="left">Pro. ${settings.shopName} </span>
            <span class="right">Phone: ${settings.phone}</span>
          </div>
          <div class="header-middle">
            ${
              settings.logo
                ? `<div class="header-logo"><img src="${settings.logo}" alt="Shop Logo"></div>`
                : ""
            }
            <h1 class="header-title">${settings.shopName}</h1>
          </div>
          <p class="header-address">${settings.address}</p>
          <p class="header-slogan">सोने-चांदी के फैंसी हॉलमार्क आभूषणों के विक्रेता</p>
          <p class="header-slogan">हमारे यहाँ बंधक का काम नहीं होता है।</p>
        </div>

        <div class="details-grid">
          <div>
            <div class="details-row">
              <span>Customer Name</span>
              <span>: ${invoice.customerName || "N/A"}</span>
            </div>
            <div class="details-row">
              <span>Phone No</span>
              <span>: ${invoice.customerPhone || ""}</span>
            </div>
          </div>
          <div>
            <div class="details-row">
              <span>Date</span>
              <span>: ${formatDate(invoice.invoiceDate)}</span>
            </div>
            <div class="details-row">
              <span>Bill No</span>
              <span>: ${invoice.invoiceNumber}</span>
            </div>
          </div>
        </div>

        <table class="item-table">
          <colgroup>
            <col><col><col><col><col><col><col>
          </colgroup>
          <thead>
            <tr>
              <th>Sno Item Description</th>
              <th>HSN</th>
              <th>Pcs</th>
              <th>G.Wt.</th>
              <th>Less</th>
              <th>NetWt. Rate/10gm</th>
              <th>Amount</th>
            </tr>
          </thead>
          <tbody>
            ${invoice.items
              .map(
                (item: any, index: number) => `
            <tr class="item-row">
              <td class="description">${index + 1}. ${item.description}</td>
              <td>${item.hsnCode || ""}</td>
              <td>${item.pcs || 1}</td>
              <td>${item.grossWeight ? item.grossWeight.toFixed(3) : ""}</td>
              <td>${item.lessWeight ? item.lessWeight.toFixed(3) : ""}</td>
              <td>${item.netWeight ? item.netWeight.toFixed(3) : ""} ${
                  item.ratePerTenGram ? formatCurrency(item.ratePerTenGram) : ""
                }</td>
              <td>${formatCurrency(item.amount)}</td>
            </tr>
            ${
              item.labourChargeAmount > 0
                ? `
            <tr class="lab-charge-row">
              <td colspan="6">Lab.Ch. ${item.labourChargeRate.toFixed(
                2
              )}/gm</td>
              <td style="text-align: right;">${formatCurrency(
                item.labourChargeAmount
              )}</td>
            </tr>
            `
                : ""
            }
            `
              )
              .join("")}
            ${
              invoice.items.length < 3
                ? Array.from(
                    { length: 3 - invoice.items.length },
                    () => `
            <tr class="empty-row">
              <td colspan="7">&nbsp;</td>
            </tr>
            `
                  ).join("")
                : ""
            }
          </tbody>
        </table>

        <div class="summary-section">
          <div class="summary-left">
            <p>Rs. ${numberToWords(invoice.total)}</p>
            <table>
              <tr>
                <td>GST @ ${formatCurrency(invoice.taxRate)}%</td>
                <td>${formatCurrency(invoice.taxAmount)}</td>
              </tr>
              <tr>
                <td>Less old gold(${
                  invoice.oldGoldWeight
                    ? invoice.oldGoldWeight.toFixed(3)
                    : "0.000"
                })</td>
                <td>${formatCurrency(invoice.oldGoldAmount || 0)}</td>
              </tr>
              ${
                invoice.roundOff
                  ? `
              <tr>
                <td>Rnd.</td>
                <td>${formatCurrency(invoice.roundOff)}</td>
              </tr>
              `
                  : ""
              }
            </table>
          </div>
          <div class="summary-right">
            <div class="total-line">
              <span>Gross</span>
              <span>${formatCurrency(invoice.subtotal)}</span>
            </div>
            ${
              invoice.discount > 0
                ? `
            <div class="total-line">
              <span>Discount</span>
              <span>-${formatCurrency(invoice.discount)}</span>
            </div>
            `
                : ""
            }
            <div class="total-line">
              <span>Net Amt</span>
              <span>${formatCurrency(invoice.total)}</span>
            </div>
            <div class="total-line">
              <span>Received</span>
              <span>${formatCurrency(invoice.cashReceived || 0)}</span>
            </div>
            <div class="total-line grand-total">
              <span>Balance</span>
              <span>${formatCurrency(invoice.balanceAmount || 0)}</span>
            </div>
          </div>
        </div>

        <table class="tax-breakdown-table">
          <thead>
            <tr>
              <th>Taxable(Rs)</th>
              <th>CGST(${formatCurrency(cgstRate)}%)</th>
              <th>SGST(${formatCurrency(sgstRate)}%)</th>
            </tr>
          </thead>
          <tbody>
            <tr>
              <td>${formatCurrency(invoice.subtotal)}</td>
              <td>${formatCurrency(cgstAmount)}</td>
              <td>${formatCurrency(sgstAmount)}</td>
            </tr>
          </tbody>
        </table>

        <div class="footer-note">
          <p>${invoice.notes || "नोट - टूटने-फूटने की कोई गारंटी नहीं है।"}</p>
        </div>
        </div>
      </div>

      <script>
        window.onload = function() {
          window.print();
          window.onafterprint = function() {
            window.close();
          };
        };
      </script>
    </body>
    </html>
  `;

    return html;
}
