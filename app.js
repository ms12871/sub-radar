const STORAGE_KEY = "subradar_items_v1";
let subscriptions = JSON.parse(localStorage.getItem(STORAGE_KEY)) || [];
let editingId = null;

const subForm = document.getElementById("subForm");
const subList = document.getElementById("subList");
const formTitle = document.getElementById("formTitle");
const submitBtn = document.getElementById("submitBtn");
const cancelEditBtn = document.getElementById("cancelEditBtn");
const monthlyTotalEl = document.getElementById("monthlyTotal");
const yearlyTotalEl = document.getElementById("yearlyTotal");
const upcomingCountEl = document.getElementById("upcomingCount");

function cancelEditing() {
  editingId = null;
  subForm.reset();
  formTitle.textContent = "Add Subscription or Trial";
  submitBtn.textContent = "Add";
  cancelEditBtn.hidden = true;
}

// Save state to browser localStorage
function saveSubscriptions() {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(subscriptions));
  render();
}

// Calculate days remaining until renewal
function getDaysUntil(dateString) {
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const target = new Date(dateString + "T00:00:00");
  const diffTime = target - today;
  return Math.ceil(diffTime / (1000 * 60 * 60 * 24));
}

// Generate and download a native .ics calendar alert (triggers 2 days prior)
function downloadICS(sub) {
  const cleanDate = sub.nextDate.replace(/-/g, "");
  const title = sub.isTrial
    ? `Cancel Free Trial: ${sub.name} ($${sub.cost.toFixed(2)})`
    : `Subscription Renewal: ${sub.name} ($${sub.cost.toFixed(2)})`;

  const icsContent = [
    "BEGIN:VCALENDAR",
    "VERSION:2.0",
    "PRODID:-//SubRadar//Local Bill Tracker//EN",
    "BEGIN:VEVENT",
    `UID:${sub.id}@subradar.local`,
    `DTSTAMP:${new Date().toISOString().replace(/[-:]/g, "").split(".")[0]}Z`,
    `DTSTART;VALUE=DATE:${cleanDate}`,
    `SUMMARY:${title}`,
    `DESCRIPTION:Billing cycle: ${sub.cycle}. Generated via SubRadar.`,
    "BEGIN:VALARM",
    "TRIGGER:-P2D",
    "ACTION:DISPLAY",
    `DESCRIPTION:Reminder: ${title} in 2 days`,
    "END:VALARM",
    "END:VEVENT",
    "END:VCALENDAR"
  ].join("\r\n");

  const blob = new Blob([icsContent], { type: "text/calendar;charset=utf-8" });
  const link = document.createElement("a");
  link.href = URL.createObjectURL(blob);
  link.download = `${sub.name.toLowerCase().replace(/\s+/g, "-")}-reminder.ics`;
  link.click();
}

