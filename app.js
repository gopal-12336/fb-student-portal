let currentData = null;
let chartInstance = null;

window.addEventListener("DOMContentLoaded", () => {
  if (typeof CONFIG !== "undefined") {
    if (CONFIG.SCHOOL_LOGO) {
      document.getElementById("headerLogo").src = CONFIG.SCHOOL_LOGO;
      document.getElementById("rcLogo").src = CONFIG.SCHOOL_LOGO;
    }
    if (CONFIG.SCHOOL_BANNER) {
      document.getElementById("schoolBannerImg").src = CONFIG.SCHOOL_BANNER;
    }
  }
});

function setLoading(state) {
  document.getElementById("loader").classList.toggle("hidden", !state);
}

function switchLoginTab(type) {
  document.getElementById("stuTabBtn").classList.toggle("active", type === "student");
  document.getElementById("admTabBtn").classList.toggle("active", type === "admin");
  document.getElementById("studentLoginForm").classList.toggle("hidden", type !== "student");
  document.getElementById("adminLoginForm").classList.toggle("hidden", type !== "admin");
}

async function apiCall(payload) {
  setLoading(true);
  try {
    const res = await fetch(CONFIG.API_URL, {
      method: "POST",
      body: JSON.stringify(payload)
    });
    return await res.json();
  } catch (err) {
    alert("Network Error: Google Apps Script connection check karein.");
    return { status: "error" };
  } finally {
    setLoading(false);
  }
}

async function handleStudentLogin(e) {
  e.preventDefault();
  const scholarNo = document.getElementById("scholarInput").value;
  const password = document.getElementById("stuPassInput").value;

  const data = await apiCall({ action: "studentLogin", scholarNo, password });
  if (data.status === "success") {
    currentData = data;
    document.getElementById("loginSection").classList.add("hidden");
    document.getElementById("studentDashboard").classList.remove("hidden");
    document.getElementById("logoutBtn").classList.remove("hidden");
    renderStudentDashboard();
  } else {
    alert(data.message || "Invalid Credentials");
  }
}

async function handleAdminLogin(e) {
  e.preventDefault();
  const password = document.getElementById("admPassInput").value;
  const data = await apiCall({ action: "adminLogin", password });
  if (data.status === "success") {
    document.getElementById("loginSection").classList.add("hidden");
    document.getElementById("adminDashboard").classList.remove("hidden");
    document.getElementById("logoutBtn").classList.remove("hidden");
  } else {
    alert(data.message || "Wrong Admin Password");
  }
}

function logout() {
  location.reload();
}

function switchStuTab(id) {
  document.querySelectorAll(".stu-sec").forEach(el => el.classList.add("hidden"));
  document.getElementById("sec-" + id).classList.remove("hidden");
  document.querySelectorAll(".b-nav-item").forEach(b => b.classList.remove("active"));
  const navBtn = document.getElementById("nav-" + id);
  if (navBtn) navBtn.classList.add("active");
  window.scrollTo({ top: 0, behavior: "smooth" });
}

function showAdmSection(id, btn) {
  document.querySelectorAll(".adm-sec").forEach(el => el.classList.add("hidden"));
  document.getElementById(id).classList.remove("hidden");
  btn.parentElement.querySelectorAll(".pill").forEach(p => p.classList.remove("active"));
  btn.classList.add("active");
}

function renderStudentDashboard() {
  const s = currentData.student;
  const totalFee = Number(s.Total_Fee || 0);
  const paidFee = Number(s.Paid_Fee || 0);
  const dueFee = totalFee - paidFee;

  document.getElementById("stuInitial").innerText = (s.Student_Name || "S").charAt(0).toUpperCase();
  document.getElementById("stuNameDisplay").innerText = s.Student_Name;
  document.getElementById("stuMetaDisplay").innerText = `Class: ${s.Class} • Roll No: ${s.Roll_No} • Scholar No: ${s.Scholar_No}`;
  document.getElementById("stuFatherDisplay").innerText = `Father's Name: ${s.Father_Name}`;

  document.getElementById("ovTotalFee").innerText = "₹" + totalFee;
  document.getElementById("ovPaidFee").innerText = "₹" + paidFee;
  document.getElementById("ovDueFee").innerText = "₹" + dueFee;

  const alertBanner = document.getElementById("feeAlertBanner");
  if (dueFee > 0) {
    document.getElementById("feeAlertMsg").innerText = `Pending School Fee: ₹${dueFee}`;
    alertBanner.classList.remove("hidden");
  } else {
    alertBanner.classList.add("hidden");
  }

  renderFees();
  setupExamsAndChart();
  renderNotesAndNotices();
}

