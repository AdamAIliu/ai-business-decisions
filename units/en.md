# Try the workbooks in your own currency

[简体中文](zh.md) · [Course home](../README.md) · [Original cases and checks](../tools/README.md)

Save a copy and choose English or 中文. The tabs calculate independently. **Use your own prices and costs in one currency.** No exchange rate is needed. The CNY headings in the nine original workbooks won’t change. Include the currency and scenario in your filename and label any figures you share.

Enter numbers without currency symbols. Use your spreadsheet’s decimal separator and type rates as percentages such as `30%`. Use at most two decimal places for money. Paste values only to keep the original validation rules. Keep counts, hours and percentages in their original units.

## A museum with a CAD 360 budget

A fictional Canadian museum needs 12 approved tracks. The studio generates 30 takes and waives the fee for three of them.

**Start with the [ready-to-use CAD workbook](../units/pricing-cad.xlsx?raw=true).** All three columns use Canadian dollars. B shows the original quote, C adds one free retake and D lets you try your own numbers. Skip the paste step.

**To practice entering the figures yourself**, open [01 · AI pricing](../tools/01-ai-pricing.xlsx?raw=true). Leave the original CNY examples in B and C. Use only column D for the Canadian job.

**Copy the ten numbers below and paste into D6.** They fill D6 through D15, one number per row.

```
12
30
3
360
40
4
9
60
12
25
```

The studio spends CAD 40 on setup, 4 per take and 9 per approved track. Its **direct costs are CAD 268** in `D17`. Both quotes start with a CAD 60 setup fee.

| Quote | Museum pays | Left after direct costs | Room in budget |
|---|---|---|---|
| A · CAD 12 per billable take | `D18` 384 | `D19` 116 | `D20` (24) |
| B · CAD 25 per approved track | `D21` 360 | `D22` 92 | `D23` 0 |

A exceeds the budget by CAD 24. B fits exactly. Now fix one more mistake for free. Change `D7` to 31 and `D8` to 4. Neither invoice changes. The studio has CAD 88 left under B. If `D22` still shows 92, check that the sheet has recalculated.

## Which cells should I change?

Use the pale green cells on either tab. In 02, 04, 07 and 08 each column from B to D is a separate scenario. Update **every price and cost** in each scenario you plan to compare. The linked lessons explain the decisions. Some workbooks use different starting figures.

| Workbook | Editable range | Money inputs | What carries over from the case |
|---|---|---|---|
| [01 · AI pricing](../tools/01-ai-pricing.xlsx?raw=true) | `D6:D15` | `D9:D15` | [22](../en/lessons/22.md) · Count free retakes in total takes. Allow at least one billable take per approved track. |
| [02 · Unit economics](../tools/02-unit-economics.xlsx?raw=true) | `B6:D14` | Rows 7–9, 11, 14 | [01](../en/lessons/01.md) · This version pools hours for one month. You deliver and collect payment in the same month. Count labor only once. |
| [03 · Market sizing](../tools/03-market-size.xlsx?raw=true) | `A6:E6`, `A8:D8`, `B11:B22` | `A8` | [17](../en/lessons/17.md) · One location per buyer. Round the number of new customers down each month. Active stores stay through December. Excess demand drops out. |
| [04 · Sales funnel](../tools/04-sales-funnel.xlsx?raw=true) | `B6:D14` | Rows 6–7 | [03](../en/lessons/03.md) · Use win rate by deal count. Each trial must fit in one week. Count the value of signed contracts. |
| [05 · Cash calendar](../tools/05-cash-calendar.xlsx?raw=true) | `A6:B6`, `A11:C22` | `A6:B6`, `B11:C22` | [09](../en/lessons/09.md) · Dates are labels. List events in payment order. Enter receipts in B and payments in C as positive amounts. Enter 0 in unused amount cells. Use one row per transaction. |
| [06 · Renewals](../tools/06-renewals.xlsx?raw=true) | `A7:C18` | `B7:C18` | [08](../en/lessons/08.md) · Give each buyer a unique ID. Use comparable terms and a positive amount due. Clear columns A–C only in unused rows. Leave C empty for pending, enter 0 for a confirmed loss. Pending buyers stay in the denominator. |
| [07 · AI pilot returns](../tools/07-ai-pilot.xlsx?raw=true) | `B6:D17` | Rows 14–16 | [34](../en/lessons/34.md) · Row 14 is value per minute. Keep time value and cash savings separate. One critical error reaching a customer stops the pilot. |
| [08 · Staffing](../tools/08-staffing.xlsx?raw=true) | `B6:D16` | Rows 15–16 | [10](../en/lessons/10.md) · Repeat one weekly schedule. Deduct coaching time from experienced staff. Enter contribution per extra job and monthly cost per hire. |
| [09 · 100-day plan](../tools/09-hundred-days.xlsx?raw=true) | `A6:E6`, `A8:E8`, `A15:E20`, `B21:B23` | `A6:E6`, `A8` | [36](../en/lessons/36.md) · Only direct customers pay deposits, capped at the lower of the fee and the cost per job. Collect balances after paying all costs. Update the written plan and amounts in rows 15–23 by hand. |

Keep an untouched copy for the [course checks](../tools/README.md). The examples printed on each sheet keep their original figures when you edit a cell.
