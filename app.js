const STORAGE_KEYS = {
  ads: "ad-spend-records-v1",
  sales: "weekly-sales-records-v1",
  salesTarget: "weekly-sales-target-v1",
};

const adPlatforms = [
  { key: "naverSa", label: "네이버 S.A" },
  { key: "naverDa", label: "네이버 D.A" },
  { key: "esmplus", label: "ESM Plus" },
  { key: "elevenst", label: "11번가 AD" },
  { key: "coupang", label: "쿠팡 AD" },
];

const state = {
  ads: readStorage(STORAGE_KEYS.ads, []),
  sales: readStorage(STORAGE_KEYS.sales, []),
  salesTarget: readStorage(STORAGE_KEYS.salesTarget, 0),
};

const elements = {
  tabs: document.querySelectorAll(".tab-button"),
  panels: document.querySelectorAll(".tab-panel"),
  adForm: document.getElementById("ad-form"),
  adDate: document.getElementById("ad-date"),
  adNote: document.getElementById("ad-note"),
  adInputs: {
    naverSa: document.getElementById("naver-sa"),
    naverDa: document.getElementById("naver-da"),
    esmplus: document.getElementById("esmplus"),
    elevenst: document.getElementById("elevenst"),
    coupang: document.getElementById("coupang"),
  },
  adFormReset: document.getElementById("ad-form-reset"),
  adSummaryDate: document.getElementById("ad-summary-date"),
  adSummaryPlatforms: document.getElementById("ad-summary-platforms"),
  adLiveTotal: document.getElementById("ad-live-total"),
  currentWeekTotal: document.getElementById("current-week-total"),
  previousWeekTotal: document.getElementById("previous-week-total"),
  selectedDayTotal: document.getElementById("selected-day-total"),
  adFilterStart: document.getElementById("ad-filter-start"),
  adFilterEnd: document.getElementById("ad-filter-end"),
  adExport: document.getElementById("ad-export"),
  adTableBody: document.getElementById("ad-table-body"),
  salesTargetForm: document.getElementById("sales-target-form"),
  weeklyTarget: document.getElementById("weekly-target"),
  salesForm: document.getElementById("sales-form"),
  salesDate: document.getElementById("sales-date"),
  salesNote: document.getElementById("sales-note"),
  salesAmount: document.getElementById("sales-amount"),
  salesLiveTotal: document.getElementById("sales-live-total"),
  salesWeekDate: document.getElementById("sales-week-date"),
  salesFormReset: document.getElementById("sales-form-reset"),
  targetTotal: document.getElementById("target-total"),
  salesWeekTotal: document.getElementById("sales-week-total"),
  achievementRate: document.getElementById("achievement-rate"),
  progressCaption: document.getElementById("progress-caption"),
  progressFill: document.getElementById("progress-fill"),
  salesTableBody: document.getElementById("sales-table-body"),
  toastTemplate: document.getElementById("toast-template"),
};

bootstrap();

function bootstrap() {
  const today = formatDateInput(new Date());
  elements.adDate.value = today;
  elements.adSummaryDate.value = today;
  elements.salesDate.value = today;
  elements.salesWeekDate.value = today;
  elements.weeklyTarget.value = state.salesTarget || 0;

  bindEvents();
  renderAll();
}

function bindEvents() {
  elements.tabs.forEach((tab) => {
    tab.addEventListener("click", () => {
      elements.tabs.forEach((button) => button.classList.remove("active"));
      elements.panels.forEach((panel) => panel.classList.remove("active"));
      tab.classList.add("active");
      document.getElementById(tab.dataset.tabTarget).classList.add("active");
    });
  });

  elements.adForm.addEventListener("submit", handleAdSubmit);
  elements.adFormReset.addEventListener("click", resetAdForm);
  elements.adSummaryDate.addEventListener("change", renderAdSummary);
  elements.adFilterStart.addEventListener("change", renderAdTable);
  elements.adFilterEnd.addEventListener("change", renderAdTable);
  elements.adExport.addEventListener("click", exportAdCsv);
  Object.values(elements.adInputs).forEach((input) => {
    input.addEventListener("input", renderAdLiveTotal);
  });

  elements.salesTargetForm.addEventListener("submit", handleSalesTargetSubmit);
  elements.salesForm.addEventListener("submit", handleSalesSubmit);
  elements.salesFormReset.addEventListener("click", resetSalesForm);
  elements.salesWeekDate.addEventListener("change", renderSalesSummary);
  elements.salesAmount.addEventListener("input", renderSalesLiveTotal);
}

