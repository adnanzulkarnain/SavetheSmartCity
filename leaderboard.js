// ==========================================================================
// LEADERBOARD MODULE FOR SAVE THE SMART CITY
// ==========================================================================

const DEFAULT_LEADERBOARD = [
  { rank: 1, team: "Garuda", school: "SMKN 4 Malang", score: 850 },
  { rank: 2, team: "Elang", school: "SMAN 1 Malang", score: 720 },
  { rank: 3, team: "Rajawali", school: "SMKN 8 Malang", score: 610 },
  { rank: 4, team: "Singo", school: "SMKN 1 Malang", score: 510 },
  { rank: 5, team: "Naga", school: "SMAN 3 Malang", score: 450 }
];

/**
 * Get current leaderboard data from localStorage or initialize with defaults.
 */
function getLeaderboard() {
  const data = localStorage.getItem("smartcity_leaderboard");
  if (!data) {
    localStorage.setItem("smartcity_leaderboard", JSON.stringify(DEFAULT_LEADERBOARD));
    return DEFAULT_LEADERBOARD;
  }
  try {
    return JSON.parse(data);
  } catch (e) {
    return DEFAULT_LEADERBOARD;
  }
}

/**
 * Add a new team score, sort the standings, re-assign ranks, and save to storage.
 */
function addLeaderboardScore(teamName, schoolName, finalScore) {
  let leaderboard = getLeaderboard();
  
  // Clean names
  const cleanTeam = teamName.trim() || "Anonymity";
  const cleanSchool = schoolName.trim() || "Independent";
  
  // Check if team already exists, if so update score if higher
  const existingIndex = leaderboard.findIndex(item => item.team.toLowerCase() === cleanTeam.toLowerCase());
  if (existingIndex !== -1) {
    if (finalScore > leaderboard[existingIndex].score) {
      leaderboard[existingIndex].score = finalScore;
      leaderboard[existingIndex].school = cleanSchool;
    }
  } else {
    leaderboard.push({
      team: cleanTeam,
      school: cleanSchool,
      score: finalScore
    });
  }
  
  // Sort descending
  leaderboard.sort((a, b) => b.score - a.score);
  
  // Re-rank
  leaderboard = leaderboard.map((item, idx) => ({
    rank: idx + 1,
    team: item.team,
    school: item.school,
    score: item.score
  }));
  
  localStorage.setItem("smartcity_leaderboard", JSON.stringify(leaderboard));
  return leaderboard;
}

/**
 * Render the leaderboard inside a table body.
 */
function displayLeaderboard(tbodyElementId, activeTeamName) {
  const tbody = document.getElementById(tbodyElementId);
  if (!tbody) return;
  
  const leaderboard = getLeaderboard();
  tbody.innerHTML = "";
  
  leaderboard.forEach(row => {
    const tr = document.createElement("tr");
    
    // Highlight user's team
    if (activeTeamName && row.team.toLowerCase() === activeTeamName.trim().toLowerCase()) {
      tr.className = "highlight-row";
    }
    
    tr.innerHTML = `
      <td style="text-align: center; font-family: var(--font-display); font-weight: bold;">#${row.rank}</td>
      <td>${escapeHtml(row.team)}</td>
      <td>${escapeHtml(row.school)}</td>
      <td style="text-align: right; font-family: var(--font-mono); font-weight: 600;">${row.score}</td>
    `;
    tbody.appendChild(tr);
  });
}

function escapeHtml(str) {
  const div = document.createElement('div');
  div.appendChild(document.createTextNode(str));
  return div.innerHTML;
}

// Reset leaderboard helper (can be invoked via console if needed)
function clearLeaderboard() {
  localStorage.removeItem("smartcity_leaderboard");
}
