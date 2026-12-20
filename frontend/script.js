
// ========================================
// CIVICAI - COMPLAINT SYSTEM
// ========================================

function showComplaint() {
    document.getElementById("complaint").scrollIntoView({
        behavior: "smooth"
    });
}


// ========================================
// GPS LOCATION
// ========================================

let citizenLocation = null;

function getCitizenLocation() {

    return new Promise(resolve => {

        if (!navigator.geolocation) {
            resolve(null);
            return;
        }

        navigator.geolocation.getCurrentPosition(

            position => {

                citizenLocation = {
                    latitude: position.coords.latitude,
                    longitude: position.coords.longitude
                };

                resolve(citizenLocation);

            },

            error => {
                console.log("Location permission not available:", error.message);
                resolve(null);
            },

            {
                enableHighAccuracy: true,
                timeout: 10000,
                maximumAge: 60000
            }

        );

    });

}


// ========================================
// DEPARTMENT CLASSIFICATION
// ========================================

function classifyDepartment(description) {

    const text = description.toLowerCase();
    const departments = [];

    if (
        text.includes("hanging wire") ||
        text.includes("electric shock") ||
        text.includes("streetlight") ||
        text.includes("street light") ||
        text.includes("streetlights") ||
        text.includes("electricity")
    ) {
        departments.push("Electrical & Lighting");
    }

    if (
        text.includes("garbage") ||
        text.includes("waste") ||
        text.includes("dump") ||
        text.includes("trash")
    ) {
        departments.push("Solid Waste Management");
    }

    if (
        text.includes("drainage") ||
        text.includes("sewage") ||
        text.includes("sewer") ||
        text.includes("water supply") ||
        text.includes("pipeline") ||
        text.includes("water leakage") ||
        text.includes("wastewater") ||
        text.includes("overflowing")
    ) {
        departments.push("Water Supply & Sewerage");
    }

    if (
        text.includes("road") ||
        text.includes("pothole") ||
        text.includes("footpath")
    ) {
        departments.push("Roads & Infrastructure");
    }

    if (
        text.includes("mosquito") ||
        text.includes("sanitation") ||
        text.includes("pest") ||
        text.includes("contaminated") ||
        text.includes("unhygienic")
    ) {
        departments.push("Public Health & Sanitation");
    }

    return departments.length > 0
        ? departments
        : ["General Civic Department"];

}


// ========================================
// PRIORITY CLASSIFICATION
// ========================================

function classifyPriority(description) {

    const text = description.toLowerCase();

    const criticalKeywords = [
        "electric shock",
        "hanging wire",
        "road cave-in",
        "sewage overflow",
        "sewage is overflowing",
        "contaminated water",
        "open manhole",
        "exposed wire"
    ];

    const highKeywords = [
        "drainage",
        "wastewater",
        "overflowing",
        "garbage",
        "streetlight",
        "street lights",
        "streetlights",
        "water leakage",
        "pothole",
        "blocked drainage"
    ];

    if (criticalKeywords.some(word => text.includes(word))) {
        return "P1 - Critical Safety Hazard";
    }

    if (highKeywords.some(word => text.includes(word))) {
        return "P2 - High Priority Operational Issue";
    }

    return "P3 - Low Urgency";

}


// ========================================
// DUPLICATE COMPLAINT CHECKING
// ========================================

function checkDuplicate(newComplaint, complaints) {

    return complaints.find(c =>

        (c.locality || "").toLowerCase().trim() ===
        newComplaint.locality.toLowerCase().trim() &&

        (c.description || "").toLowerCase().trim() ===
        newComplaint.description.toLowerCase().trim()

    );

}


// ========================================
// COMPLAINT FORM SUBMISSION
// ========================================

document.getElementById("complaintForm").addEventListener("submit", async function(event) {

    event.preventDefault();

    const description = document.getElementById("description").value.trim();

    if (description.length < 10) {
        alert("Please describe your issue in at least 10 characters.");
        return;
    }

    const complaint = {

        name: document.getElementById("citizenName").value.trim(),

        language: document.getElementById("language").value,

        description: description,

        locality: document.getElementById("locality").value.trim(),

        landmark: document.getElementById("landmark").value.trim(),

        duration: document.getElementById("duration").value.trim()

    };


    // Get citizen GPS location
    const location = await getCitizenLocation();


    const departments = classifyDepartment(complaint.description);

    const priority = classifyPriority(complaint.description);

    const ticketId = "CIVIC-" + Date.now();


    let sla = "48 Hours";

    if (priority.startsWith("P1")) {
        sla = "24 Hours";
    } else if (priority.startsWith("P3")) {
        sla = "72 Hours";
    }


    const savedComplaints =
        JSON.parse(localStorage.getItem("complaints")) || [];


    const duplicate = checkDuplicate(complaint, savedComplaints);

    if (duplicate) {

        alert(
            "Possible Duplicate Complaint! A similar complaint already exists. Ticket ID: " +
            duplicate.ticketId
        );

        return;

    }


    // New Complaint
    const newComplaint = {

        ...complaint,

        ticketId: ticketId,

        createdAt: new Date().toISOString(),

        department: departments.join(", "),

        departments: departments,

        priority: priority,

        sla: sla,

        status: "Submitted",

        latitude: location ? location.latitude : null,

        longitude: location ? location.longitude : null

    };


    savedComplaints.push(newComplaint);

    localStorage.setItem(
        "complaints",
        JSON.stringify(savedComplaints)
    );


    // Grievance Receipt
    document.getElementById("result").innerHTML = `

        <h2>CivicAI Grievance Triage Receipt</h2>

        <p><b>Primary Department:</b> ${departments[0]}</p>

        <p><b>All Concerned Departments:</b></p>

        <ul>
            ${departments.map(dept => `<li>${dept}</li>`).join("")}
        </ul>

        <p><b>Priority:</b> ${priority}</p>

        <p><b>Citizen Name:</b> ${complaint.name}</p>

        <p><b>Ticket ID:</b> ${ticketId}</p>

        <p><b>Locality:</b> ${complaint.locality}</p>

        <p><b>Landmark:</b> ${complaint.landmark}</p>

        <p><b>Issue Duration:</b> ${complaint.duration || "Not specified"}</p>

        <p><b>Issue:</b> ${complaint.description}</p>

        <p><b>GPS Location:</b>
            ${location
                ? "Location captured successfully"
                : "Not provided"}
        </p>

        <p><b>Hindi Summary:</b> Aapki shikayat receive ho gayi hai. Isse sambandhit departments ko bheja jayega.</p>

        <p><b>Estimated Resolution:</b> ${sla}</p>

        <p><b>Status:</b> Submitted</p>

    `;


    document.getElementById("result").style.display = "block";

    document.getElementById("complaintForm").reset();

    citizenLocation = null;

});


// ========================================
// ISSUE PHOTO PREVIEW
// ========================================

const photoInput = document.getElementById("issuePhoto");

if (photoInput) {

    photoInput.addEventListener("change", function() {

        const file = this.files[0];

        if (file) {

            const reader = new FileReader();

            reader.onload = function(event) {

                let preview = document.getElementById("photoPreview");

                if (!preview) {

                    preview = document.createElement("img");

                    preview.id = "photoPreview";

                    preview.style.maxWidth = "100%";

                    preview.style.maxHeight = "250px";

                    preview.style.marginTop = "15px";

                    preview.style.borderRadius = "10px";

                    photoInput.insertAdjacentElement("afterend", preview);

                }

                preview.src = event.target.result;

            };

            reader.readAsDataURL(file);

        }

    });

}