function handleAdSubmit(event) {
  event.preventDefault();

  const record = {
    date: elements.adDate.value,
    note: elements.adNote.value.trim(),
  };

  adPlatforms.forEach(({ key }) => {
    record[key] = sanitizeNumber(elements.adInputs[key].value);
  });
  record.total = calculateAdTotal(record);

  upsertByDate(state.ads, record);
  state.ads.sort(sortByDateDesc);
  writeStorage(STORAGE_KEYS.ads, state.ads);

  renderAdSection();
  toast(`${record.date} 광고비가 저장되었습니다.`);
}

function handleSalesTargetSubmit(event) {
  event.preventDefault();
  state.salesTarget = sanitizeNumber(elements.weeklyTarget.value);
  writeStorage(STORAGE_KEYS.salesTarget, state.salesTarget);
  renderSalesSummary();
  toast("주간 목표 매출액을 저장했습니다.");
}

function handleSalesSubmit(event) {
  event.preventDefault();

  const record = {
    date: elements.salesDate.value,
    amount: sanitizeNumber(elements.salesAmount.value),
    note: elements.salesNote.value.trim(),
  };

  upsertByDate(state.sales, record);
  state.sales.sort(sortByDateDesc);
  writeStorage(STORAGE_KEYS.sales, state.sales);

  renderSalesSection();
  toast(`${record.date} 매출이 저장되었습니다.`);
}

function renderAll() {
  renderAdSection();
  renderSalesSection();
}

function renderAdSection() {
  renderAdLiveTotal();
  renderAdSummary();
  renderAdTable();
}

function renderSalesSection() {
  renderSalesLiveTotal();
  renderSalesSummary();
  renderSalesTable();
}

function renderAdLiveTotal() {
  const total = adPlatforms.reduce((sum, { key }) => sum + sanitizeNumber(elements.adInputs[key].value), 0);
  elements.adLiveTotal.textContent = formatCurrency(total);
}

function renderSalesLiveTotal() {
  elements.salesLiveTotal.textContent = formatCurrency(sanitizeNumber(elements.salesAmount.value));
}

function renderAdSummary() {
  const today = new Date();
  const currentWeek = getWeekRange(today);
  const previousWeek = getWeekRange(addDays(currentWeek.start, -7));
  const selectedDate = elements.adSummaryDate.value || formatDateInput(today);

  elements.currentWeekTotal.textContent = formatCurrency(sumTotals(filterByRange(state.ads, currentWeek)));
  elements.previousWeekTotal.textContent = formatCurrency(sumTotals(filterByRange(state.ads, previousWeek)));

  const selected = state.ads.find((item) => item.date === selectedDate);
  const selectedTotal = selected ? selected.total : 0;
  elements.selectedDayTotal.textContent = formatCurrency(selectedTotal);
  elements.adSummaryPlatforms.value = selected
    ? adPlatforms.map(({ key, label }) => `${label} ${formatCurrency(selected[key])}`).join(" / ")
    : "기록 없음";
}

function renderAdTable() {
  const filtered = getFilteredAds();

  if (!filtered.length) {
    elements.adTableBody.innerHTML =
      '<tr><td colspan="9" class="empty-cell">선택한 기간에 해당하는 광고비 데이터가 없습니다.</td></tr>';
    return;
  }

  elements.adTableBody.innerHTML = filtered
    .map(
      (item) => `
        <tr>
          <td>${item.date}</td>
          <td>${formatCurrency(item.naverSa)}</td>
          <td>${formatCurrency(item.naverDa)}</td>
          <td>${formatCurrency(item.esmplus)}</td>
          <td>${formatCurrency(item.elevenst)}</td>
          <td>${formatCurrency(item.coupang)}</td>
          <td>${formatCurrency(item.total)}</td>
          <td>${escapeHtml(item.note || "-")}</td>
          <td>
            <div class="action-row">
              <button class="action-btn edit" type="button" data-edit-ad="${item.date}">수정</button>
              <button class="action-btn delete" type="button" data-delete-ad="${item.date}">삭제</button>
            </div>
          </td>
        </tr>
      `
    )
    .join("");

  elements.adTableBody.querySelectorAll("[data-edit-ad]").forEach((button) => {
    button.addEventListener("click", () => populateAdForm(button.dataset.editAd));
  });
  elements.adTableBody.querySelectorAll("[data-delete-ad]").forEach((button) => {
    button.addEventListener("click", () => deleteAdRecord(button.dataset.deleteAd));
  });
}

