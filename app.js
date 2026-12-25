const byId = (id) => document.getElementById(id);

let contactsFeatureApproved = false;
let selectedContacts = [];

byId("enableContacts").addEventListener("click", () => {
  contactsFeatureApproved = true;
  byId("contactArea").hidden = false;
  byId("contactStatus").textContent =
    "تم تفعيل الميزة. اختر جهات الاتصال بنفسك للمتابعة.";
  byId("enableContacts").textContent = "تمت الموافقة على تفعيل الميزة";
  byId("enableContacts").disabled = true;
});

byId("pickContacts").addEventListener("click", async () => {
  if (!contactsFeatureApproved) {
    byId("contactStatus").textContent =
      "يجب الموافقة أولاً على تفعيل البحث بالاسم.";
    return;
  }

  if (!("contacts" in navigator) || !navigator.contacts?.select) {
    byId("contactStatus").textContent =
      "متصفحك لا يدعم اختيار جهات الاتصال. جرّب متصفحاً متوافقاً أو استخدم البحث بالرقم.";
    return;
  }

  try {
    selectedContacts = await navigator.contacts.select(["name", "tel"], {
      multiple: true
    });
    renderContactMatches();
    byId("contactStatus").textContent = selectedContacts.length
      ? `تم اختيار ${selectedContacts.length} جهة اتصال من اختيارك.`
      : "لم تختر أي جهة اتصال.";
  } catch (error) {
    byId("contactStatus").textContent =
      error.name === "AbortError"
        ? "ألغيت اختيار جهات الاتصال."
        : "تعذر الوصول إلى جهات الاتصال.";
  }
});

byId("contactName").addEventListener("input", renderContactMatches);

function renderContactMatches() {
  const query = byId("contactName").value.trim().toLocaleLowerCase();
  const list = byId("contactResults");
  list.replaceChildren();

  const matches = selectedContacts.filter((contact) =>
    (contact.name || []).some((name) =>
      name.toLocaleLowerCase().includes(query)
    )
  );

  for (const contact of matches) {
    const item = document.createElement("li");
    const name = (contact.name || []).join(" ") || "اسم غير متاح";
    const phone = (contact.tel || []).join("، ");
    item.textContent = phone ? `${name} — ${phone}` : name;
    list.append(item);
  }
}

const API_BASE = "https://yemen-caller-id.onrender.com";

byId("numberSearch").addEventListener("click", async () => {
  const number = byId("number").value.trim();
  const result = byId("numberResult");
  if (!number) {
    result.textContent = "يرجى إدخال رقم الهاتف.";
    return;
  }
  result.textContent = "جارٍ البحث… قد يتأخر أول بحث قليلاً.";
  try {
    const response = await fetch(
      `${API_BASE}/api/search?number=${encodeURIComponent(number)}`
    );
    const data = await response.json();
    if (!response.ok) throw new Error(data.detail || "تعذر البحث");
    const carrier = data.carrier?.ar ? `الشركة: ${data.carrier.ar}. ` : "";
    if (data.found && data.entries?.length) {
      const names = data.entries.map((entry) => entry.display_name).join("، ");
      result.textContent = `${carrier}الاسم المعتمد: ${names}`;
    } else {
      result.textContent = `${carrier}${data.message || "لا توجد أسماء معتمدة لهذا الرقم حالياً"}`;
    }
  } catch (error) {
    result.textContent = "تعذر الاتصال بالسيرفر. تحقق من الشبكة وحاول مرة أخرى.";
  }
});

byId("number").addEventListener("keydown", (event) => {
  if (event.key === "Enter") byId("numberSearch").click();
});

if ("serviceWorker" in navigator && location.protocol !== "file:") {
  window.addEventListener("load", () => {
    navigator.serviceWorker.register("./sw.js").catch(() => {});
  });
}
