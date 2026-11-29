// CHETAN AI STUDIO
// AI AGENT DASHBOARD

function displayAgents() {
    const container = document.getElementById("agents-list");

    if (!container || typeof aiAgents === "undefined") {
        return;
    }

    container.innerHTML = "";

    aiAgents.forEach(agent => {
        const card = document.createElement("div");
        card.className = "card";

        const title = document.createElement("h3");
        title.textContent = agent.name;

        const department = document.createElement("p");
        department.textContent = "Department: " + agent.department;

        const role = document.createElement("p");
        role.textContent = agent.role;

        const status = document.createElement("span");
        status.className = "status";
        status.textContent = "Not Connected";

        card.appendChild(title);
        card.appendChild(department);
        card.appendChild(role);
        card.appendChild(status);

        container.appendChild(card);
    });
}

function searchAgents() {
    const input = document.getElementById("agent-search");
    const searchText = input.value.toLowerCase();

    const cards = document.querySelectorAll("#agents-list .card");

    cards.forEach(card => {
        const agentName = card.textContent.toLowerCase();

        card.style.display = agentName.includes(searchText)
            ? "block"
            : "none";
    });
}

document.addEventListener("DOMContentLoaded", displayAgents);