function renderFees() {
  const reqBox = document.getElementById("pendingReqBox");
  const reqList = document.getElementById("pendingReqList");
  if (currentData.pendingRequests && currentData.pendingRequests.length) {
    reqBox.classList.remove("hidden");
    reqList.innerHTML = currentData.pendingRequests.map(r => `
      <div class="note-item">
        <div>
          <strong>₹${r.Amount} (UTR: ${r.UTR_Number})</strong><br/>
          <small>Date: ${r.Date} • Status: <b>${r.Status}</b></small>
        </div>
      </div>
    `).join("");
  }

  const tbody = document.getElementById("feeTableBody");
  if (!currentData.fees || !currentData.fees.length) {
    tbody.innerHTML = `<tr><td colspan="5">Abhi tak koi verified fee receipt nahi hai.</td></tr>`;
    return;
  }
  tbody.innerHTML = currentData.fees.map(f => `
    <tr>
      <td><strong>${f.Receipt_No}</strong></td>
      <td>${f.Date}</td>
      <td>₹${f.Amount_Paid}</td>
      <td>${f.Payment_Mode}</td>
      <td><button class="btn-sm" onclick="printReceipt('${f.Receipt_No}','${f.Date}','${f.Amount_Paid}','${f.Payment_Mode}','${f.Remarks || "School Fee"}')">Slip</button></td>
    </tr>
  `).join("");
}

function printReceipt(recNo, date, amt, mode, remarks) {
  const s = currentData.student;
  const win = window.open("", "", "width=550,height=550");
  win.document.write(`
    <div style="font-family:sans-serif;border:2px solid #3D2314;padding:22px;max-width:500px;margin:auto;">
      <h2 style="text-align:center;margin:0;color:#3D2314;">FUTURE BUILD ENGLISH SCHOOL</h2>
      <p style="text-align:center;font-size:12px;margin:4px 0;">Est. 2022 | UDISE: 23090308413 | Village Gulganj, Bijawar Block, Chhatarpur (M.P.) - 471301</p>
      <p style="text-align:center;font-size:12px;margin:0;">Phone: +91 70002 18601 | OFFICIAL FEE RECEIPT</p><hr style="margin:12px 0;"/>
      <p><b>Receipt No:</b> ${recNo} <span style="float:right;"><b>Date:</b> ${date}</span></p>
      <p><b>Student Name:</b> ${s.Student_Name}</p>
      <p><b>Father's Name:</b> ${s.Father_Name}</p>
      <p><b>Class:</b> ${s.Class} &nbsp;&nbsp;|&nbsp;&nbsp; <b>Scholar No:</b> ${s.Scholar_No}</p>
      <p><b>Amount Paid:</b> ₹${amt}/-</p>
      <p><b>Payment Mode:</b> ${mode}</p>
      <p><b>Remarks:</b> ${remarks}</p><br/><br/>
      <p style="text-align:right;font-weight:bold;">Authorized Signatory (FBES)</p>
    </div>
  `);
  win.print();
}

function setupExamsAndChart() {
  const marksList = currentData.marks || [];
  const select = document.getElementById("examSelect");
  if (!marksList.length) {
    select.innerHTML = `<option>No Exam Data</option>`;
    document.getElementById("rcMarksBody").innerHTML = `<tr><td colspan="4">Marks upload nahi hue hain.</td></tr>`;
    return;
  }

  select.innerHTML = marksList.map((m, idx) => `<option value="${idx}">${m.Exam_Name}</option>`).join("");
  renderMarksheet();

  const labels = marksList.map(m => m.Exam_Name);
  const percentages = marksList.map(m => {
    const maxTotal = Number(m.Max_Marks_Per_Sub || 100) * 5;
    const obt = Number(m.Hindi) + Number(m.English) + Number(m.Maths) + Number(m.Science) + Number(m.Social_Science);
    return ((obt / maxTotal) * 100).toFixed(1);
  });

  if (chartInstance) chartInstance.destroy();
  const ctx = document.getElementById("performanceChart").getContext("2d");
  chartInstance = new Chart(ctx, {
    type: "bar",
    data: {
      labels: labels,
      datasets: [{
        label: "Percentage (%)",
        data: percentages,
        backgroundColor: "#3D2314",
        borderRadius: 8
      }]
    },
    options: {
      responsive: true,
      scales: { y: { beginAtZero: true, max: 100 } }
    }
  });
}

