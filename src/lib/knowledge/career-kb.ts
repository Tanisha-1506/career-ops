import {
  CareerDomain,
  EducationStage,
  KnowledgeRecord
} from "@/types/career-ops";
import { KnowledgeRecordSchema } from "@/lib/validation/schemas";
import { isSafeExternalUrl } from "@/lib/security/guardrails";

export const KNOWLEDGE_BASE_VERSION = "2026.12.1";

/**
 * Compact, independently curated Verified Career Knowledge Base (`src/lib/knowledge/career-kb.ts`).
 * Grounded in official Indian & global primary curriculum/regulatory portals.
 * Unknown cycle specifics are never fabricated.
 */
export const VERIFIED_KNOWLEDGE_RECORDS: KnowledgeRecord[] = [
  {
    id: "kb-c10-mpc-stem",
    category: "stream_pathway",
    title: "MPC / PCM Stream — Physical Sciences, Computing & Engineering Exploration",
    domain: "engineering",
    stages: ["class_10", "intermediate"],
    region: "India",
    summary:
      "Class 11–12 Mathematics, Physics, and Chemistry foundation keeping doors open to Engineering, Architecture, Pure Sciences, Data Science, Aviation, and Quantitative Commerce.",
    prerequisites: [
      "Class 10 Mathematics & Science foundation",
      "Comfort with algebraic and spatial problem solving"
    ],
    keySubjects: ["Mathematics", "Physics", "Chemistry", "Computer Science"],
    coreSkills: ["Quantitative Reasoning", "Logical Problem Solving", "Mathematical Modelling"],
    estimatedCostNote: "₹0 open NCERT textbooks & DIKSHA resources; coaching is optional, not mandatory.",
    sourceUrl: "https://ncert.nic.in/textbook.php",
    verifiedAt: "2026-12-03",
    verificationStatus: "verified_curriculum_guide",
    expiresAt: null
  },
  {
    id: "kb-c10-bipc-life",
    category: "stream_pathway",
    title: "BiPC / PCB Stream — Medicine, Biotechnology, Allied Health & Life Sciences",
    domain: "healthcare_medicine",
    stages: ["class_10", "intermediate"],
    region: "India",
    summary:
      "Class 11–12 Biology, Physics, and Chemistry pathway leading to MBBS/BDS, Pharmacy, Physiotherapy, Nursing, Clinical Psychology, Agriculture, Genetics, and Environmental Science.",
    prerequisites: [
      "Class 10 Science & Biology curiosity",
      "Observation, scientific documentation, and patient empathy"
    ],
    keySubjects: ["Biology", "Chemistry", "Physics", "Biotechnology", "Psychology"],
    coreSkills: ["Scientific Observation", "Biology Fundamentals", "Empathy", "Lab Ethics"],
    estimatedCostNote: "₹0 NCERT Class 11–12 Biology/Chemistry texts; public medical/science colleges offer subsidised tuition.",
    sourceUrl: "https://www.nmc.org.in/",
    verifiedAt: "2026-12-03",
    verificationStatus: "verified_official_source",
    expiresAt: null
  },
  {
    id: "kb-c10-commerce-fin",
    category: "stream_pathway",
    title: "Commerce (MEC / CEC) — Economics, Accounting, Finance & Business Strategy",
    domain: "commerce_finance",
    stages: ["class_10", "intermediate", "undergraduate"],
    region: "India",
    summary:
      "Accountancy, Economics, Business Studies, and Optional Mathematics pathway unlocking Chartered Accountancy (CA), B.Com, Quantitative Economics, Financial Analysis, Management, and FinTech.",
    prerequisites: [
      "Class 10 basic arithmetic & data interpretation",
      "Interest in how markets, businesses, and money operate"
    ],
    keySubjects: ["Accountancy", "Economics", "Business Studies", "Mathematics", "Statistics"],
    coreSkills: ["Numerical Accuracy", "Financial Literacy", "Spreadsheet Modelling", "Structured Writing"],
    estimatedCostNote: "₹0 NCERT Commerce textbooks & RBI financial education modules.",
    sourceUrl: "https://www.icai.org/",
    verifiedAt: "2026-12-03",
    verificationStatus: "verified_official_source",
    expiresAt: null
  },
  {
    id: "kb-c10-humanities-law-design",
    category: "stream_pathway",
    title: "Humanities, Design & Law Exploration — Policy, Visual Communication & Social Sciences",
    domain: "design_creative",
    stages: ["class_10", "intermediate", "undergraduate"],
    region: "India",
    summary:
      "Interdisciplinary pathway spanning Interaction/Product Design (UCEED/NID), Integrated Law (BA LLB), Public Policy, Journalism, Psychology, and Digital Media.",
    prerequisites: [
      "Strong reading comprehension, visual observation, or civic curiosity",
      "Openness to portfolio or writing-based evaluation"
    ],
    keySubjects: ["Social Studies", "Design", "Political Science", "Economics", "Psychology", "English"],
    coreSkills: ["Visual Storytelling", "Critical Reading", "UX Sketching", "Argumentation"],
    estimatedCostNote: "₹0 open design documentation on D'source (IIT Bombay) & NCERT Humanities texts.",
    sourceUrl: "https://www.dsource.in/",
    verifiedAt: "2026-12-03",
    verificationStatus: "verified_official_source",
    expiresAt: null
  },
  {
    id: "kb-vocational-nsqf",
    category: "career_pathway",
    title: "NSQF Applied Vocational, Digital & Technical Career Tracks",
    domain: "vocational_skilled",
    stages: ["class_10", "intermediate", "undergraduate", "graduate_early_career"],
    region: "India",
    summary:
      "National Skills Qualifications Framework (NSQF) certified tracks in IT support, electronics, healthcare diagnostics, CAD/manufacturing, and digital operations with early employability.",
    prerequisites: ["Class 10 completion (varies by NSQF level)"],
    keySubjects: ["IT Basics", "Electronics", "Practical Trade Skills"],
    coreSkills: ["Digital Literacy", "Hands-on Troubleshooting", "Workplace Safety & Operations"],
    estimatedCostNote: "₹0 free government-certified courses via Skill India Digital Hub.",
    sourceUrl: "https://www.skillindiadigital.gov.in/",
    verifiedAt: "2026-12-03",
    verificationStatus: "verified_official_source",
    expiresAt: null
  },
  {
    id: "kb-ug-applied-ai-data",
    category: "career_pathway",
    title: "Applied AI, Data Systems & Software Engineering",
    domain: "technology",
    stages: ["intermediate", "undergraduate", "final_year", "graduate_early_career"],
    region: "Global / India",
    summary:
      "Design, build, and evaluate reliable software, data pipelines, and machine-learning services grounded in Python/TypeScript, SQL, statistics, and automated testing.",
    prerequisites: [
      "Programming fundamentals (Python or JavaScript/TypeScript)",
      "Linear algebra, probability, and relational databases"
    ],
    keySubjects: ["Computer Science", "Mathematics", "Statistics", "Data Structures"],
    coreSkills: ["Python", "SQL", "Git", "API Design", "Model Evaluation", "Unit Testing"],
    estimatedCostNote: "₹0 open-source toolchain (Python, PostgreSQL/SQLite, Git, Kaggle).",
    sourceUrl: "https://www.aicte-india.org/",
    verifiedAt: "2026-12-03",
    verificationStatus: "verified_official_source",
    expiresAt: null
  },
  {
    id: "kb-ug-law-policy",
    category: "career_pathway",
    title: "Legal Practice, Regulatory Compliance & Public Policy Analysis",
    domain: "law_policy",
    stages: ["intermediate", "undergraduate", "final_year", "graduate_early_career"],
    region: "India",
    summary:
      "Statutory analysis, constitutional & commercial law, regulatory governance, and evidence-based policy evaluation across courts, enterprises, and think tanks.",
    prerequisites: [
      "Recognised LLB / 5-year Integrated Law degree for litigation, or economics/social-science degree for policy tracks"
    ],
    keySubjects: ["Law", "Political Science", "Economics", "History", "Commerce"],
    coreSkills: ["Statutory Interpretation", "Policy Writing", "Research Synthesis", "Ethics"],
    estimatedCostNote: "Public National/State Law Universities & NITI/RBI open policy archives.",
    sourceUrl: "https://www.barcouncilofindia.org/",
    verifiedAt: "2026-12-03",
    verificationStatus: "verified_official_source",
    expiresAt: null
  },
  {
    id: "kb-ug-science-research",
    category: "career_pathway",
    title: "Scientific Research, Quantitative Modelling & Interdisciplinary R&D",
    domain: "science_research",
    stages: ["class_10", "intermediate", "undergraduate", "final_year", "graduate_early_career"],
    region: "India / Global",
    summary:
      "Experimental and computational inquiry across Physics, Chemistry, Biology, Climate Science, and Statistics in academic labs and industrial R&D.",
    prerequisites: ["Strong basic sciences & mathematical reasoning"],
    keySubjects: ["Physics", "Chemistry", "Biology", "Mathematics", "Statistics"],
    coreSkills: ["Experimental Design", "Statistical Analysis", "Scientific Writing", "Python"],
    estimatedCostNote: "Supported by DST INSPIRE, IISER/NISER public fellowships, and open preprints.",
    sourceUrl: "https://online-inspire.gov.in/",
    verifiedAt: "2026-12-03",
    verificationStatus: "verified_official_source",
    expiresAt: null
  },
  {
    id: "kb-ug-business-management",
    category: "career_pathway",
    title: "Business Analytics, Operations & Management Strategy",
    domain: "business_management",
    stages: ["intermediate", "undergraduate", "final_year", "graduate_early_career"],
    region: "India / Global",
    summary:
      "Market analysis, operations management, financial decision-making, and organizational leadership across consulting, retail, manufacturing, and enterprises.",
    prerequisites: [
      "Quantitative literacy, spreadsheet modelling, and structured business communication"
    ],
    keySubjects: ["Business Studies", "Economics", "Commerce", "Accountancy", "Business Statistics"],
    coreSkills: ["Spreadsheet Modelling", "Structured Writing", "Market Analysis", "Financial Literacy"],
    estimatedCostNote: "₹0 SWAYAM / IIMB open management courses and public university curricula.",
    sourceUrl: "https://swayam.gov.in/",
    verifiedAt: "2026-12-03",
    verificationStatus: "verified_official_source",
    expiresAt: null
  },
  {
    id: "kb-ug-healthcare-public-health",
    category: "career_pathway",
    title: "Allied Health Sciences, Clinical Research & Public Health",
    domain: "healthcare_medicine",
    stages: ["intermediate", "undergraduate", "final_year", "graduate_early_career"],
    region: "India / Global",
    summary:
      "Clinical diagnostics, biostatistics, epidemiology, pharmacy, physiotherapy, and community health systems supporting evidence-based healthcare delivery.",
    prerequisites: [
      "Life sciences, biology, chemistry, or quantitative health statistics foundation"
    ],
    keySubjects: ["Biology", "Chemistry", "Public Health", "Biostatistics", "Psychology"],
    coreSkills: ["Scientific Observation", "Biostatistics", "Patient Empathy", "Lab Ethics"],
    estimatedCostNote: "₹0 ICMR/NIE open public health modules and public allied-health institutions.",
    sourceUrl: "https://www.icmr.gov.in/",
    verifiedAt: "2026-12-03",
    verificationStatus: "verified_official_source",
    expiresAt: null
  }
];