function renderSalesSummary() {
  const referenceDate = elements.salesWeekDate.value ? parseDateInput(elements.salesWeekDate.value) : new Date();
  const weekRange = getWeekRange(referenceDate);
  const weekRecords = filterByRange(state.sales, weekRange);
  const weekTotal = weekRecords.reduce((sum, item) => sum + item.amount, 0);
  const target = Number(state.salesTarget) || 0;
  const rate = target > 0 ? (weekTotal / target) * 100 : 0;
  const cappedRate = Math.min(rate, 100);

  elements.targetTotal.textContent = formatCurrency(target);
  elements.salesWeekTotal.textContent = formatCurrency(weekTotal);
  elements.achievementRate.textContent = `${rate.toFixed(1)}%`;
  elements.progressCaption.textContent =
    target > 0 ? `${weekRange.label} 기준 ${formatCurrency(weekTotal)} / ${formatCurrency(target)}` : "목표를 설정해 주세요";
  elements.progressFill.style.width = `${cappedRate}%`;
}

function renderSalesTable() {
  if (!state.sales.length) {
    elements.salesTableBody.innerHTML =
      '<tr><td colspan="5" class="empty-cell">아직 저장된 매출 데이터가 없습니다.</td></tr>';
    return;
  }

  elements.salesTableBody.innerHTML = state.sales
    .map((item) => {
      const weekRange = getWeekRange(parseDateInput(item.date));
      return `
        <tr>
          <td>${item.date}</td>
          <td>${formatCurrency(item.amount)}</td>
          <td>${weekRange.label}</td>
          <td>${escapeHtml(item.note || "-")}</td>
          <td>
            <div class="action-row">
              <button class="action-btn edit" type="button" data-edit-sales="${item.date}">수정</button>
              <button class="action-btn delete" type="button" data-delete-sales="${item.date}">삭제</button>
            </div>
          </td>
        </tr>
      `;
    })
    .join("");

  elements.salesTableBody.querySelectorAll("[data-edit-sales]").forEach((button) => {
    button.addEventListener("click", () => populateSalesForm(button.dataset.editSales));
  });
  elements.salesTableBody.querySelectorAll("[data-delete-sales]").forEach((button) => {
    button.addEventListener("click", () => deleteSalesRecord(button.dataset.deleteSales));
  });
}

function populateAdForm(date) {
  const record = state.ads.find((item) => item.date === date);
  if (!record) return;

  elements.adDate.value = record.date;
  elements.adNote.value = record.note || "";
  adPlatforms.forEach(({ key }) => {
    elements.adInputs[key].value = record[key];
  });
  window.scrollTo({ top: 0, behavior: "smooth" });
}

function populateSalesForm(date) {
  const record = state.sales.find((item) => item.date === date);
  if (!record) return;

  elements.salesDate.value = record.date;
  elements.salesAmount.value = record.amount;
  elements.salesNote.value = record.note || "";
  elements.salesWeekDate.value = record.date;

  document.querySelector('[data-tab-target="sales-dashboard"]').click();
  window.scrollTo({ top: 0, behavior: "smooth" });
}

function deleteAdRecord(date) {
  state.ads = state.ads.filter((item) => item.date !== date);
  writeStorage(STORAGE_KEYS.ads, state.ads);
  renderAdSection();
  toast(`${date} 광고비 기록을 삭제했습니다.`);
}

function deleteSalesRecord(date) {
  state.sales = state.sales.filter((item) => item.date !== date);
  writeStorage(STORAGE_KEYS.sales, state.sales);
  renderSalesSection();
  toast(`${date} 매출 기록을 삭제했습니다.`);
}

function resetAdForm() {
  elements.adForm.reset();
  elements.adDate.value = formatDateInput(new Date());
  Object.values(elements.adInputs).forEach((input) => {
    input.value = 0;
  });
}

function resetSalesForm() {
  elements.salesForm.reset();
  elements.salesDate.value = formatDateInput(new Date());
  elements.salesWeekDate.value = formatDateInput(new Date());
  elements.salesAmount.value = 0;
}