function getGrade(pct) {
  if (pct >= 90) return "A+";
  if (pct >= 75) return "A";
  if (pct >= 60) return "B";
  if (pct >= 45) return "C";
  if (pct >= 33) return "D";
  return "F";
}

function renderMarksheet() {
  const idx = document.getElementById("examSelect").value;
  const m = currentData.marks[idx];
  const s = currentData.student;
  if (!m) return;

  const maxSub = Number(m.Max_Marks_Per_Sub || 100);
  const subjects = [
    { name: "Hindi", marks: Number(m.Hindi) },
    { name: "English", marks: Number(m.English) },
    { name: "Mathematics", marks: Number(m.Maths) },
    { name: "Science / EVS", marks: Number(m.Science) },
    { name: "Social Science / GK", marks: Number(m.Social_Science) }
  ];

  let totalObt = 0;
  document.getElementById("rcMarksBody").innerHTML = subjects.map(sub => {
    totalObt += sub.marks;
    const g = getGrade((sub.marks / maxSub) * 100);
    return `<tr><td>${sub.name}</td><td>${maxSub}</td><td>${sub.marks}</td><td><strong>${g}</strong></td></tr>`;
  }).join("");

  const maxTotal = maxSub * 5;
  const pct = ((totalObt / maxTotal) * 100).toFixed(2);
  document.getElementById("rcStudentInfo").innerHTML = `
    <span><b>Student:</b> ${s.Student_Name}</span>
    <span><b>Father:</b> ${s.Father_Name}</span>
    <span><b>Class:</b> ${s.Class} (Roll: ${s.Roll_No})</span>
    <span><b>Exam:</b> ${m.Exam_Name}</span>
  `;
  document.getElementById("rcSummary").innerHTML = `
    <span>Total: ${totalObt} / ${maxTotal}</span>
    <span>Percentage: ${pct}% (${getGrade(pct)})</span>
    <span>Remark: ${m.Teacher_Remark || "Good"}</span>
  `;
}

function renderNotesAndNotices() {
  const notesDiv = document.getElementById("notesList");
  notesDiv.innerHTML = (currentData.notes && currentData.notes.length)
    ? currentData.notes.map(n => `
        <div class="note-item">
          <div>
            <strong>${n.Subject}: ${n.Title}</strong><br/>
            <small style="color:#6b7280;">Date: ${n.Date} • Class: ${n.Class}</small>
          </div>
          <a href="${n.Drive_Or_File_Link}" target="_blank">Download</a>
        </div>`).join("")
    : "<p class='sub-text'>Aapki class ke liye abhi koi notes nahi hain.</p>";

  const noticesHtml = (currentData.notices && currentData.notices.length)
    ? currentData.notices.map(nt => `
        <div class="note-item" style="display:block;">
          <strong>${nt.Title}</strong>
          <p style="font-size:0.85rem;margin:5px 0;color:#374151;">${nt.Message}</p>
          <small style="color:#6b7280;">Date: ${nt.Date}</small>
        </div>`).join("")
    : "<p class='sub-text'>Koi naya notice nahi hai.</p>";

  document.getElementById("noticesList").innerHTML = noticesHtml;
  document.getElementById("homeNoticePreview").innerHTML = (currentData.notices && currentData.notices.length)
    ? `<div class="note-item" style="display:block;"><strong>${currentData.notices[0].Title}</strong><p style="font-size:0.84rem;margin-top:4px;">${currentData.notices[0].Message}</p></div>`
    : "<p class='sub-text'>Koi naya notice nahi hai.</p>";
}

