import type { WorkloadInput } from "@/lib/calculator";

export interface WorkloadTemplate extends WorkloadInput {
  id: string;
  description: string;
  tag: string;
}

/**
 * Preset 24-hour workload curves for quick modeling and comparison.
 */
export const WORKLOAD_TEMPLATES: WorkloadTemplate[] = [
  {
    id: "college-erp",
    name: "College ERP",
    tag: "Campus · Daytime Peak",
    description:
      "Academic attendance, timetable, fee portal, and faculty records peaking during class hours (9 AM–4 PM) with campus data-residency requirements.",
    users: 2500,
    // Hours 0..23
    hourlyRps: [
      15, 10, 8, 8, 10, 20, 45, 90,
      190, 320, 380, 350, 280, 310, 340, 290,
      180, 110, 85, 70, 55, 40, 28, 20,
    ],
    storageGb: 1500,
    dataOutGb: 600,
    needsOsControl: false,
    mustStayOnCampus: true,
    selectedVmSize: "medium",
  },
  {
    id: "food-delivery-startup",
    name: "Food Delivery Startup",
    tag: "Startup · Twin Peaks",
    description:
      "Consumer ordering app with sharp lunch (12–2 PM) and dinner (7–10 PM) surges and low overnight traffic.",
    users: 8000,
    // Hours 0..23
    hourlyRps: [
      55, 35, 22, 18, 20, 30, 50, 85,
      130, 160, 220, 390, 620, 580, 310, 190,
      210, 280, 480, 740, 820, 650, 340, 140,
    ],
    storageGb: 800,
    dataOutGb: 1800,
    needsOsControl: false,
    mustStayOnCampus: false,
    selectedVmSize: "medium",
  },
  {
    id: "e-learning-portal",
    name: "E-Learning Portal",
    tag: "EdTech · Video Heavy",
    description:
      "Recorded lectures, quizzes, and live doubt sessions with strong evening study traffic and high storage/egress demand.",
    users: 1500,
    // Hours 0..23
    hourlyRps: [
      40, 25, 18, 15, 18, 30, 60, 110,
      175, 230, 260, 250, 210, 225, 270, 300,
      360, 420, 510, 540, 480, 340, 190, 90,
    ],
    storageGb: 4000,
    dataOutGb: 3500,
    needsOsControl: false,
    mustStayOnCampus: false,
    selectedVmSize: "large",
  },
  {
    id: "ecommerce-sale-spike",
    name: "E-Commerce Sale Spike",
    tag: "Retail · Flash Surge",
    description:
      "Festive flash-sale storefront with extreme peak-to-average bursts requiring custom OS/networking tuning.",
    users: 12000,
    // Hours 0..23
    hourlyRps: [
      80, 55, 40, 35, 40, 55, 90, 150,
      240, 420, 980, 1650, 1800, 1100, 520, 380,
      410, 560, 920, 1580, 1950, 1240, 460, 180,
    ],
    storageGb: 2500,
    dataOutGb: 5200,
    needsOsControl: true,
    mustStayOnCampus: false,
    selectedVmSize: "large",
  },
];
