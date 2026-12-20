# Website analytics + lead capture — setup

Both features are already built into `index.html`. They stay switched off until you
paste two values into the **SITE SETTINGS** block near the top of `index.html`:

```js
window.TPP_CONFIG = {
  ga4Id: '',          // e.g. 'G-AB12CD34EF'
  leadEndpoint: ''    // e.g. 'https://script.google.com/macros/s/XXXX/exec'
};
```

## 1. Google Analytics 4 (free, about 10 minutes)

1. Go to https://analytics.google.com and sign in with the business Google account.
2. Admin → **Create → Property**. Name: `The Pinnacle Pane`, time zone India, currency INR.
3. Business details → choose **Generate leads** as the objective.
4. Create a **Web** data stream for `https://thepinnaclepane.com`.
5. Copy the **Measurement ID** (starts with `G-`) and paste it as `ga4Id`.
6. After the site updates, in GA4 go to Admin → Events and mark `generate_lead`
   as a **Key event** (that is your enquiry count). `whatsapp_click` and
   `phone_click` are tracked too.

What gets tracked: page views, enquiry form submits (`generate_lead`, with the
product chosen), every WhatsApp button click and every phone-number click.

## 2. Lead capture to a Google Sheet (free, about 10 minutes)

1. Create a new Google Sheet (same Google account), name it `TPP Website Leads`.
2. In the sheet: **Extensions → Apps Script**. Delete the sample code, paste in all
   of `docs/lead-capture-apps-script.gs`, and press Save.
3. Change `NOTIFY_EMAIL` at the top if enquiries should go to a different inbox.
4. **Deploy → New deployment** → type **Web app**.
   - Execute as: **Me**
   - Who has access: **Anyone**
5. Click Deploy, allow the permissions it asks for (it needs to edit this sheet and
   send email as you), and copy the **Web app URL** ending in `/exec`.
6. Paste that URL as `leadEndpoint`.

From then on every enquiry is saved as a row (with a `Status` column you can change
to Called / Quoted / Won / Lost), you get an email for each one, and a
**"No WhatsApp? Request a Call Back"** button appears under the form.

If you later edit the script, use **Deploy → Manage deployments → Edit → New version**
so the same URL keeps working.

## Search Console (free, recommended at the same time)

1. Go to https://search.google.com/search-console → Add property → **Domain**
   `thepinnaclepane.com`, and add the TXT record it shows at your domain registrar.
2. Sitemaps → submit `https://thepinnaclepane.com/sitemap.xml`.
3. Link it to GA4 (GA4 Admin → Product links → Search Console).
