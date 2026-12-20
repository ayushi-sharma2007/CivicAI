
// ========================================
// CIVICAI - ADMIN DASHBOARD + GIS MAP
// ========================================

function getComplaints() {
    return JSON.parse(localStorage.getItem("complaints")) || [];
}

function escapeHTML(value) {
    return String(value ?? "").replace(/[&<>"']/g, char => ({
        "&": "&amp;",
        "<": "&lt;",
        ">": "&gt;",
        '"': "&quot;",
        "'": "&#39;"
    })[char]);
}


// ========================================
// AMRAVATI DEMO LOCALITY COORDINATES
// Approximate area locations, not exact addresses
// ========================================

const localityCoordinates = {
    "rajapeth": [20.9295, 77.7585],
    "rajapeth square": [20.9295, 77.7585],
    "camp": [20.9320, 77.7520],
    "badnera": [20.8370, 77.7450],
    "gadge nagar": [20.9250, 77.7650],
    "gadge nagar": [20.9250, 77.7650],
    "irwin square": [20.9325, 77.7555],
    "maltekdi": [20.9450, 77.7650],
    "ambapeth": [20.9250, 77.7520],
    "jawahar gate": [20.9300, 77.7500],
    "shegaon naka": [20.9450, 77.7700],
    "vmv road": [20.9500, 77.7750]
};


// ========================================
// MAIN DASHBOARD
// ========================================

function loadDashboard() {

    const complaints = getComplaints();

    const total = complaints.length;

    const pending = complaints.filter(c =>
        (c.status || "Submitted") === "Submitted"
    ).length;

    const solved = complaints.filter(c =>
        c.status === "Resolved"
    ).length;

    const progress = complaints.filter(c =>
        c.status === "In Progress"
    ).length;

    const critical = complaints.filter(c =>
        (c.priority || "").startsWith("P1")
    ).length;


    document.getElementById("totalCount").textContent = total;
    document.getElementById("pendingCount").textContent = pending;
    document.getElementById("criticalCount").textContent = critical;
    document.getElementById("solvedCount").textContent = solved;

    document.getElementById("progressCount").textContent = progress;
    document.getElementById("summaryPending").textContent = pending;
    document.getElementById("summarySolved").textContent = solved;

    const rate = total
        ? Math.round((solved / total) * 100)
        : 0;

    document.getElementById("serviceRate").textContent = rate + "%";

    document.getElementById("serviceMessage").textContent =
        rate >= 75 ? "Target achieved" : "Below 75% target";

    showHotspotMonitoring(complaints);
    showDepartmentStats(complaints);
    showComplaintChart(complaints);
    showRecentComplaints(complaints);
    showComplaintMarkers(complaints);
}


// ========================================
// GIS MAP INITIALIZATION
// ========================================

let civicMap;
let complaintMarkers = [];

function initializeMap() {

    const mapElement = document.getElementById("map");

    if (!mapElement || typeof L === "undefined") {
        console.error("Map container or Leaflet library not found.");
        return;
    }

    if (civicMap) {
        civicMap.invalidateSize();
        return;
    }

    civicMap = L.map("map").setView(
        [20.9374, 77.7796],
        13
    );

    L.tileLayer(
        "https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png",
        {
            attribution:
                '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
        }
    ).addTo(civicMap);

    L.marker([20.9374, 77.7796])
        .addTo(civicMap)
        .bindPopup("<b>Amravati City</b><br>CivicAI Demo Map");

    setTimeout(() => civicMap.invalidateSize(), 300);
}


// ========================================
// PRIORITY MARKER COLOURS
// ========================================

function getPriorityColor(priority) {

    if ((priority || "").startsWith("P1")) {
        return "#dc2626";
    }

    if ((priority || "").startsWith("P2")) {
        return "#f59e0b";
    }

    return "#16a34a";
}


// ========================================
// DISPLAY COMPLAINT MARKERS
// ========================================

function showComplaintMarkers(complaints) {

    if (!civicMap) return;

    complaintMarkers.forEach(marker => civicMap.removeLayer(marker));
    complaintMarkers = [];

    complaints.forEach(c => {

        const locality = (c.locality || "").toLowerCase().trim();

        const landmark = (c.landmark || "").toLowerCase().trim();

        const coordinates =
            localityCoordinates[locality] ||
            localityCoordinates[landmark];

        // Do not invent coordinates for unknown localities
        if (!coordinates) return;

        const color = getPriorityColor(c.priority);

        const marker = L.circleMarker(coordinates, {
            radius: 10,
            color: color,
            fillColor: color,
            fillOpacity: 0.85,
            weight: 2
        }).addTo(civicMap);

        marker.bindPopup(`
            <div>
                <h3>${escapeHTML(c.ticketId || "Complaint")}</h3>
                <p><b>Locality:</b> ${escapeHTML(c.locality)}</p>
                <p><b>Issue:</b> ${escapeHTML(c.description)}</p>
                <p><b>Department:</b> ${escapeHTML(c.department)}</p>
                <p><b>Priority:</b> ${escapeHTML(c.priority)}</p>
                <p><b>Status:</b> ${escapeHTML(c.status || "Submitted")}</p>
                <small>Approximate locality marker for demo</small>
            </div>
        `);

        complaintMarkers.push(marker);

    });

}


// ========================================
// GIS LOCALITY SUMMARY
// ========================================