function getFilteredAds() {
  const start = elements.adFilterStart.value;
  const end = elements.adFilterEnd.value;

  return state.ads.filter((item) => {
    if (start && item.date < start) return false;
    if (end && item.date > end) return false;
    return true;
  });
}

function exportAdCsv() {
  const records = getFilteredAds();
  if (!records.length) {
    toast("내보낼 광고비 데이터가 없습니다.");
    return;
  }

  const headers = ["날짜", "네이버 S.A", "네이버 D.A", "ESM Plus", "11번가 AD", "쿠팡 AD", "합계", "메모"];
  const rows = records.map((item) => [
    item.date,
    item.naverSa,
    item.naverDa,
    item.esmplus,
    item.elevenst,
    item.coupang,
    item.total,
    item.note || "",
  ]);
  const csvContent = [headers, ...rows]
    .map((row) => row.map((value) => `"${String(value).replaceAll('"', '""')}"`).join(","))
    .join("\n");

  const blob = new Blob(["\uFEFF" + csvContent], { type: "text/csv;charset=utf-8;" });
  const link = document.createElement("a");
  const url = URL.createObjectURL(blob);
  link.href = url;
  link.download = buildCsvFilename();
  link.click();
  URL.revokeObjectURL(url);

  toast("광고비 CSV 파일을 내려받았습니다.");
}

function buildCsvFilename() {
  const start = elements.adFilterStart.value || "all";
  const end = elements.adFilterEnd.value || "all";
  return `ad-spend-${start}-${end}.csv`;
}

function getWeekRange(date) {
  const normalized = new Date(date);
  normalized.setHours(0, 0, 0, 0);
  const day = normalized.getDay();
  const diffToMonday = day === 0 ? -6 : 1 - day;
  const start = addDays(normalized, diffToMonday);
  const end = addDays(start, 6);

  return {
    start,
    end,
    label: `${formatDateInput(start)} ~ ${formatDateInput(end)}`,
  };
}

function filterByRange(records, range) {
  const start = formatDateInput(range.start);
  const end = formatDateInput(range.end);
  return records.filter((item) => item.date >= start && item.date <= end);
}

function calculateAdTotal(record) {
  return adPlatforms.reduce((sum, { key }) => sum + sanitizeNumber(record[key]), 0);
}

function upsertByDate(collection, record) {
  const existingIndex = collection.findIndex((item) => item.date === record.date);
  if (existingIndex >= 0) {
    collection[existingIndex] = record;
    return;
  }
  collection.push(record);
}

function sumTotals(records) {
  return records.reduce((sum, item) => sum + (item.total || 0), 0);
}

function sortByDateDesc(a, b) {
  return b.date.localeCompare(a.date);
}

function sanitizeNumber(value) {
  const parsed = Number(value);
  return Number.isFinite(parsed) && parsed >= 0 ? parsed : 0;
}

function formatCurrency(value) {
  return new Intl.NumberFormat("ko-KR", {
    style: "currency",
    currency: "KRW",
    maximumFractionDigits: 2,
  }).format(value || 0);
}

function formatDateInput(date) {
  const normalized = new Date(date);
  const year = normalized.getFullYear();
  const month = String(normalized.getMonth() + 1).padStart(2, "0");
  const day = String(normalized.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

function addDays(date, amount) {
  const next = new Date(date);
  next.setDate(next.getDate() + amount);
  return next;
}

function parseDateInput(value) {
  const [year, month, day] = value.split("-").map(Number);
  return new Date(year, month - 1, day);
}

function readStorage(key, fallback) {
  try {
    const raw = localStorage.getItem(key);
    return raw ? JSON.parse(raw) : fallback;
  } catch (error) {
    console.error(error);
    return fallback;
  }
}

function writeStorage(key, value) {
  localStorage.setItem(key, JSON.stringify(value));
}

function toast(message) {
  let stack = document.querySelector(".toast-stack");
  if (!stack) {
    stack = document.createElement("div");
    stack.className = "toast-stack";
    document.body.appendChild(stack);
  }

  const node = elements.toastTemplate.content.firstElementChild.cloneNode(true);
  node.textContent = message;
  stack.appendChild(node);

  setTimeout(() => {
    node.remove();
  }, 2600);
}

function escapeHtml(value) {
  return String(value)
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#39;");
}
