# Google Sheets COD order setup

This keeps checkout on fakhmoud.com. Google Sheets is only the private order inbox; customers never visit it.

## 1. Create the sheet

1. In Google Drive, create a blank spreadsheet named `Fakhm Oud Orders`.
2. Copy the spreadsheet ID from its URL: it is the text between `/d/` and `/edit`.
3. Do not make the spreadsheet public. Keep it private to your Google account and only share it with people who need to process orders.

## 2. Add the receiver script

1. In the spreadsheet, choose **Extensions → Apps Script**.
2. Replace the starter file contents with the contents of [`Code.gs`](./Code.gs).
3. Open **Project Settings** (gear icon), then add two **Script properties**:
   - `SPREADSHEET_ID`: the ID copied in step 1.
   - `ORDER_SECRET`: create a long random phrase. Save this exact value for the website environment configuration below.
4. Click **Save**.

## 3. Deploy it

1. Click **Deploy → New deployment**.
2. Select **Web app**.
3. Set **Execute as** to **Me**.
4. Set access to **Anyone**. Customers never receive this URL; the website calls it from its private server using the secret.
5. Click **Deploy**, approve Google's permissions, and copy the URL ending in `/exec`.
6. From the function dropdown, run `authorizeNotifications` once and approve the email permission. This enables new-order emails for the addresses in `NOTIFY` at the top of `Code.gs`.

## 4. Connect the website

Add these server-only variables in the hosting provider's environment settings, then redeploy:

```text
GOOGLE_SHEETS_ORDER_WEBHOOK_URL=https://script.google.com/macros/s/.../exec
GOOGLE_SHEETS_ORDER_SECRET=the-same-ORDER_SECRET-from-step-2
```

Do not add `NEXT_PUBLIC_` to either variable and do not publish the secret. The website verifies item names and prices before sending an order; the script verifies the secret before adding a row.

## 5. Manage orders

Every successful COD checkout creates one row in the `Orders` tab with `Status` set to `New`. Filter that column to see orders waiting for confirmation, then change it manually to `Confirmed`, `Out for delivery`, `Delivered`, or `Cancelled`.

Each successful order also sends a notification email to the addresses in `NOTIFY`. Share the spreadsheet with other staff as **Editor** if they need to update order statuses.

For a new deployment version, repeat the deployment step and update `GOOGLE_SHEETS_ORDER_WEBHOOK_URL` only if Google gives you a different `/exec` URL.