function showHotspotMonitoring(complaints) {

    const container = document.getElementById("hotspotList");

    const localities = {};

    complaints.forEach(c => {

        const locality = c.locality || "Unknown Locality";

        localities[locality] = (localities[locality] || 0) + 1;

    });

    container.innerHTML = "";

    const entries = Object.entries(localities)
        .sort((a, b) => b[1] - a[1]);

    if (entries.length === 0) {
        container.innerHTML =
            "<p>No locality data available yet.</p>";
        return;
    }

    const max = Math.max(...entries.map(item => item[1]));

    entries.forEach(([locality, count]) => {

        const percent = Math.round((count / max) * 100);

        container.innerHTML += `
            <div class="category-item">
                <div class="category-label">
                    <span>${escapeHTML(locality)}</span>
                    <strong>${count} complaints</strong>
                </div>

                <div class="category-track">
                    <div class="category-fill"
                         style="width:${percent}%"></div>
                </div>
            </div>
        `;

    });

}


// ========================================
// DEPARTMENT STATISTICS
// ========================================

function showDepartmentStats(complaints) {

    const container = document.getElementById("departmentStats");

    const departments = {};

    complaints.forEach(c => {

        const dept = c.department || "Unassigned";

        departments[dept] = (departments[dept] || 0) + 1;

    });

    container.innerHTML = "";

    const entries = Object.entries(departments);

    if (entries.length === 0) {
        container.innerHTML = "<p>No department data available yet.</p>";
        return;
    }

    const max = Math.max(...entries.map(item => item[1]));

    entries.forEach(([name, count]) => {

        const percent = Math.round((count / max) * 100);

        container.innerHTML += `
            <div class="category-item">
                <div class="category-label">
                    <span>${escapeHTML(name)}</span>
                    <strong>${count}</strong>
                </div>

                <div class="category-track">
                    <div class="category-fill"
                         style="width:${percent}%"></div>
                </div>
            </div>
        `;

    });

}


// ========================================
// COMPLAINT ACTIVITY CHART
// ========================================

function showComplaintChart(complaints) {

    const chart = document.getElementById("chartContent");

    const days = [];

    for (let i = 6; i >= 0; i--) {

        const date = new Date();

        date.setHours(0, 0, 0, 0);
        date.setDate(date.getDate() - i);

        const count = complaints.filter(c => {

            const created = new Date(c.createdAt || c.date || "");

            return !isNaN(created.getTime()) &&
                created.toDateString() === date.toDateString();

        }).length;

        days.push({
            label: date.toLocaleDateString("en-IN", {
                day: "2-digit",
                month: "short"
            }),
            count
        });

    }

    const max = Math.max(1, ...days.map(d => d.count));

    chart.innerHTML = `
        <div class="chart-bars">
            ${days.map(d => {

                const height = Math.max(5, (d.count / max) * 150);

                return `
                    <div class="chart-column">
                        <span class="chart-value">${d.count}</span>
                        <div class="chart-bar" style="height:${height}px"></div>
                        <small>${escapeHTML(d.label)}</small>
                    </div>
                `;

            }).join("")}
        </div>
    `;

}


// ========================================
// RECENT COMPLAINTS
// ========================================

function showRecentComplaints(complaints) {

    const container = document.getElementById("complaintListContent");

    const search = document.getElementById("dashboardSearch");

    const query = search
        ? search.value.toLowerCase().trim()
        : "";

    const filtered = complaints.filter(c => {

        const searchableText = [
            c.ticketId,
            c.name,
            c.department,
            c.locality,
            c.description,
            c.priority,
            c.status
        ].join(" ").toLowerCase();

        return searchableText.includes(query);

    });

    container.innerHTML = "";

    if (filtered.length === 0) {
        container.innerHTML = "<p>No complaints found.</p>";
        return;
    }

    filtered.slice().reverse().forEach(c => {

        const status = c.status || "Submitted";
        const ticketId = String(c.ticketId || "");

        container.innerHTML += `
            <div class="recent-complaint">

                <div>
                    <strong>${escapeHTML(ticketId || "No Ticket ID")}</strong>

                    <p>${escapeHTML(c.description || "No description")}</p>

                    <small>
                        ${escapeHTML(c.department || "Unassigned")}
                        |
                        ${escapeHTML(c.locality || "Unknown locality")}
                    </small>
                </div>

                <div class="complaint-actions">

                    <span>${escapeHTML(c.priority || "P3")}</span>

                    <select
                        onchange="updateStatus('${escapeHTML(ticketId)}', this.value)">

                        <option value="Submitted"
                            ${status === "Submitted" ? "selected" : ""}>
                            Submitted
                        </option>

                        <option value="In Progress"
                            ${status === "In Progress" ? "selected" : ""}>
                            In Progress
                        </option>

                        <option value="Resolved"
                            ${status === "Resolved" ? "selected" : ""}>
                            Resolved
                        </option>

                    </select>

                </div>

            </div>
        `;

    });

}


// ========================================
// UPDATE STATUS
// ========================================

function updateStatus(ticketId, newStatus) {

    let complaints = getComplaints();

    complaints = complaints.map(c => {

        if (String(c.ticketId || "") === ticketId) {
            return { ...c, status: newStatus };
        }

        return c;

    });

    localStorage.setItem("complaints", JSON.stringify(complaints));

    loadDashboard();

}


// ========================================
// DASHBOARD SEARCH
// ========================================

const dashboardSearch = document.getElementById("dashboardSearch");

if (dashboardSearch) {

    dashboardSearch.addEventListener("input", () => {
        showRecentComplaints(getComplaints());
    });

}


// ========================================
// INITIALIZE
// ========================================

initializeMap();
loadDashboard();