function openPayModal() {
  const s = currentData.student;
  const dueFee = Math.max(0, Number(s.Total_Fee || 0) - Number(s.Paid_Fee || 0));
  document.getElementById("payAmountInput").value = dueFee > 0 ? dueFee : 1000;
  document.getElementById("upiIdText").innerText = "School UPI ID: " + CONFIG.SCHOOL_UPI_ID;
  updateUpiQr();
  document.getElementById("payModal").classList.remove("hidden");
}

function closePayModal() {
  document.getElementById("payModal").classList.add("hidden");
}

function updateUpiQr() {
  const s = currentData.student;
  const amt = document.getElementById("payAmountInput").value || 0;
  const note = encodeURIComponent(`FBES Fee Scholar ${s.Scholar_No}`);
  const upiUrl = `upi://pay?pa=${CONFIG.SCHOOL_UPI_ID}&pn=${encodeURIComponent(CONFIG.SCHOOL_UPI_NAME)}&am=${amt}&cu=INR&tn=${note}`;
  
  document.getElementById("upiDeepLink").href = upiUrl;
  document.getElementById("upiQrImg").src = `https://api.qrserver.com/v1/create-qr-code/?size=200x200&data=${encodeURIComponent(upiUrl)}`;
}

async function submitOnlinePaymentProof(e) {
  e.preventDefault();
  const s = currentData.student;
  const amount = document.getElementById("payAmountInput").value;
  const utr = document.getElementById("utrInput").value;

  const res = await apiCall({
    action: "submitOnlineFee",
    scholarNo: s.Scholar_No,
    studentName: s.Student_Name,
    studentClass: s.Class,
    amount: amount,
    utr: utr
  });

  alert(res.message);
  if (res.status === "success") {
    document.getElementById("utrInput").value = "";
    closePayModal();
  }
}

async function submitAdminData(e, action) {
  e.preventDefault();
  const formData = new FormData(e.target);
  const payload = Object.fromEntries(formData.entries());
  payload.action = action;

  const res = await apiCall(payload);
  alert(res.message || "Saved!");
  if (res.status === "success") e.target.reset();
}

async function loadFeeRequests(btn) {
  showAdmSection("adm-requests", btn);
  const res = await apiCall({ action: "getFeeRequests" });
  const tbody = document.getElementById("feeRequestsBody");
  if (res.status === "success" && res.requests.length) {
    tbody.innerHTML = res.requests.map(r => `
      <tr>
        <td>${r.Date}</td>
        <td>${r.Student_Name} (${r.Scholar_No})</td>
        <td>₹${r.Amount}</td>
        <td>${r.UTR_Number}</td>
        <td>
          ${r.Status === "Approved"
            ? `<span style="color:#059669;font-weight:700;">Approved</span>`
            : `<button class="btn-sm" onclick="approveOnlineReq('${r.Request_ID}')">Verify & Approve</button>`}
        </td>
      </tr>
    `).join("");
  } else {
    tbody.innerHTML = `<tr><td colspan="5">Koi online payment request nahi hai.</td></tr>`;
  }
}

async function approveOnlineReq(reqId) {
  if (!confirm("Kya aapne bank/UPI me payment check kar li hai?")) return;
  const res = await apiCall({ action: "approveFeeRequest", requestId: reqId });
  alert(res.message);
  if (res.status === "success") {
    loadFeeRequests(document.querySelector(".pill.active"));
  }
}

async function loadAllStudents(btn) {
  showAdmSection("adm-list", btn);
  const res = await apiCall({ action: "getAllStudents" });
  const tbody = document.getElementById("allStudentsBody");
  if (res.status === "success" && res.students.length) {
    tbody.innerHTML = res.students.map(s => {
      const due = Number(s.Total_Fee || 0) - Number(s.Paid_Fee || 0);
      return `
        <tr>
          <td>${s.Scholar_No}</td>
          <td>${s.Student_Name}</td>
          <td>${s.Class}</td>
          <td>${s.Mobile}</td>
          <td>₹${s.Total_Fee}</td>
          <td style="color:#059669;">₹${s.Paid_Fee}</td>
          <td style="color:#dc2626;font-weight:600;">₹${due}</td>
        </tr>`;
    }).join("");
  } else {
    tbody.innerHTML = `<tr><td colspan="7">Koi student record nahi mila.</td></tr>`;
  }
}
