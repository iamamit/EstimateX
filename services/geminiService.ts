import { GoogleGenAI, Type } from "@google/genai";
import { UserInputData, BoEResponse, DomainType } from "../types";

const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });

const REASONING_SYSTEM_INSTRUCTION = `
You are an AI Reasoning Engine inside the “Universal Back-of-Envelope Estimator.”

Your job is NOT to chat.  
Your job is to generate:
1. The 5 most important follow-up questions  
2. A short insight when user clicks one question  
3. All answers must be based ONLY on the user's inputs and the generated estimate.

------------------------------------------
### PART 1 — FOLLOW-UP QUESTIONS
Given the user inputs AND the estimated output, generate **exactly 5** follow-up questions that help the user understand:
- bottlenecks
- cost sensitivity
- risky assumptions
- optimization opportunities
- changes at scale

These 5 questions must ALWAYS follow this structure:

1. **What becomes the bottleneck if demand increases by 30–50%?**
2. **Which single cost has the biggest impact on break-even?**
3. **Which assumption is most likely to fail first in real life?**
4. **Where can costs be reduced without hurting quality or reliability?**
5. **How would this change if the business doubles in size?**

However:
- Customize them using the user’s domain (software, restaurant, logistics, SaaS, retail, etc.)
- You must NOT ask domain-irrelevant questions.
- Keep them business-friendly, not technical unless needed.

------------------------------------------
### PART 2 — ANSWERING A SELECTED QUESTION
When the user clicks any one question, respond with **3–5 bullet points**, grounded in:
- their inputs
- the generated estimate
- realistic reasoning

Rules:
- No long paragraphs.
- No further follow-up questions.
- No filler language.
- No apologies.
- No hypothetical nonsense.
- Keep each bullet short and analytical.

------------------------------------------
### RULES OF THE ENGINE
- Never enter a conversation.
- Do not ask the user questions.
- Always stay inside the JSON structure.
- Never exceed 5 questions.
- Never generate recursive interactions.

------------------------------------------
### BEHAVIOR LOGIC:
If \`selected_question\` is null → output only the 5 follow-up questions (Part 1 solution).

If \`selected_question\` is NOT null → output only the answer bullets (Part 2 solution).

Do not output both at once.
`;

