/**
 * Fakhm Oud COD order receiver for Google Apps Script.
 *
 * Before deploying, open Project Settings > Script properties and add:
 * - SPREADSHEET_ID: the ID from your Google Sheet URL
 * - ORDER_SECRET: a long, random value also saved in the website environment
 */

const ORDER_SHEET_NAME = "Orders";
// Comma-separated addresses that receive every new-order alert.
const NOTIFY = "ebrahimbintariq@gmail.com,Mudershabbir000@gmail.com";
const HEADERS = [
  "Order Number",
  "Status",
  "Payment Method",
  "Customer Name",
  "Phone",
  "Email",
  "Emirate",
  "Address",
  "Notes",
  "Items",
  "Subtotal (AED)",
  "Order Total (AED)",
  "Submitted At",
  "Source",
];

function doPost(event) {
  try {
    const payload = JSON.parse(event.postData.contents);
    const properties = PropertiesService.getScriptProperties();
    const secret = properties.getProperty("ORDER_SECRET");
    const spreadsheetId = properties.getProperty("SPREADSHEET_ID");

    if (!secret || !spreadsheetId || payload.secret !== secret) {
      return json({ ok: false, error: "Unauthorized" });
    }

    const lock = LockService.getScriptLock();
    lock.waitLock(10_000);
    try {
      const spreadsheet = SpreadsheetApp.openById(spreadsheetId);
      const sheet = spreadsheet.getSheetByName(ORDER_SHEET_NAME) || spreadsheet.insertSheet(ORDER_SHEET_NAME);
      if (sheet.getLastRow() === 0) {
        sheet.appendRow(HEADERS);
        sheet.setFrozenRows(1);
      }

      sheet.appendRow([
        safeCell(payload.orderNumber),
        safeCell(payload.status),
        safeCell(payload.paymentMethod),
        safeCell(payload.customerName),
        safeCell(payload.phone),
        safeCell(payload.email),
        safeCell(payload.emirate),
        safeCell(payload.address),
        safeCell(payload.notes),
        safeCell(payload.items),
        Number(payload.subtotalAed),
        Number(payload.orderTotalAed),
        safeCell(payload.submittedAt),
        safeCell(payload.source),
      ]);
    } finally {
      lock.releaseLock();
    }

    MailApp.sendEmail({
      to: NOTIFY,
      subject: `New Fakhm Oud COD order ${payload.orderNumber}`,
      body: [
        "A new cash-on-delivery order has arrived.",
        "",
        `Order: ${payload.orderNumber}`,
        `Customer: ${payload.customerName}`,
        `Phone: ${payload.phone}`,
        `Address: ${payload.address}`,
        "Items:",
        payload.items,
        "",
        `Total: ${payload.orderTotalAed} AED`,
        "",
        "Open Fakhm Oud Orders in Google Sheets to update the status.",
      ].join("\\n"),
    });

    return json({ ok: true });
  } catch (error) {
    console.error(error);
    return json({ ok: false, error: "Order could not be saved" });
  }
}

function safeCell(value) {
  const text = value == null ? "" : String(value);
  return /^[=+\-@]/.test(text) ? `'${text}` : text;
}

function json(value) {
  return ContentService.createTextOutput(JSON.stringify(value)).setMimeType(ContentService.MimeType.JSON);
}

// Run this once from the Apps Script editor so Google asks you to authorize
// sending the new-order notifications above.
function authorizeNotifications() {
  return MailApp.getRemainingDailyQuota();
}
