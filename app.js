let currentData = null;
let chartInstance = null;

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
    alert("Network Error: Check API URL in config.js");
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
    alert(data.message);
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
    alert(data.message);
  }
}

function logout() {
  location.reload();
}

function showStuSection(id, btn) {
  document.querySelectorAll(".stu-sec").forEach(el => el.classList.add("hidden"));
  document.getElementById("sec-" + id).classList.remove("hidden");
  btn.parentElement.querySelectorAll(".pill").forEach(p => p.classList.remove("active"));
  btn.classList.add("active");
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

  document.getElementById("stuNameDisplay").innerText = s.Student_Name;
  document.getElementById("stuMetaDisplay").innerText = `Class: ${s.Class} | Roll No: ${s.Roll_No} | Scholar No: ${s.Scholar_No}`;
  document.getElementById("stuFatherDisplay").innerText = `Father's Name: ${s.Father_Name}`;

  document.getElementById("ovTotalFee").innerText = "₹" + totalFee;
  document.getElementById("ovPaidFee").innerText = "₹" + paidFee;
  document.getElementById("ovDueFee").innerText = "₹" + dueFee;

  const alertBanner = document.getElementById("feeAlertBanner");
  if (dueFee > 0) {
    alertBanner.innerText = `Fee Reminder: Aapki ₹${dueFee} school fee baki hai. Kripya samay par jama karein.`;
    alertBanner.classList.remove("hidden");
  } else {
    alertBanner.classList.add("hidden");
  }

  renderFees();
  setupExamsAndChart();
  renderNotesAndNotices();
}

function renderFees() {
  const tbody = document.getElementById("feeTableBody");
  if (!currentData.fees.length) {
    tbody.innerHTML = `<tr><td colspan="5">Abhi tak koi fee receipt nahi hai.</td></tr>`;
    return;
  }
  tbody.innerHTML = currentData.fees.map(f => `
    <tr>
      <td>${f.Receipt_No}</td>
      <td>${f.Date}</td>
      <td>₹${f.Amount_Paid}</td>
      <td>${f.Payment_Mode}</td>
      <td><button onclick="printReceipt('${f.Receipt_No}','${f.Date}','${f.Amount_Paid}','${f.Payment_Mode}')">Receipt</button></td>
    </tr>
  `).join("");
}

function printReceipt(recNo, date, amt, mode) {
  const s = currentData.student;
  const win = window.open("", "", "width=500,height=500");
  win.document.write(`
    <div style="font-family:sans-serif;border:2px solid #000;padding:20px;">
      <h2 style="text-align:center;margin:0;">GYAN SAGAR PUBLIC SCHOOL</h2>
      <p style="text-align:center;font-size:12px;">Gulganj, Chhatarpur (M.P.) | Fee Receipt</p><hr/>
      <p><b>Receipt No:</b> ${recNo} &nbsp;&nbsp; <b>Date:</b> ${date}</p>
      <p><b>Student:</b> ${s.Student_Name} (Class: ${s.Class})</p>
      <p><b>Scholar No:</b> ${s.Scholar_No}</p>
      <p><b>Amount Paid:</b> ₹${amt} (${mode})</p><br/>
      <p style="text-align:right;">Authorized Signatory</p>
    </div>
  `);
  win.print();
}

function setupExamsAndChart() {
  const marksList = currentData.marks;
  const select = document.getElementById("examSelect");
  if (!marksList.length) {
    select.innerHTML = `<option>No Exam Data</option>`;
    document.getElementById("rcMarksBody").innerHTML = `<tr><td colspan="4">Marks upload nahi hue hain.</td></tr>`;
    return;
  }

  select.innerHTML = marksList.map((m, idx) => `<option value="${idx}">${m.Exam_Name}</option>`).join("");
  renderMarksheet();

  // Performance Chart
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
        label: "Overall Percentage (%)",
        data: percentages,
        backgroundColor: "#3D2314",
        borderRadius: 6
      }]
    },
    options: { scales: { y: { beginAtZero: true, max: 100 } } }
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
    { name: "Science", marks: Number(m.Science) },
    { name: "Social Science", marks: Number(m.Social_Science) }
  ];

  let totalObt = 0;
  document.getElementById("rcMarksBody").innerHTML = subjects.map(sub => {
    totalObt += sub.marks;
    const g = getGrade((sub.marks / maxSub) * 100);
    return `<tr><td>${sub.name}</td><td>${maxSub}</td><td>${sub.marks}</td><td>${g}</td></tr>`;
  }).join("");

  const maxTotal = maxSub * 5;
  const pct = ((totalObt / maxTotal) * 100).toFixed(2);
  document.getElementById("rcStudentInfo").innerHTML = `
    <span><b>Name:</b> ${s.Student_Name}</span>
    <span><b>Class:</b> ${s.Class}</span>
    <span><b>Exam:</b> ${m.Exam_Name}</span>
  `;
  document.getElementById("rcSummary").innerHTML = `
    <span>Total: ${totalObt} / ${maxTotal}</span>
    <span>Percentage: ${pct}% (${getGrade(pct)})</span>
    <span>Remark: ${m.Teacher_Remark}</span>
  `;
}

function renderNotesAndNotices() {
  const notesDiv = document.getElementById("notesList");
  notesDiv.innerHTML = currentData.notes.length
    ? currentData.notes.map(n => `
        <div class="note-item">
          <div><strong>${n.Subject}: ${n.Title}</strong><br/><small>${n.Date}</small></div>
          <a href="${n.Drive_Or_File_Link}" target="_blank">Open Note</a>
        </div>`).join("")
    : "<p>Abhi koi notes nahi hain.</p>";

  const noticesDiv = document.getElementById("noticesList");
  noticesDiv.innerHTML = currentData.notices.length
    ? currentData.notices.map(nt => `
        <div class="note-item">
          <div><strong>${nt.Title}</strong><p style="font-size:0.85rem;margin-top:4px;">${nt.Message}</p><small>${nt.Date}</small></div>
        </div>`).join("")
    : "<p>Koi naya notice nahi hai.</p>";
}

async function submitAdminData(e, action) {
  e.preventDefault();
  const formData = new FormData(e.target);
  const payload = Object.fromEntries(formData.entries());
  payload.action = action;

  const res = await apiCall(payload);
  alert(res.message || "Done");
  if (res.status === "success") e.target.reset();
}
