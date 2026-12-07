-- Telegram low-stock alerts: remember per product which alert was already
-- sent, so an alert goes out once when stock crosses the threshold, not on
-- every sale. See api/_lib/stockAlerts.ts.
alter table products
  add column low_alert_sent boolean not null default false,
  add column out_alert_sent boolean not null default false;

-- Products already low or out today count as alerted; the daily summary
-- lists them. They alert again after being restocked above the threshold.
update products
   set low_alert_sent = stock <= low_stock_threshold,
       out_alert_sent = stock = 0;