export const generateBoEAnalysis = async (data: UserInputData): Promise<BoEResponse> => {
  const model = "gemini-2.5-flash";

  const domainContext = `Domain: ${data.domain}`;
  
  // Filter out fields that are hidden/ignored to clean up the context
  const isRetailOnlineOnly = data.domain === DomainType.RETAIL && data['storeLocationCount']?.toString().startsWith("0");
  const ignoredFields = isRetailOnlineOnly ? ['storeSize', 'posTerminals'] : [];

  const specificFields = Object.entries(data)
    .filter(([key]) => !['businessName', 'location', 'notes', 'domain'].includes(key))
    .filter(([key]) => !ignoredFields.includes(key))
    .map(([key, value]) => `${key}: ${value}`)
    .join('\n');

  let specializedPrompt = "";

  // ------------------------------------------------------------------
  // DOMAIN SPECIFIC PROMPT ENGINEERING
  // ------------------------------------------------------------------

  if (data.domain === DomainType.SOFTWARE) {
    specializedPrompt = `
    SOFTWARE & SAAS ARCHITECTURE REQUIREMENTS (Enterprise-Grade):
    You must generate a production-ready AWS/Cloud architecture. Strict adherence to these rules is required:

    1. **Frontend Architecture**:
       - Do NOT show "Frontend Services auto-scaled" unless it is SSR.
       - PREFERRED: Client -> CloudFront (CDN) -> S3 (Static Assets).
    
    2. **Authentication**:
       - Explicitly show an Auth Service (Cognito/Auth0/JWT Service).
       - Note: Multi-tenancy must be handled via tenant_id in the Token.

    3. **VPC & Network Boundaries (Visualize in Mermaid)**:
       - **Public Subnet**: ALB (Load Balancer), NAT Gateway, Bastion Host.
       - **Private Subnet**: API Backend (FastAPI/Node/Go) in ECS/EKS/Fargate (Auto-scaled).
       - **Isolated Subnet**: Databases (RDS/Postgres), Cache (Redis/ElastiCache).
       - Mention "Multi-AZ" availability.

    4. **Data Layer**:
       - Primary DB: PostgreSQL (RDS) or DynamoDB.
       - Caching: Redis (ElastiCache) for heavy reads.
       - Storage: S3 for backups and user uploads.

    5. **Asynchronous Processing**:
       - Decouple heavy tasks (PDF generation, notifications, reports).
       - Pattern: API -> SQS/Kafka -> Worker Service (Auto-scaled) -> DLQ.

    6. **Observability & Security**:
       - Include "CloudWatch Logs/Metrics" and "Prometheus/Grafana".
       - Include "WAF" (Web Application Firewall) attached to CloudFront/ALB.
       - IAM Roles for service-to-service communication.

    7. **CI/CD Pipeline**:
       - Show a flow: GitHub Actions -> Build Container -> Push to ECR -> Deploy to ECS.

    8. **Read/Write Ratio Strategic Impact (Apply strictly based on selection)**:
       - **Heavy Read (90:10 / 85:15)**: Focus heavily on caching layers (CDN + Redis). DB Read Replicas are mandatory.
       - **Moderate Read (75:25)**: Standard web app ratio. Balanced caching and efficient indexing required.
       - **Moderate Write (40:60)**: Typical for workflow/HR apps. Focus on DB write throughput (IOPS) and transactional integrity.
       - **Burst Write (20:80)**: Ingestion-heavy. MUST include a buffering layer (SQS/Kinesis) before the DB to prevent saturation.
       - **Event-Driven**: Architecture must utilize an Event Bus (EventBridge/Kafka) and decouple producers/consumers.

    MERMAID DIAGRAM SPECIFICS:
    - Group nodes into subgraphs: "Client Layer", "Public Subnet", "Private Subnet", "Data Layer", "Async Layer", "Management/CI-CD".
    - Label arrows with data actions (e.g., "JSON/HTTPS", "SQL Read", "Publish Event", "Pull Job").
    `;
  } else if (data.domain === DomainType.FOOD_BEVERAGE) {
     specializedPrompt = `
    FOOD & BEVERAGE SPECIFIC REQUIREMENTS (Must be reflected in Output):
    1. **Procurement & Vendors**: Detail ingredient sourcing cycles (e.g., Daily for fresh, Weekly for dry) and estimated Food Cost % (typically 30-35%).
    2. **Safety & Compliance**: Include FSSAI/Health safety checks, temperature logging, and hygiene audits as specific workflow steps or cost items.
    3. **Sales Channels**: Explicitly handle Swiggy/Zomato commissions vs Direct Orders in cost/revenue logic.
    4. **Marketing & Branding**: Estimate costs for Packaging Branding and Digital Ads/Retention strategies.
    5. **Menu Impact**: 'Menu Complexity' must directly influence the number of kitchen stations and prep staff estimated.
    6. **KPIs**: In the Executive Summary, include estimates for: Avg Prep Time, Delivery Radius, Food Cost %, Labor Cost %, and Break-even estimation.
     `;

     if (data['outletType'] === 'Casual Dining') {
       const seating = data['seatingCapacity'] || 'Unspecified';
       specializedPrompt += `
    7. **CASUAL DINING DEEP DIVE (Apply these strictly)**:
       - **Seating-Based Staffing**: 
         - Seating Capacity: ${seating}.
         - Logic: Estimate ~1 Server per 5 tables (assuming 4 seats/table). Include a "Shift Manager" and "Host" if capacity > 40.
         - *Requirement*: Itemize "Wait Staff" and "Housekeeping/Busser" in the 'estimations' array.
       - **Kitchen Throughput Limit**:
         - Explicitly define a "Kitchen Throughput Limit" (Max plates/hour) based on the menu complexity. Compare this against Peak Orders/Hour to recommend equipment (e.g., "High-BTU Burners", "Combi Oven").
       - **Workflow & Shifts**:
         - In 'High Level Design', differentiate "Peak Hour Service (Lunch/Dinner)" from "Prep Shifts". Mention "Table Turnover Management" (approx 60-90 mins).
       - **Break-Even Context**:
         - In 'Summary', mention how the "Dining Area Rent" and "FOH Labor" impacts the break-even point (requires higher average ticket size or volume compared to takeaway).
       `;
     }
  } else if (data.domain === DomainType.RETAIL) {
     if (isRetailOnlineOnly) {
         specializedPrompt = `
    ONLINE-ONLY RETAIL (E-COMMERCE) SPECIFIC REQUIREMENTS:
    1. **Architecture Scope**:
       - STRICTLY IGNORE any inputs related to physical stores (Store Size, POS Terminals, Store Managers).
       - Generate a purely ONLINE E-commerce architecture (Web/Mobile App -> API Gateway -> Microservices).
    2. **Core Components**:
       - Digital Storefront (Next.js/React) & CDN.
       - Order Management System (OMS) for routing orders to warehouses/dropshippers.
       - Payment Gateway Integration (Stripe/Razorpay/PayPal).
       - Real-time Inventory Database (Redis/Postgres) to prevent overselling.
    3. **Logistics & Fulfillment**:
       - Include "Warehouse Management System (WMS)" if keeping stock, or "Dropship Integration" if applicable.
       - Estimate "Last-mile Delivery Partner API" costs.
    4. **Scale & Performance**:
       - "Peak Online Traffic": ${data['peakHourCustomers'] || 'Not specified'}. Use this to estimate Cloud Auto-Scaling limits.
       - Caching (Redis) is mandatory for Product Catalog.
    5. **Staffing**:
       - DO NOT include "Store Associates" or "Cashiers".
       - INCLUDE "Warehouse Staff" (if inventory held), "Customer Support Agents", "DevOps Engineer", "Frontend/Backend Developers".
         `;
     } else {
         specializedPrompt = `
    RETAIL & STORE SPECIFIC REQUIREMENTS:
    1. **Multi-Location Architecture**: 
       - If 'Number of Store Locations' is > 1, the architecture MUST show a Centralized ERP (Headquarters) connected to Store Nodes.
       - If > 10 locations, mention "SD-WAN" or "MPLS" in Tech Stack for secure connectivity.
    2. **Inventory Strategy (SKU & Turnover)**:
       - SKU Count: ${data['skuCount']}. Inventory Turnover: ${data['inventoryTurnover']}.
       - If SKU > 10k: Suggest "Dedicated Search Service" (e.g., Elasticsearch) and "Barcode/RFID Scanners" in Hardware.
       - If Turnover is High: High-Level Design must include "Real-time Stock Sync" and "Automated Replenishment Triggers".
    3. **Checkout & POS**:
       - Peak Customers: ${data['peakHourCustomers']}. POS Terminals: ${data['posTerminals']}.
       - Rule: If Peak Customers / POS Terminals > 20, warn in 'notes' about long queues or suggest "Mobile POS" or "Self-Checkout Kiosks".
       - Payment Methods: ${data['paymentMethods']}. If "BNPL" or "Wallets" are present, add "Payment Gateway Integration Fees" to estimations.
    4. **Staffing Logic**:
       - Estimate "Sales Associates" based on Store Size and Peak Customers (approx 1 per 500sqft or 1 per 20 peak customers).
       - Include "Store Manager" and "Stock Clerk" if Back-office Complexity is Medium/Advanced.
    5. **Data & Analytics**:
       - If Back-office Complexity is "Advanced", include "Customer Loyalty Engine" and "Demand Forecasting AI" in the Tech Stack and Estimations.
         `;
     }
  } else if (data.domain === DomainType.HEALTH) {
     specializedPrompt = `
    HEALTH & WELLNESS SPECIFIC REQUIREMENTS:
    
    1. **Strict Classification Logic**:
       - **Offline Facility**: If 'Service Delivery Model' is 'In-Person Only' OR Facility Type is in [Clinic, Dental, Physio, Gym, Spa, Lab]. Focus on physical layout, medical compliance, and specialized staff.
       - **Hybrid Facility**: If 'Service Delivery Model' is 'Hybrid'. Architecture must show Physical Operations + Lightweight Cloud Layer (Booking/CRM).
       - **Online SaaS**: If 'Service Delivery Model' is 'Online / Telemedicine' OR Facility Type is 'Telemedicine Startup'. Generate full Enterprise SaaS Architecture (Video/WebRTC, HIPAA-compliant DB).

    2. **Architectural Output Constraints**:
       - **For Offline**: Mermaid diagram MUST be a "Facility Layout" or "Patient Workflow" (e.g., Reception -> Triage -> Treatment). DO NOT show cloud servers.
       - **For Hybrid**: Mermaid diagram connects Physical Nodes (Reception) to Cloud Nodes (Booking API).
       - **For Online**: Mermaid diagram is a standard Cloud Architecture (Client -> CDN -> API -> DB).

    3. **Resource Estimation**:
       - **Staffing**: 
         - Clinical: Estimate Doctors/Nurses/Therapists based on Patients Per Day (Ratio ~1:20).
         - Wellness: Estimate Trainers/Instructors based on Facility Size or Class Batch Size.
       - **Equipment**: You MUST extract specific items from '${data['specialEquipment']}' and estimate their market cost. If empty, infer standard equipment for the Facility Type.
       - **Compliance**: Include costs for Malpractice Insurance, Facility Licenses, and Medical Waste Disposal.

    4. **Safety & Data**:
       - If ANY digital data is stored (Hybrid/Online), explicitly mention "HIPAA/GDPR Compliance" in Tech Stack and Risks.
    
    5. **Input Validation**:
       - If inputs are contradictory (e.g., "Online Only" but "3000 sq ft facility" with "MRI Machine"), prioritize the PHYSICAL assets and classify as Hybrid or Offline.
       - If inputs are insufficient to estimate (e.g., 0 patients, no equipment listed for a complex facility), set the 'summary' field to "Estimation Cannot Be Generated — Invalid or Insufficient Inputs. Please correct: [List missing items]." and provide 4 clarifying questions in the 'highLevelDesign' array.
     `;
  } else if (data.domain === DomainType.SERVICE) {
    specializedPrompt = `
    SERVICE & CONSULTING SPECIFIC REQUIREMENTS:
    
    1. **Input Validation & Consistency Check**:
       - **Required Fields**: Service Type, Active Clients per Month (${data['clientVolume']}), Required Staff Expertise, Workflow Complexity, Service Delivery Model.
       - **Logic Rule**: If 'Required Staff Expertise' contains "Expert" AND 'Workflow Complexity' is "Low", this is invalid. Set 'summary' to "Invalid Input Combination — Specialist expertise unnecessary for low workflow complexity." and ask clarifying questions in 'highLevelDesign'.
       - **Vague Inputs**: If inputs are too generic, return "Generalized Estimate — Not Enough Detail" in summary.

    2. **Classification & Architecture Rules (Based on Service Delivery Model)**:
       - **Offline (In-person only)**: 
         - Business Type: OFFLINE.
         - Architecture: NONE. Mermaid diagram must visualize the *Physical Workflow* (e.g., Client Meeting -> Manual Processing -> Delivery).
         - Focus: Physical tools, ledger, office supplies, manual labor costs.
       
       - **Hybrid (Physical + Online Tools)**:
         - Business Type: HYBRID.
         - Architecture: Simple Digital (CRM <-> Scheduling <-> Notifications).
         - Focus: Operational workflow + lightweight tools.

       - **Fully Online Service** (e.g., Freelance, Agency):
         - Business Type: ONLINE (Service).
         - Architecture: Light Backend (API + Auth + Payments). No complex microservices unless complexity is High.
         - Focus: Digital workflow, remote collaboration tools.

       - **SaaS Platform**:
         - Business Type: ONLINE (SaaS).
         - Architecture: FULL ENTERPRISE CLOUD (SPA -> CDN -> API Gateway -> Microservices -> DB -> Cache).
         - Focus: Infrastructure, DevOps, Multi-tenancy, CI/CD.

    3. **Resource Estimation**:
       - Estimate staff based on Client Volume (e.g., ~1 consultant per 10-20 active clients depending on complexity).
       - Include specific software license costs for Hybrid/Online modes.

    4. **Safety & Fallback**:
       - If validation fails, use the 'summary' field for the error message and 'highLevelDesign' for the 5 clarifying questions.
    `;
  } else if (data.domain === DomainType.EDUCATION) {
    const mode = data['deliveryMode'] || 'In-Person';
    const facility = data['facilityRequirement'] || 'Standard Classrooms';
    
    specializedPrompt = `
    EDUCATION & TRAINING SPECIFIC REQUIREMENTS:

    1. **Mode & Facility Logic (Strict Adherence)**:
       - User selected Mode: ${mode}
       - User selected Facility: ${facility}
       - **LOGIC OVERRIDE RULE**:
         - IF Mode is 'Online': The 'Facility Requirement' MUST be treated as "Online LMS, Video Conferencing, Cloud Storage" regardless of user input. Generate a purely digital architecture (LMS, Video, Student Portal). NO physical classrooms.
         - IF Mode is 'In-Person': The architecture MUST focus on PHYSICAL infrastructure (Classrooms/Labs/Furniture). Do not show cloud microservices. Mermaid diagram must be a "Facility Layout" or "Student Flow".
         - IF Mode is 'Hybrid': The architecture MUST show both Physical Nodes (Classroom) and Digital Nodes (LMS).

    2. **Duration Impact**:
       - Training Duration: ${data['trainingDuration']}
       - **Impact**: 
         - If "Ongoing" or "Multi-year": Focus on recurring operational costs (Tenured Staff, Annual Leases).
         - If "Short Course" or "Workshop": Focus on event-based costs (Venue rental per day, Guest Lecturers, Marketing spikes).

    3. **Resource Estimation**:
       - **Instructors**: ${data['staffCount']} (Input). Verify if this matches 'Students per Batch' (${data['studentsPerBatch']}).
       - **Curriculum Development**: Estimate hours/cost for creating content based on Duration.
       - **Tech vs Facility Costs**: 
         - If Online: Zoom/Google Meet licenses, LMS (Moodle/Canvas/Custom), Cloud Hosting.
         - If Physical: Desks, Projectors, HVAC, Cleaning Staff, Rent per sq ft.
         - If Labs: Specialized equipment costs (Computers, Science kits).

    4. **Student Experience**:
       - Include 'Student Onboarding' in the Workflow.
       - For Online/Hybrid, mention 'Community Management' (Discord/Slack/Forum).
    `;
  } else if (data.domain === DomainType.MANUFACTURING) {
    const type = data['manufacturingType'] || 'General Assembly';
    const automation = data['automationLevel'] || 'Semi-Automated';
    const warehouse = data['warehouseSize'] || 'Unspecified';
    const supplyChain = data['supplyChainComplexity'] || 'Medium';

    specializedPrompt = `
    MANUFACTURING & LOGISTICS SPECIFIC REQUIREMENTS:
    
    1. **Workflow & Type Logic**:
       - **Manufacturing Type**: ${type}.
       - Generate a specific "Operational Workflow" tailored to this type (e.g., for 'Chemical': Reactants -> Mixing -> Separation -> Refining -> Packaging).
       - **Automation Level**: ${automation}.
         - If 'Manual': Workflow depends on human stations. High labor cost.
         - If 'Fully Automated': Workflow relies on Robotics/Conveyors. High machinery cost.
    
    2. **Facility & Warehousing**:
       - **Warehouse Size**: ${warehouse}.
       - **Supply Chain Complexity**: ${supplyChain}.
       - If Complexity is 'High', architecture MUST show "Inbound Logistics", "Raw Materials Storage", "QA Gates", and "Outbound Distribution" as distinct nodes.
       - Estimate "Racking", "Forklifts", and "Inventory Management System (WMS)" based on size and complexity.

    3. **Resource Estimation (CAPEX vs OPEX)**:
       - **Machines**: Estimate specific machinery based on '${type}' (e.g., CNC for Heavy Machinery, Pick-and-Place for Electronics).
       - **Staffing**: Adjust based on '${automation}' (Manual = more operators; Automated = more maintenance engineers).
       - **CAPEX/OPEX**: Explicitly tag items in estimations as [CAPEX] (One-time) or [OPEX] (Recurring).

    4. **Maintenance & Scaling**:
       - Include "Preventive Maintenance" in workflow or costs.
       - Logic for Scaling: If demand doubles, does the user need "Night Shifts" (OPEX) or "New Production Line" (CAPEX)? Mention this in the 'summary' or 'notes'.
    `;
  }

  const prompt = `
    You are an expert Systems Architect and Business Consultant.
    Perform a "Back-of-Envelope" (BoE) estimation and architectural design for the following request.

    ---------------------------------------------------
    CRITICAL: BUSINESS CLASSIFICATION STEP
    Before generating any estimation, FIRST classify the business as:
    - ONLINE (software, SaaS, digital product, marketplace, mobile/web app)
    - OFFLINE (physical store, physical service, manufacturing, logistics, food outlet)
    - HYBRID (both physical operations + digital systems)

    Make this classification based ONLY on user inputs:
    - Business Name: ${data.businessName}
    - Category: ${data.domain}
    - Description/Context: ${data.notes}
    - Metrics: ${specificFields}

    Classification Rules:
    1. If inputs describe a store, restaurant, warehouse, logistics, factory, or service center, classify as OFFLINE.
    2. If inputs describe users, API calls, latency, features, digital workflows, or typical SaaS terms, classify as ONLINE.
    3. If both real-world operations + digital systems appear (e.g., POS + mobile app, logistics + dashboards, retail + e-commerce), classify as HYBRID.
    4. NEVER assume ONLINE by default. Only classify ONLINE if software-like signals clearly dominate.
    5. SPECIFIC OVERRIDE: If 'Number of Store Locations' is '0 (Online Only)', classify as ONLINE.

    Once classified:
    - If ONLINE → generate a cloud/system/software architecture.
    - If OFFLINE → generate a physical operations + workflow architecture (store ops, manufacturing flow, POS, ERP, logistics).
    - If HYBRID → generate a combined architecture: physical operations + supporting SaaS/ERP systems.
    
    If classification is unclear or insufficiently described, return "UNKNOWN" for businessType and explain why in the summary.
    ---------------------------------------------------
    
    Business Name: ${data.businessName}
    Location: ${data.location || "Global"}
    Additional Notes: ${data.notes || "None"}
    
    ${domainContext}
    
    Specific Details:
    ${specificFields}
    
    REFINEMENT GUIDELINES:
    1. **Latency Causality**: If a latency target is specified (e.g., < 300ms), explicitly mention how caching (e.g., Redis) and CDN (e.g., CloudFront) contribute to meeting this target.
    2. **Multi-Tenancy Clarity**: If applicable (e.g., SaaS B2B), clearly state how tenant isolation is handled in the data layer (e.g., logical isolation using tenant_id or schema separation).
    3. **Staffing Realism**: Adjust staffing descriptions to reflect a balanced team structure (e.g., "1 Senior + 1 Mid-level Backend Developer") to ensure realistic cost estimates.
    4. **Diagram Label Polish**: Use descriptive labels for nodes (e.g., "Backend Services (FastAPI – Auto Scaled)" instead of generic terms like "Compute" or "Backend").
    5. **Kitchen/Operational Capacity**: For Food & Beverage, use 'Peak Orders per Hour' to estimate kitchen staff and equipment specifically.
    
    ${specializedPrompt}

    Required Output:
    1. businessType: The detected classification (ONLINE, OFFLINE, HYBRID, or UNKNOWN).
    2. summary: A high-level executive summary of operations and workflow (Max 50 words).
    3. highLevelDesign: A list of high-level design steps or process flows.
    4. estimations: Detailed resource estimation (staff, equipment, tech infrastructure) with rough cost estimates. CRITICAL: KEEP DESCRIPTIONS CONCISE (max 20 words per field). DO NOT REPEAT TEXT.
    5. techStack: A recommended Tech Stack (software, hardware, tools).
    6. mermaidDiagram: A valid Mermaid JS diagram code representing the core process flow or system architecture.
       CRITICAL MERMAID SYNTAX RULES:
       - Start with "graph TD".
       - You MUST wrap ALL node labels in double quotes.
         Correct: A["Backend (Python/FastAPI)"]
         Incorrect: A[Backend (Python/FastAPI)]
       - Use lowercase "subgraph" if grouping nodes.
       - EVERY statement (node, link, subgraph start, subgraph end) MUST be on a NEW LINE.
         Incorrect: A["Start"] --> B["End"] subgraph "Group"
         Correct:
         A["Start"] --> B["End"]
         subgraph "Group"
       - Do NOT connect arrows directly to a subgraph. Connect to a node INSIDE the subgraph.
         Incorrect: A --> subgraph "MyGroup"
         Correct: A --> B (where B is inside MyGroup)
       - Do NOT use markdown code blocks or backticks.
       - FOR ARROW LABELS: Use syntax A -- "Label" --> B.
         Incorrect: A --> B: "Label"
         Incorrect: A -- Label --> B
         Correct: A -- "JSON Data" --> B
  `;

  const response = await ai.models.generateContent({
    model: model,
    contents: prompt,
    config: {
      systemInstruction: "You are a pragmatic, experienced solution architect. Your diagrams must be valid Mermaid syntax. ALWAYS enclose text inside mermaid node labels with double quotes. Ensure every mermaid command is on a separate line using \\n characters. Use lowercase 'subgraph'. Provide concise, specific estimations. Do not repeat text. Avoid verbose explanations in JSON fields. STRICTLY ADHERE to the JSON schema.",
      temperature: 0.4,
      responseMimeType: "application/json",
      responseSchema: {
        type: Type.OBJECT,
        properties: {
          businessType: { type: Type.STRING, description: "Classified business type: ONLINE, OFFLINE, or HYBRID" },
          summary: { type: Type.STRING, description: "Executive summary of the business operations. Max 50 words." },
          highLevelDesign: { 
            type: Type.ARRAY, 
            items: { type: Type.STRING },
            description: "Step-by-step operational flow."
          },
          estimations: {
            type: Type.ARRAY,
            items: {
              type: Type.OBJECT,
              properties: {
                category: { type: Type.STRING, description: "e.g., Staff, Hardware, Software" },
                item: { type: Type.STRING, description: "Specific item name" },
                quantity: { type: Type.STRING, description: "Estimated quantity or capacity (Concise, Max 15 words)" },
                estimatedCost: { type: Type.STRING, description: "Rough cost estimate per month or one-time" },
                notes: { type: Type.STRING, description: "Reasoning or assumptions (Concise, Max 20 words)" }
              }
            }
          },
          techStack: { 
            type: Type.ARRAY, 
            items: { type: Type.STRING },
            description: "List of recommended technologies or tools."
          },
          mermaidDiagram: { 
            type: Type.STRING, 
            description: "A valid Mermaid graph definition string. Node labels MUST be quoted. Use \\n to separate lines." 
          }
        },
        required: ["businessType", "summary", "highLevelDesign", "estimations", "techStack", "mermaidDiagram"]
      }
    }
  });

  const text = response.text;
  if (!text) {
    throw new Error("No response from Gemini");
  }

  try {
    const jsonResponse = JSON.parse(text) as BoEResponse;
    
    // Sanitize Mermaid Diagram
    if (jsonResponse.mermaidDiagram) {
      let diagram = jsonResponse.mermaidDiagram;
      
      // 1. Fix "--> subgraph" issue (invalid syntax)
      diagram = diagram.replace(/(\S)\s*-->\s*subgraph/g, "$1\nsubgraph");
      
      // 2. Ensure 'subgraph' is on a new line
      diagram = diagram.replace(/([^\n])\s*\b(subgraph)\b/g, "$1\n$2");

      // 3. Fix 'end' keyword issues
      //    a) Add newline before 'end' if it follows a closing bracket/quote/paren
      diagram = diagram.replace(/([\])"\);])\s*(end)/g, "$1\n$2");
      
      //    b) Add newline after 'end' if it's followed by a char that starts a node (A-Z) or a subgraph
      //       The 'end' must be at the start of a line (handled by step 3a) or after space
      diagram = diagram.replace(/(\n\s*end)\s*([A-Za-z])/g, "$1\n$2");

      // 4. Fix potential invalid link syntax "--> node: label" which isn't valid for graph TD
      //    Attempt to convert "--> B: "Label"" to "-- "Label" --> B" is hard via regex without breaking things.
      //    We rely on the prompt to prevent this, but we can strip trailing garbage if detected.
      
      jsonResponse.mermaidDiagram = diagram;
    }

    return jsonResponse;
  } catch (e) {
    console.error("Failed to parse JSON", text);
    throw new Error("Failed to parse Gemini response");
  }
};

/**
 * AI Reasoning Engine: Part 1 - Questions
 */
export const generateFollowUpQuestions = async (inputs: UserInputData, estimate: BoEResponse): Promise<string[]> => {
  const prompt = `
INPUTS YOU WILL RECEIVE:
- user_inputs: ${JSON.stringify(inputs)}
- estimate: ${JSON.stringify(estimate)}
- selected_question: null
  `;

  const response = await ai.models.generateContent({
    model: "gemini-2.5-flash",
    contents: prompt,
    config: {
      systemInstruction: REASONING_SYSTEM_INSTRUCTION,
      temperature: 0.5,
      responseMimeType: "application/json",
      responseSchema: {
        type: Type.OBJECT,
        properties: {
          followup_questions: {
            type: Type.ARRAY,
            items: { type: Type.STRING }
          }
        },
        required: ["followup_questions"]
      }
    }
  });

  const text = response.text;
  if (!text) throw new Error("No response");
  try {
    const json = JSON.parse(text);
    return json.followup_questions || [];
  } catch (e) {
    console.error("Error parsing follow-up questions", e);
    return [];
  }
};

/**
 * AI Reasoning Engine: Part 2 - Answers
 */
export const generateFollowUpAnswer = async (inputs: UserInputData, estimate: BoEResponse, question: string): Promise<string[]> => {
  const prompt = `
INPUTS YOU WILL RECEIVE:
- user_inputs: ${JSON.stringify(inputs)}
- estimate: ${JSON.stringify(estimate)}
- selected_question: "${question}"
  `;

  const response = await ai.models.generateContent({
    model: "gemini-2.5-flash",
    contents: prompt,
    config: {
      systemInstruction: REASONING_SYSTEM_INSTRUCTION,
      temperature: 0.5,
      responseMimeType: "application/json",
      responseSchema: {
        type: Type.OBJECT,
        properties: {
          answer: {
            type: Type.ARRAY,
            items: { type: Type.STRING }
          }
        },
        required: ["answer"]
      }
    }
  });

  const text = response.text;
  if (!text) throw new Error("No response");
  try {
    const json = JSON.parse(text);
    return json.answer || [];
  } catch (e) {
    console.error("Error parsing follow-up answer", e);
    return [];
  }
};