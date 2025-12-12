import { DomainType, DomainConfig, FormField } from './types';
import { 
  Code2, 
  ShoppingCart, 
  Briefcase, 
  Factory, 
  Utensils, 
  HeartPulse, 
  GraduationCap, 
  Sparkles 
} from 'lucide-react';

export const DOMAIN_CONFIGS: DomainConfig[] = [
  {
    key: DomainType.SOFTWARE,
    label: "Software & Technology",
    icon: "Code2",
    fields: [
      { id: "appType", label: "Application Type", type: "select", options: ["SaaS B2B", "Mobile App B2C", "Internal Tool", "E-commerce Platform", "Social Network"] },
      { id: "usersPerDay", label: "Projected Daily Active Users", type: "number", placeholder: "e.g., 10000", min: 1, isInteger: true },
      { 
        id: "peakConcurrentUsers", 
        label: "Peak Concurrent Users", 
        type: "number", 
        placeholder: "e.g., 500",
        helperText: "Estimated maximum simultaneous users (e.g., 5–10% of DAU)",
        min: 1,
        isInteger: true
      },
      { 
        id: "readWriteRatio", 
        label: "Read/Write Ratio", 
        type: "select", 
        options: [
          "Heavy Read (90:10)",
          {
            label: "Moderate Read-Heavy (85:15)",
            value: "Moderate Read-Heavy (85:15)",
            title: "85% reads — frequent polling/queries; 15% writes — event ingestion"
          },
          "Read-Biased (80:20)",
          "Moderate Read (75:25)",
          "Transactional (70:30)",
          "Collaboration (60:40)",
          "Balanced (50:50)",
          "Moderate Write (40:60)",
          "Heavy Write (20:80)",
          "Burst Write (20:80)",
          "Event-Driven (Variable R/W)"
        ] 
      },
      { 
        id: "latencyTarget", 
        label: "Latency Target", 
        type: "select", 
        options: ["< 100 ms (Low-latency, real-time)", "< 300 ms (Standard web application)", "Best effort / async acceptable"],
        helperText: "Influences caching, data access patterns, and architecture complexity"
      },
      { id: "dataSize", label: "Est. Data per User/Day", type: "text", placeholder: "e.g., 5MB" },
      { 
        id: "highAvailability", 
        label: "High Availability Requirement", 
        type: "select", 
        options: ["Yes", "No"],
        helperText: "Determines multi-AZ deployment, redundancy, and failover strategy",
        defaultValue: "No"
      },
      { id: "techPreference", label: "Tech Stack Preference", type: "text", placeholder: "e.g., AWS, React, Python" },
    ]
  },
  {
    key: DomainType.RETAIL,
    label: "Retail & Store",
    icon: "ShoppingCart",
    fields: [
      { 
        id: "storeCategory", 
        label: "Store Category", 
        type: "select", 
        options: ["Convenience Store", "Grocery", "Apparel", "Electronics", "Pharmacy", "Restaurant", "Specialty", "Warehouse", "Franchise"],
        required: true 
      },
      { 
        id: "storeLocationCount", 
        label: "Number of Store Locations", 
        type: "select", 
        options: ["0 (Online Only)", "1", "2–10", "10–100", "100+"],
        required: true,
        defaultValue: "0 (Online Only)"
      },
      { 
        id: "storeSize", 
        label: "Store Size (sq ft)", 
        type: "number", 
        placeholder: "e.g., 2000", 
        min: 50, 
        isInteger: true 
      },
      { 
        id: "peakHourCustomers", 
        label: "Peak Hour Customers", 
        type: "number", 
        placeholder: "e.g., 100",
        required: true,
        helperText: "Critical for staffing and POS capacity",
        min: 0,
        isInteger: true
      },
      { 
        id: "skuCount", 
        label: "SKU Count", 
        type: "select", 
        options: ["< 1000", "1k–10k", "10k–50k", "50k+"] 
      },
      { 
        id: "inventoryTurnover", 
        label: "Inventory Turnover Rate", 
        type: "select", 
        options: ["Low", "Medium", "High"] 
      },
      { 
        id: "avgBasketSize", 
        label: "Average Basket Size ($)", 
        type: "number", 
        placeholder: "e.g., 50",
        min: 0,
        step: 0.01
      },
      { 
        id: "posTerminals", 
        label: "POS Terminals Count", 
        type: "number", 
        placeholder: "e.g., 4",
        min: 1,
        isInteger: true
      },
      { 
        id: "paymentMethods", 
        label: "Payment Methods", 
        type: "text", 
        placeholder: "e.g. Cards, UPI, Wallets, Cash" 
      },
      { 
        id: "backOfficeComplexity", 
        label: "Back-office Complexity", 
        type: "select", 
        options: ["Basic (Ledger)", "Medium (Inventory/Sales)", "Advanced (ERP/CRM/AI)"] 
      },
      { id: "primaryGoal", label: "Primary Goal of System", type: "text", placeholder: "e.g., Speed at checkout, Real-time Inventory..." },
    ]
  },
  {
    key: DomainType.SERVICE,
    label: "Service & Consulting",
    icon: "Briefcase",
    fields: [
      { id: "serviceType", label: "Service Type", type: "text", placeholder: "e.g., Legal, Marketing, Financial", required: true },
      { 
        id: "serviceDeliveryModel", 
        label: "Service Delivery Model", 
        type: "select", 
        options: ["Offline (In-person only)", "Hybrid (Physical + Online Tools)", "Fully Online Service", "SaaS Platform"],
        required: true,
        defaultValue: "Hybrid (Physical + Online Tools)"
      },
      { id: "clientVolume", label: "Active Clients per Month", type: "number", placeholder: "e.g., 50", min: 1, isInteger: true, required: true },
      { id: "staffExpertise", label: "Required Staff Expertise", type: "select", options: ["Junior", "Mid-Level", "Senior/Expert", "Mixed"], required: true },
      { id: "workflowComplexity", label: "Workflow Complexity", type: "select", options: ["Low (Standardized)", "Medium", "High (Custom Bespoke)"], required: true },
    ]
  },
  {
    key: DomainType.MANUFACTURING,
    label: "Manufacturing & Logistics",
    icon: "Factory",
    fields: [
      { id: "productionCapacity", label: "Daily Production Capacity (Units)", type: "number", placeholder: "e.g., 5000", min: 1, isInteger: true },
      { id: "numMachines", label: "Number of Major Machines", type: "number", placeholder: "e.g., 10", min: 1, isInteger: true },
      { id: "staffCount", label: "Factory Floor Staff", type: "number", placeholder: "e.g., 50", min: 1, isInteger: true },
      { id: "deliveryFreq", label: "Delivery/Shipping Frequency", type: "select", options: ["Daily", "Weekly", "On-Demand"] },
      { 
        id: "manufacturingType", 
        label: "Manufacturing Type", 
        type: "select", 
        options: ["Assembly", "Food Processing", "Chemical", "Textile", "Electronics", "Packaging", "Heavy Machinery"],
        required: true
      },
      { 
        id: "automationLevel", 
        label: "Automation Level", 
        type: "select", 
        options: ["Manual", "Semi-Automated", "Fully Automated"],
        required: true
      },
      { 
        id: "warehouseSize", 
        label: "Warehouse Size / Storage Requirement", 
        type: "text", 
        placeholder: "e.g., 10,000 sq ft" 
      },
      { 
        id: "supplyChainComplexity", 
        label: "Supply Chain Complexity", 
        type: "select", 
        options: ["Low", "Medium", "High"] 
      },
    ]
  },
  {
    key: DomainType.FOOD_BEVERAGE,
    label: "Food & Beverage",
    icon: "Utensils",
    fields: [
      { id: "outletType", label: "Outlet Type", type: "select", options: ["Cafe", "Fast Food", "Casual Dining", "Fine Dining", "Cloud Kitchen"] },
      { id: "fulfillmentModel", label: "Fulfillment Model", type: "select", options: ["Delivery Only (Cloud Kitchen)", "Dine-In Only", "Dine-In + Delivery"] },
      { id: "dailyOrders", label: "Daily Orders (Average)", type: "number", placeholder: "e.g., 150 (Cafe), 300 (Fast Food)", min: 1, isInteger: true },
      { id: "peakOrdersPerHour", label: "Peak Orders per Hour", type: "number", placeholder: "e.g., 50 (Lunch rush)", helperText: "Used for kitchen capacity and staffing estimation", min: 1, isInteger: true },
      { id: "seatingCapacity", label: "Seating Capacity (Dine-In)", type: "number", placeholder: "e.g., 60", helperText: "Required for Waiter/Front-of-House estimation", min: 0, isInteger: true },
      { id: "menuComplexity", label: "Menu Complexity", type: "select", options: ["Low (< 15 items)", "Medium (15-40 items)", "High (> 40 items)"] },
      { id: "digitalPos", label: "Digital POS / Order Management?", type: "select", options: ["Yes", "No"], defaultValue: "Yes" },
    ]
  },
  {
    key: DomainType.HEALTH,
    label: "Health & Wellness",
    icon: "HeartPulse",
    fields: [
      { 
        id: "facilityType", 
        label: "Facility Type", 
        type: "select", 
        options: ["Clinic", "Dental Practice", "Physiotherapy", "Gym", "Yoga Studio", "Spa", "Diagnostic Lab", "Hospital Wing", "Telemedicine Startup"] 
      },
      { 
        id: "serviceDeliveryModel", 
        label: "Service Delivery Model", 
        type: "select", 
        options: ["In-Person Only", "Hybrid (In-Person + Digital)", "Online / Telemedicine"],
        defaultValue: "In-Person Only",
        required: true
      },
      { id: "patientsPerDay", label: "Patients/Clients per Day", type: "number", placeholder: "e.g., 40", min: 1, isInteger: true },
      { id: "specialEquipment", label: "Key Equipment Needed", type: "text", placeholder: "e.g., MRI, Treadmills, Dental Chairs" },
      { id: "facilitySize", label: "Facility Size (sq ft)", type: "number", placeholder: "e.g., 3000", min: 100 },
    ]
  },
  {
    key: DomainType.EDUCATION,
    label: "Education & Training",
    icon: "GraduationCap",
    fields: [
      { id: "courseType", label: "Course/Training Type", type: "text", placeholder: "e.g., Coding Bootcamp, K-12, Language" },
      { id: "studentsPerBatch", label: "Students per Batch", type: "number", placeholder: "e.g., 30", min: 1, isInteger: true },
      { id: "deliveryMode", label: "Mode of Delivery", type: "select", options: ["In-Person", "Online", "Hybrid"] },
      { id: "staffCount", label: "Number of Instructors", type: "number", placeholder: "e.g., 5", min: 1, isInteger: true },
      { 
        id: "trainingDuration", 
        label: "Training Duration", 
        type: "select", 
        options: ["1-3 Days (Workshop)", "1-4 Weeks (Short Course)", "1-6 Months (Semester/Bootcamp)", "6-12 Months (Certificate)", "Multi-year (Degree)", "Ongoing (Subscription)"],
        required: true 
      },
      { 
        id: "facilityRequirement", 
        label: "Facility / Platform Requirement", 
        type: "select", 
        options: ["Standard Classrooms", "Computer Labs", "Science/Technical Labs", "Online LMS, Video Conferencing, Cloud Storage", "Hybrid (Classroom + LMS)", "Hybrid (Labs + LMS)"],
        required: true,
        helperText: "Select the primary infrastructure needed."
      }
    ]
  },
  {
    key: DomainType.CUSTOM,
    label: "Custom / Other",
    icon: "Sparkles",
    fields: [
      { id: "customDescription", label: "Describe your business idea, scale, and complexity", type: "textarea", placeholder: "Please describe what you want to build in detail..." },
    ]
  }
];

export const GENERAL_FIELDS: FormField[] = [
  { id: "businessName", label: "Business/Project Name", type: "text", required: true, helperText: "Enter the name of your business or project." },
  { id: "location", label: "Target Location (City or Region)", type: "text", required: false },
  { id: "notes", label: "Additional Context/Goals", type: "textarea", required: false },
];