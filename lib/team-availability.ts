// File: lib/team-availability.ts
// Mock data for the Team Availability card.

export interface TeamMemberAvailability {
  name: string;
  status: "Available" | "On Leave";
}

export const teamMembers: TeamMemberAvailability[] = [
  { name: "DEBASHISH GHOSH", status: "Available" },
  { name: "ARINDAM SADHU", status: "Available" },
  { name: "SOUMEN BANERJEE", status: "On Leave" },
  { name: "AVISHEK GHOSH", status: "Available" },
  { name: "ARNAB CHATTERJEE", status: "Available" },
  { name: "SANJAY KUMAR", status: "On Leave" },
  { name: "PRABIR KUMAR DAS", status: "Available" },
  // --- New mock data for testing scrolling ---
  { name: "PRIYA SHARMA", status: "On Leave" },
  { name: "RAHUL GUPTA", status: "On Leave" },
  { name: "ANJALI VERMA", status: "On Leave" },
  { name: "VISHAL SINGH", status: "On Leave" },
  { name: "SNEHA PATEL", status: "On Leave" },
  { name: "AMIT KUMAR", status: "On Leave" },
  { name: "POOJA CHAUHAN", status: "On Leave" },
  { name: "ROHIT MEHRA", status: "On Leave" },
  { name: "NEHA THAKUR", status: "On Leave" },
  { name: "VIKRAM RATHORE", status: "On Leave" },
  { name: "ISHAAN KAPOOR", status: "On Leave" },
  { name: "DIYA MALHOTRA", status: "On Leave" },
];