export function validateKnowledgeBase(records: KnowledgeRecord[] = VERIFIED_KNOWLEDGE_RECORDS): {
  valid: boolean;
  errors: string[];
  staleRecordIds: string[];
} {
  const errors: string[] = [];
  const staleRecordIds: string[] = [];
  const seenIds = new Set<string>();
  const nowMs = Date.now();
  const STALE_THRESHOLD_MS = 180 * 86_400_000; // 180 days

  for (const rec of records) {
    const parsed = KnowledgeRecordSchema.safeParse(rec);
    if (!parsed.success) {
      errors.push(`Invalid KB record "${rec.id}": ${parsed.error.issues[0]?.message}`);
    }
    if (seenIds.has(rec.id)) {
      errors.push(`Duplicate KB record ID: "${rec.id}".`);
    }
    seenIds.add(rec.id);

    if (!isSafeExternalUrl(rec.sourceUrl)) {
      errors.push(`Unsafe sourceUrl on KB record "${rec.id}": ${rec.sourceUrl}`);
    }

    const verifiedMs = Date.parse(rec.verifiedAt);
    if (Number.isNaN(verifiedMs) || nowMs - verifiedMs > STALE_THRESHOLD_MS) {
      staleRecordIds.push(rec.id);
    }

    if (rec.expiresAt) {
      const expMs = Date.parse(rec.expiresAt);
      if (!Number.isNaN(expMs) && expMs < nowMs) {
        staleRecordIds.push(rec.id);
      }
    }
  }

  return { valid: errors.length === 0, errors, staleRecordIds };
}

export function queryKnowledgeRecords(params: {
  stage?: EducationStage;
  domain?: CareerDomain;
  keywords?: string[];
}): KnowledgeRecord[] {
  const kwLower = (params.keywords ?? []).map((k) => k.toLowerCase().trim()).filter(Boolean);

  return VERIFIED_KNOWLEDGE_RECORDS.filter((rec) => {
    if (params.stage && !rec.stages.includes(params.stage)) return false;
    if (params.domain && rec.domain !== params.domain) return false;
    if (kwLower.length === 0) return true;
    const hay = [
      rec.title,
      rec.summary,
      ...rec.keySubjects,
      ...rec.coreSkills
    ]
      .join(" ")
      .toLowerCase();
    return kwLower.some((kw) => hay.includes(kw));
  });
}
