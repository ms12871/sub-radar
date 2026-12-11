# SubRadar

SubRadar is a lightweight, local-first subscription and free-trial tracker. It helps you keep an eye on recurring costs and upcoming renewal dates. Your entries are stored in your browser, so the app does not require an account or a backend.

## What it does

- Track subscriptions and free trials with a service name, cost, billing cycle, and next renewal date.
- Show monthly-equivalent spending, an annual projection, and the number of renewals due within the next seven days.
- Sort entries by their next renewal date and highlight upcoming renewals.
- Edit or remove entries as your subscription details change.
- Export a JSON backup or import one to restore your entries.
- Download an `.ics` calendar reminder for an entry, scheduled two days before its renewal.
- Remove entries you no longer need.

## Run locally

Open `index.html` in a browser, or serve this folder with a local web server, for example:

```sh
python3 -m http.server 8000
```

Then visit <http://localhost:8000>.

## Data and privacy

Subscription data is saved in the browser's `localStorage` on the device and browser you use. Clearing browser data removes saved entries, so export a backup if you want to keep a copy. Imported backups replace the current list.