// Render dashboard metrics and sorted subscription cards
function render() {
  let monthlySum = 0;
  let upcoming = 0;

  // Sort by soonest renewal date
  const sorted = [...subscriptions].sort((a, b) => new Date(a.nextDate) - new Date(b.nextDate));

  sorted.forEach((sub) => {
    const cost = parseFloat(sub.cost);
    if (sub.cycle === "monthly") monthlySum += cost;
    if (sub.cycle === "yearly") monthlySum += cost / 12;
    if (sub.cycle === "weekly") monthlySum += (cost * 52) / 12;

    const daysLeft = getDaysUntil(sub.nextDate);
    if (daysLeft >= 0 && daysLeft <= 7) upcoming++;
  });

  monthlyTotalEl.textContent = `$${monthlySum.toFixed(2)}`;
  yearlyTotalEl.textContent = `$${(monthlySum * 12).toFixed(2)}`;
  upcomingCountEl.textContent = upcoming;

  if (sorted.length === 0) {
    subList.innerHTML = `<div class="empty-state">No subscriptions tracked yet. Add one above to calculate your burn rate.</div>`;
    return;
  }

  subList.innerHTML = sorted
    .map((sub) => {
      const daysLeft = getDaysUntil(sub.nextDate);
      const isUrgent = daysLeft >= 0 && daysLeft <= 7;
      const dueText =
        daysLeft < 0
          ? `Overdue by ${Math.abs(daysLeft)}d`
          : daysLeft === 0
          ? "Due today"
          : `In ${daysLeft} day${daysLeft === 1 ? "" : "s"} (${sub.nextDate})`;

      return `
        <div class="sub-item ${isUrgent ? "urgent" : ""}">
          <div class="sub-info">
            <h3>
              ${sub.name}
              ${sub.isTrial ? `<span class="badge badge-trial">Free Trial</span>` : ""}
              ${isUrgent ? `<span class="badge badge-urgent">Due Soon</span>` : ""}
            </h3>
            <div class="sub-meta">${dueText} • Billed ${sub.cycle}</div>
          </div>
          <div class="sub-actions">
            <span class="sub-price">$${parseFloat(sub.cost).toFixed(2)}</span>
            <button class="btn-ics" onclick="handleICS('${sub.id}')" title="Add 2-day advance reminder to Apple/Google Calendar">+ Calendar</button>
            <button class="btn-edit" onclick="editSub('${sub.id}')">Edit</button>
            <button class="btn-delete" onclick="deleteSub('${sub.id}')">Remove</button>
          </div>
        </div>
      `;
    })
    .join("");
}

// Add new subscription
subForm.addEventListener("submit", (e) => {
  e.preventDefault();
  const updatedFields = {
    name: document.getElementById("name").value.trim(),
    cost: parseFloat(document.getElementById("cost").value),
    cycle: document.getElementById("cycle").value,
    nextDate: document.getElementById("nextDate").value,
    isTrial: document.getElementById("isTrial").checked
  };

  if (editingId) {
    const index = subscriptions.findIndex((sub) => sub.id === editingId);
    if (index === -1) {
      alert("This subscription is no longer available.");
      cancelEditing();
      return;
    }
    subscriptions[index] = { ...subscriptions[index], ...updatedFields };
  } else {
    subscriptions.push({ id: crypto.randomUUID(), ...updatedFields });
  }

  cancelEditing();
  saveSubscriptions();
});

// Global handlers for inline buttons
window.editSub = (id) => {
  const sub = subscriptions.find((item) => item.id === id);
  if (!sub) return;

  editingId = id;
  document.getElementById("name").value = sub.name;
  document.getElementById("cost").value = sub.cost;
  document.getElementById("cycle").value = sub.cycle;
  document.getElementById("nextDate").value = sub.nextDate;
  document.getElementById("isTrial").checked = sub.isTrial;
  formTitle.textContent = "Edit Subscription";
  submitBtn.textContent = "Save Changes";
  cancelEditBtn.hidden = false;
  document.querySelector(".form-section").scrollIntoView({ behavior: "smooth", block: "center" });
  document.getElementById("name").focus();
};

window.deleteSub = (id) => {
  subscriptions = subscriptions.filter((s) => s.id !== id);
  if (editingId === id) cancelEditing();
  saveSubscriptions();
};

cancelEditBtn.addEventListener("click", cancelEditing);

window.handleICS = (id) => {
  const sub = subscriptions.find((s) => s.id === id);
  if (sub) downloadICS(sub);
};

// JSON Export & Import (so users can move data between devices)
document.getElementById("exportBtn").addEventListener("click", () => {
  const blob = new Blob([JSON.stringify(subscriptions, null, 2)], { type: "application/json" });
  const link = document.createElement("a");
  link.href = URL.createObjectURL(blob);
  link.download = `subradar-backup-${new Date().toISOString().slice(0, 10)}.json`;
  link.click();
});

document.getElementById("importInput").addEventListener("change", (e) => {
  const file = e.target.files[0];
  if (!file) return;
  const reader = new FileReader();
  reader.onload = (event) => {
    try {
      const imported = JSON.parse(event.target.result);
      if (Array.isArray(imported)) {
        subscriptions = imported;
        saveSubscriptions();
      }
    } catch {
      alert("Invalid backup file.");
    }
  };
  reader.readAsText(file);
});

// Initial render
render();