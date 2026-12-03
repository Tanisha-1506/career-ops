import { OpportunityItem } from "@/types/career-ops";

/**
 * Curated Opportunity Catalogue using genuine official program portals.
 * Rolling or cycle-dependent deadlines are explicitly marked "unknown" rather than fabricated.
 * Every record carries explicit provenance and verification metadata.
 */
export const CURATED_OPPORTUNITIES: OpportunityItem[] = [
  {
    id: "opp-sih-india",
    title: "Smart India Hackathon (SIH)",
    provider: "Ministry of Education's Innovation Cell, Govt. of India",
    category: "hackathon",
    domains: ["technology", "engineering", "healthcare_medicine", "business_management"],
    sourceUrl: "https://www.sih.gov.in/",
    deadline: "unknown",
    knownEligibility: {
      allowedStages: ["intermediate", "undergraduate", "final_year"],
      locationRestriction: "India",
      summary: "Enrolled college/polytechnic students in AICTE/UGC-recognised Indian institutions competing via internal campus selection.",
      isKnown: true
    },
    sourceVerifiedAt: "2026-12-03T20:00:00+05:30",
    verificationStatus: "verified_official_portal",
    provenanceLabel: "Verified Official Portal (Annual Cycle — Check Portal for Current Dates)",
    relevantSkills: ["Problem Solving", "Prototyping", "Python", "Web Development", "Systems Design", "Team Collaboration"],
    preparationRequirements: [
      "Build 1 end-to-end working prototype addressing a public/industry problem statement",
      "Prepare a concise 6-slide architecture and impact deck",
      "Coordinate with your college SPOC for internal hackathon nomination"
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
    knownEligibility: {
      allowedStages: ["undergraduate", "final_year", "graduate_early_career"],
      summary: "Open to students and beginner open-source contributors aged 18+ worldwide; check annual contributor timeline on official portal.",
      isKnown: true
    },
    sourceVerifiedAt: "2026-12-03T20:00:00+05:30",
    verificationStatus: "verified_official_portal",
    provenanceLabel: "Verified Official Portal (Check Current Program Timeline)",
    relevantSkills: ["Git", "Python", "TypeScript", "Open Source Contribution", "Technical Writing", "Testing"],
    preparationRequirements: [
      "Master Git workflows, pull requests, and issue triage",
      "Merge at least 1–2 starter patches in a participating open-source organisation",
      "Draft a scoped technical proposal with weekly deliverables"
    ]
  },
  {
    id: "opp-kaggle-competitions",
    title: "Kaggle Getting Started & Featured Data Science Competitions",
    provider: "Kaggle",
    category: "coding_competition",
    domains: ["technology", "science_research", "commerce_finance", "engineering"],
    sourceUrl: "https://www.kaggle.com/competitions",
    deadline: "Rolling (Ongoing getting-started tracks)",
    knownEligibility: {
      allowedStages: ["class_10", "intermediate", "undergraduate", "final_year", "graduate_early_career"],
      summary: "Open globally to learners across stages (check individual competition rules for age/prize terms).",
      isKnown: true
    },
    sourceVerifiedAt: "2026-12-03T20:00:00+05:30",
    verificationStatus: "verified_official_portal",
    provenanceLabel: "Verified Official Portal",
    relevantSkills: ["Python", "Statistics", "Mathematics", "Data Analysis", "Machine Learning"],
    preparationRequirements: [
      "Complete exploratory data analysis (EDA) in Python/NumPy/Pandas",
      "Implement a clean cross-validation baseline notebook",
      "Document methodology and error analysis publicly"
    ]
  },
  {
    id: "opp-nsp-india",
    title: "National Scholarship Portal (Central & State Schemes)",
    provider: "Government of India",
    category: "scholarship",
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
    knownEligibility: {
      allowedStages: ["class_10", "intermediate", "undergraduate", "final_year"],
      locationRestriction: "India",
      summary: "Indian students across school and higher education; individual scheme income/merit cutoffs vary on portal.",
      isKnown: true
    },
    sourceVerifiedAt: "2026-12-03T20:00:00+05:30",
    verificationStatus: "verified_official_portal",
    provenanceLabel: "Verified Official Portal (Verify Individual Scheme Deadlines)",
    relevantSkills: ["Academic Documentation", "Goal Planning"],
    preparationRequirements: [
      "Gather verified academic transcripts and institutional bonafide records",
      "Compare scheme-specific merit and eligibility rules on scholarships.gov.in"
    ]
  },
  {
    id: "opp-inspire-dst",
    title: "DST INSPIRE Programme (Internships & SHE Scholarship)",
    provider: "Department of Science & Technology, Govt. of India",
    category: "scholarship",
    domains: ["science_research", "healthcare_medicine"],
    sourceUrl: "https://online-inspire.gov.in/",
    deadline: "unknown",
    knownEligibility: {
      allowedStages: ["class_10", "intermediate", "undergraduate"],
      locationRestriction: "India",
      summary: "High-performing science stream students in Class 11–12 (Science Camps) and B.Sc./Integrated M.Sc. natural/basic sciences.",
      isKnown: true
    },
    sourceVerifiedAt: "2026-12-03T20:00:00+05:30",
    verificationStatus: "verified_official_portal",
    provenanceLabel: "Verified Official Portal",
    relevantSkills: ["Mathematics", "Physics", "Chemistry", "Biology", "Scientific Inquiry"],
    preparationRequirements: [
      "Review natural/basic science course eligibility list on online-inspire.gov.in",
      "Prepare statement of scientific interest and board mark verification"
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
    knownEligibility: {
      allowedStages: ["undergraduate", "final_year"],
      locationRestriction: "India",
      summary: "MBBS/BDS undergraduate students in recognised Indian medical/dental colleges conducting supervised short-term research.",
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
    knownEligibility: {
      allowedStages: ["undergraduate", "final_year", "graduate_early_career"],
      summary: "Students pursuing Economics, Finance, Commerce, Management, Statistics, Econometrics, or Law; exact window announced annually on RBI Opportunities.",
      isKnown: true
    },
    sourceVerifiedAt: "2026-12-03T20:00:00+05:30",
    verificationStatus: "verified_official_portal",
    provenanceLabel: "Verified Official Portal",
    relevantSkills: ["Macroeconomics", "Financial Analysis", "Data Analysis", "Policy Research"],
    preparationRequirements: [
      "Write a short empirical or policy note on Indian monetary/financial regulation",
      "Build fluency in statistical data analysis (Excel, R, or Python)"
    ]
  },
  {
    id: "opp-niti-aayog-internship",
    title: "NITI Aayog Internship Scheme",
    provider: "NITI Aayog, Government of India",
    category: "internship",
    domains: ["law_policy", "business_management", "commerce_finance", "science_research", "technology"],
    sourceUrl: "https://www.niti.gov.in/internship",
    deadline: "1st–10th of each month (Check portal active window)",
    knownEligibility: {
      allowedStages: ["undergraduate", "final_year", "graduate_early_career"],
      summary: "Bonafide undergraduate (completed at least 2nd year/4th semester), postgraduate, or research students meeting portal grade criteria.",
      isKnown: true
    },
    sourceVerifiedAt: "2026-12-03T20:00:00+05:30",
    verificationStatus: "verified_official_portal",
    provenanceLabel: "Verified Official Portal",
    relevantSkills: ["Public Policy", "Research Synthesis", "Data Interpretation", "Report Writing"],
    preparationRequirements: [
      "Select a target policy vertical (e.g., Health, Education, Digital Economy, Sustainability)",
      "Prepare a 2-page policy brief sample and obtain college NOC readiness"
    ]
  },
  {
    id: "opp-dsource-design-challenge",
    title: "D'source Corona / Open Design & Craft Documentation Challenges",
    provider: "IDC School of Design, IIT Bombay (D'source)",
    category: "workshop",
    domains: ["design_creative", "arts_humanities"],
    sourceUrl: "https://www.dsource.in/",
    deadline: "unknown",
    knownEligibility: {
      summary: "Open learning and design documentation resources; competition cycles vary — check official portal.",
      isKnown: false
    },
    sourceVerifiedAt: "2026-12-03T20:00:00+05:30",
    verificationStatus: "verified_official_portal",
    provenanceLabel: "Verified Learning & Challenge Portal (Cycle Eligibility Unknown)",
    relevantSkills: ["UX Research", "Visual Design", "Interaction Design", "Storytelling", "Prototyping"],
    preparationRequirements: [
      "Document 1 complete human-centred design case study (problem, field insights, wireframes, usability test)",
      "Organise process artefacts into a clean web portfolio"
    ]
  },
  {
    id: "opp-skill-india-digital",
    title: "Skill India Digital Hub — Certified Vocational & Apprenticeship Tracks",
    provider: "Ministry of Skill Development and Entrepreneurship (MSDE)",
    category: "educational_event",
    domains: ["vocational_skilled", "technology", "commerce_finance", "healthcare_medicine"],
    sourceUrl: "https://www.skillindiadigital.gov.in/",
    deadline: "Rolling (Self-paced & cohort tracks)",
    knownEligibility: {
      allowedStages: ["class_10", "intermediate", "undergraduate", "final_year", "graduate_early_career"],
      locationRestriction: "India",
      summary: "Open to Indian learners seeking NSQF-aligned vocational training and apprenticeship pathways.",
      isKnown: true
    },
    sourceVerifiedAt: "2026-12-03T20:00:00+05:30",
    verificationStatus: "verified_official_portal",
    provenanceLabel: "Verified Official Portal",
    relevantSkills: ["Practical Trade Skills", "Digital Literacy", "Workplace Readiness"],
    preparationRequirements: [
      "Identify target NSQF skill level aligned with your local job/apprenticeship goals",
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
    knownEligibility: {
      allowedStages: ["undergraduate", "final_year"],
      locationRestriction: "Hyderabad, India",
      summary: "Curated demonstration entry illustrating deadline-aware buildathon readiness for engineering/product students.",
      isKnown: true
    },
    sourceVerifiedAt: null,
    verificationStatus: "curated_demo_sample",
    provenanceLabel: "Curated Demonstration Sample (Explicitly Labelled Fixture)",
    relevantSkills: ["Python", "TypeScript", "Prompt Engineering", "Product Thinking", "Rapid Prototyping"],
    preparationRequirements: [
      "Ship a functional deployed prototype with honest AI guardrails",
      "Publish clean documentation and live single-student journey walkthrough"
    ]
  }
];
