import { OpportunityItem } from "@/types/career-ops";

/**
 * Curated Opportunity & Official Portal Catalogue (`src/lib/domain/opportunities-catalog.ts`).
 * Explicitly distinguishes `recurring_opportunity`, `reference_portal`, and `demo_sample`
 * so general portals are never misrepresented as currently open single-deadline events.
 */
export const CURATED_OPPORTUNITIES: OpportunityItem[] = [
  {
    id: "opp-inspire-dst",
    title: "DST INSPIRE Programme (MANAK Awards, Science Camps & SHE Scholarship)",
    provider: "Department of Science & Technology, Govt. of India",
    category: "scholarship",
    domains: ["science_research", "healthcare_medicine", "engineering"],
    sourceUrl: "https://online-inspire.gov.in/",
    deadline: "unknown",
    recordKind: "recurring_opportunity",
    region: "India",
    expiresAt: null,
    knownEligibility: {
      allowedStages: ["class_10", "intermediate", "undergraduate"],
      locationRestriction: "India",
      summary:
        "Class 6–10 (INSPIRE-MANAK innovation ideas), Class 11–12 top Class 10 board performers (Science Camps), and B.Sc./Integrated M.Sc. basic/natural sciences.",
      isKnown: true
    },
    sourceVerifiedAt: "2026-12-03T20:00:00+05:30",
    verificationStatus: "verified_official_portal",
    provenanceLabel: "Verified Official Portal (Annual Cycle — Check Portal Dates)",
    relevantSkills: ["Mathematics", "Science", "Observation", "Scientific Inquiry"],
    preparationRequirements: [
      "Document one original local problem-solving or science project observation",
      "Verify current school/board nomination window on online-inspire.gov.in"
    ]
  },
  {
    id: "opp-ncert-science-innovation",
    title: "Rashtriya Avishkar Abhiyan & NCERT National Science Exhibition Track",
    provider: "NCERT / Ministry of Education, Govt. of India",
    category: "educational_event",
    domains: ["science_research", "engineering", "design_creative", "healthcare_medicine"],
    sourceUrl: "https://ncert.nic.in/",
    deadline: "unknown",
    recordKind: "recurring_opportunity",
    region: "India",
    expiresAt: null,
    knownEligibility: {
      allowedStages: ["class_10", "intermediate"],
      locationRestriction: "India",
      summary:
        "Secondary and senior-secondary school students participating via school/state science and mathematics exhibitions.",
      isKnown: true
    },
    sourceVerifiedAt: "2026-12-03T20:00:00+05:30",
    verificationStatus: "verified_official_portal",
    provenanceLabel: "Verified Official Curriculum Portal (Check Annual Circulars)",
    relevantSkills: ["Science", "Prototype Building", "Visual Explanation", "Teamwork"],
    preparationRequirements: [
      "Frame a low-cost working model or investigative chart around sustainability, health, or math",
      "Consult your school science faculty for district/state exhibition circulars"
    ]
  },
  {
    id: "opp-nsp-india",
    title: "National Scholarship Portal (Central & State Schemes Directory)",
    provider: "Government of India",
    category: "official_portal",
    domains: [
      "technology",
      "engineering",
      "healthcare_medicine",
      "commerce_finance",
      "science_research",
      "arts_humanities",
      "law_policy",
      "vocational_skilled"
    ],
    sourceUrl: "https://scholarships.gov.in/",
    deadline: "unknown",
    recordKind: "reference_portal",
    region: "India",
    expiresAt: null,
    knownEligibility: {
      allowedStages: ["class_10", "intermediate", "undergraduate", "final_year"],
      locationRestriction: "India",
      summary:
        "Official Government of India scholarship directory across Class 10, Class 11–12, and college; scheme-specific income and merit rules vary.",
      isKnown: true
    },
    sourceVerifiedAt: "2026-12-03T20:00:00+05:30",
    verificationStatus: "verified_official_portal",
    provenanceLabel: "Official Reference Portal (Check Individual Scheme Windows)",
    relevantSkills: ["Academic Documentation", "Goal Planning"],
    preparationRequirements: [
      "Gather verified academic mark sheets and institutional bonafide certificates",
      "Review individual scheme guidelines directly on scholarships.gov.in"
    ]
  },
  {
    id: "opp-kaggle-competitions",
    title: "Kaggle Getting Started & Open Data Science Tracks",
    provider: "Kaggle",
    category: "coding_competition",
    domains: ["technology", "science_research", "commerce_finance", "engineering"],
    sourceUrl: "https://www.kaggle.com/competitions",
    deadline: "Rolling (Ongoing getting-started tracks)",
    recordKind: "recurring_opportunity",
    region: "Global",
    expiresAt: null,
    knownEligibility: {
      allowedStages: [
        "class_10",
        "intermediate",
        "undergraduate",
        "final_year",
        "graduate_early_career"
      ],
      summary:
        "Open globally to learners across stages (check individual competition rules for age/guardian consent on prize tracks).",
      isKnown: true
    },
    sourceVerifiedAt: "2026-12-03T20:00:00+05:30",
    verificationStatus: "verified_official_portal",
    provenanceLabel: "Verified Official Portal (Rolling Entry)",
    relevantSkills: ["Python", "Statistics", "Mathematics", "Data Analysis"],
    preparationRequirements: [
      "Complete exploratory data analysis (EDA) in Python",
      "Publish a reproducible baseline notebook with error checks"
    ]
  },
  {
    id: "opp-sih-india",
    title: "Smart India Hackathon (SIH)",
    provider: "Ministry of Education's Innovation Cell, Govt. of India",
    category: "hackathon",
    domains: ["technology", "engineering", "healthcare_medicine", "business_management"],
    sourceUrl: "https://www.sih.gov.in/",
    deadline: "unknown",
    recordKind: "recurring_opportunity",
    region: "India",
    expiresAt: null,
    knownEligibility: {
      allowedStages: ["class_10", "intermediate", "undergraduate", "final_year"],
      locationRestriction: "India",
      summary:
        "SIH Junior Edition supports school learners (Class 6–12) and SIH Senior Edition supports AICTE/UGC college students via institutional nomination.",
      isKnown: true
    },
    sourceVerifiedAt: "2026-12-03T20:00:00+05:30",
    verificationStatus: "verified_official_portal",
    provenanceLabel: "Verified Official Portal (Annual Junior & Senior Editions)",
    relevantSkills: ["Problem Solving", "Prototyping", "Python", "Web Development", "Teamwork"],
    preparationRequirements: [
      "Scope 1 civic, school, or industry problem statement and build a demonstrable prototype",
      "Prepare a clear 6-slide solution and feasibility summary"
    ]
  },
  {
    id: "opp-gsoc",
    title: "Google Summer of Code (GSoC)",
    provider: "Google Open Source",
    category: "fellowship",
    domains: ["technology", "science_research", "engineering"],
    sourceUrl: "https://summerofcode.withgoogle.com/",
    deadline: "unknown",
    recordKind: "recurring_opportunity",
    region: "Global",
    expiresAt: null,
    knownEligibility: {
      allowedStages: ["undergraduate", "final_year", "graduate_early_career"],
      summary:
        "Open to students and beginner open-source contributors aged 18+ worldwide; verify annual contributor window on official portal.",
      isKnown: true
    },
    sourceVerifiedAt: "2026-12-03T20:00:00+05:30",
    verificationStatus: "verified_official_portal",
    provenanceLabel: "Verified Official Portal (Annual Cohort)",
    relevantSkills: ["Git", "Python", "TypeScript", "Open Source Contribution", "Testing"],
    preparationRequirements: [
      "Master Git workflows, pull requests, and issue triage",
      "Merge 1–2 starter contributions in a participating open-source organisation"
    ]
  },
  {
    id: "opp-icmr-sts",
    title: "ICMR Short Term Studentship (STS) Research Program",
    provider: "Indian Council of Medical Research (ICMR)",
    category: "research",
    domains: ["healthcare_medicine", "science_research"],
    sourceUrl: "https://sts.icmr.org.in/",
    deadline: "unknown",
    recordKind: "recurring_opportunity",
    region: "India",
    expiresAt: null,
    knownEligibility: {
      allowedStages: ["undergraduate", "final_year"],
      locationRestriction: "India",
      summary:
        "MBBS/BDS undergraduate students in recognised Indian medical/dental colleges conducting supervised short-term research.",
      isKnown: true
    },
    sourceVerifiedAt: "2026-12-03T20:00:00+05:30",
    verificationStatus: "verified_official_portal",
    provenanceLabel: "Verified Official Portal",
    relevantSkills: ["Clinical Research", "Biostatistics", "Ethics Approval", "Scientific Writing"],
    preparationRequirements: [
      "Identify a faculty guide and concise clinical/public-health research question",
      "Draft research protocol and Institutional Ethics Committee submission plan"
    ]
  },
  {
    id: "opp-rbi-summer-internship",
    title: "Reserve Bank of India (RBI) Summer Placement Scheme",
    provider: "Reserve Bank of India",
    category: "internship",
    domains: ["commerce_finance", "business_management", "law_policy", "science_research"],
    sourceUrl: "https://opportunities.rbi.org.in/",
    deadline: "unknown",
    recordKind: "recurring_opportunity",
    region: "India",
    expiresAt: null,
    knownEligibility: {
      allowedStages: ["undergraduate", "final_year", "graduate_early_career"],
      summary:
        "Students pursuing Economics, Finance, Commerce, Management, Statistics, Econometrics, or Law; exact window announced annually on RBI Opportunities.",
      isKnown: true
    },
    sourceVerifiedAt: "2026-12-03T20:00:00+05:30",
    verificationStatus: "verified_official_portal",
    provenanceLabel: "Verified Official Portal",
    relevantSkills: ["Macroeconomics", "Financial Analysis", "Data Analysis", "Policy Research"],
    preparationRequirements: [
      "Write a short empirical or policy note on Indian monetary/financial regulation",
      "Build fluency in statistical data analysis (Spreadsheets, R, or Python)"
    ]
  },
  {
    id: "opp-niti-aayog-internship",
    title: "NITI Aayog Internship Scheme",
    provider: "NITI Aayog, Government of India",
    category: "internship",
    domains: ["law_policy", "business_management", "commerce_finance", "science_research", "technology"],
    sourceUrl: "https://www.niti.gov.in/internship",
    deadline: "1st–10th of each month (Verify active window on portal)",
    recordKind: "recurring_opportunity",
    region: "India",
    expiresAt: null,
    knownEligibility: {
      allowedStages: ["undergraduate", "final_year", "graduate_early_career"],
      summary:
        "Bonafide undergraduate (completed at least 2nd year/4th semester), postgraduate, or research students meeting portal grade criteria.",
      isKnown: true
    },
    sourceVerifiedAt: "2026-12-03T20:00:00+05:30",
    verificationStatus: "verified_official_portal",
    provenanceLabel: "Verified Official Portal",
    relevantSkills: ["Public Policy", "Research Synthesis", "Data Interpretation", "Report Writing"],
    preparationRequirements: [
      "Select a target policy vertical (Health, Education, Digital Economy, Sustainability)",
      "Prepare a 2-page policy brief sample and obtain college NOC readiness"
    ]
  },
  {
    id: "opp-dsource-design-challenge",
    title: "D'source Open Design & Craft Documentation Resources",
    provider: "IDC School of Design, IIT Bombay (D'source)",
    category: "workshop",
    domains: ["design_creative", "arts_humanities"],
    sourceUrl: "https://www.dsource.in/",
    deadline: "unknown",
    recordKind: "reference_portal",
    region: "India",
    expiresAt: null,
    knownEligibility: {
      summary:
        "Open learning and design documentation resources; competition cycles vary — check official portal.",
      isKnown: false
    },
    sourceVerifiedAt: "2026-12-03T20:00:00+05:30",
    verificationStatus: "verified_official_portal",
    provenanceLabel: "Official Learning & Challenge Portal (Cycle Eligibility Unknown)",
    relevantSkills: ["UX Research", "Visual Design", "Sketching", "Storytelling", "Prototyping"],
    preparationRequirements: [
      "Document 1 human-centred design case study (problem, field observations, sketches, feedback)",
      "Organise visual process artefacts into a clean portfolio"
    ]
  },
  {
    id: "opp-skill-india-digital",
    title: "Skill India Digital Hub — Certified Vocational & Digital Literacy Tracks",
    provider: "Ministry of Skill Development and Entrepreneurship (MSDE)",
    category: "official_portal",
    domains: ["vocational_skilled", "technology", "commerce_finance", "healthcare_medicine"],
    sourceUrl: "https://www.skillindiadigital.gov.in/",
    deadline: "Rolling (Self-paced & cohort tracks)",
    recordKind: "reference_portal",
    region: "India",
    expiresAt: null,
    knownEligibility: {
      allowedStages: [
        "class_10",
        "intermediate",
        "undergraduate",
        "final_year",
        "graduate_early_career"
      ],
      locationRestriction: "India",
      summary:
        "Open to Indian learners seeking free NSQF-aligned vocational, digital, and apprenticeship pathways.",
      isKnown: true
    },
    sourceVerifiedAt: "2026-12-03T20:00:00+05:30",
    verificationStatus: "verified_official_portal",
    provenanceLabel: "Official Reference Portal (Rolling Self-Paced)",
    relevantSkills: ["Practical Trade Skills", "Digital Literacy", "Workplace Readiness"],
    preparationRequirements: [
      "Identify target NSQF skill track aligned with your curiosity or employability goal",
      "Complete foundational digital/practical assessment module"
    ]
  },
  {
    id: "opp-demo-campus-ai-buildathon",
    title: "[DEMO SAMPLE] PromptWars × Referral Community Campus AI Buildathon",
    provider: "ACE Engineering College / Hack2Skill (Curated Demonstration Sample)",
    category: "buildathon",
    domains: ["technology", "engineering", "design_creative", "business_management"],
    sourceUrl: "https://hack2skill.com/",
    deadline: "2026-12-03 (Demonstration Fixture)",
    recordKind: "demo_sample",
    region: "Hyderabad, India",
    expiresAt: null,
    knownEligibility: {
      allowedStages: ["undergraduate", "final_year"],
      locationRestriction: "Hyderabad, India",
      summary:
        "Curated demonstration entry illustrating deadline-aware buildathon readiness for engineering/product students.",
      isKnown: true
    },
    sourceVerifiedAt: null,
    verificationStatus: "curated_demo_sample",
    provenanceLabel: "Curated Demonstration Sample (Explicitly Labelled Fixture)",
    relevantSkills: ["Python", "TypeScript", "Prompt Engineering", "Product Thinking", "Rapid Prototyping"],
    preparationRequirements: [
      "Ship a functional deployed prototype with honest AI guardrails",
      "Publish clean documentation and live student journey walkthrough"
    ]
  }
];
