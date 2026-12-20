
function trackComplaint() {
    const ticketId = document.getElementById("ticketInput").value.trim();

    if (!ticketId) {
        alert("Please enter your Ticket ID");
        return;
    }

    const complaints = JSON.parse(localStorage.getItem("complaints")) || [];

    const complaint = complaints.find(c => c.ticketId === ticketId);

    const result = document.getElementById("trackingResult");

    if (!complaint) {
        result.innerHTML = `
            <h3>Complaint Not Found</h3>
            <p>Please check your Ticket ID.</p>
        `;
        return;
    }

    result.innerHTML = `
        <h3>Complaint Details</h3>
        <p><b>Citizen Name:</b> ${complaint.name || "Not provided"}</p>
        <p><b>Ticket ID:</b> ${complaint.ticketId}</p>
        <p><b>Department:</b> ${complaint.department}</p>
        <p><b>Priority:</b> ${complaint.priority}</p>
        <p><b>Locality:</b> ${complaint.locality}</p>
        <p><b>Issue Duration:</b> ${complaint.duration || "Not specified"}</p>
        <p><b>Issue:</b> ${complaint.description}</p>
        <p><b>Status:</b> ${complaint.status}</p>
        <p><b>Estimated Resolution:</b> ${complaint.sla}</p>
    `;
}
