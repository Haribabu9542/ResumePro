import { Resume, SectionKey } from "@/types/resume";

const DEFAULT_ORDER: SectionKey[] = [
  "summary", "experience", "education", "skills", "projects", "certifications", "achievements", "languages",
];

function makeSample(
  id: string, title: string, templateId: string, fullName: string, jobTitle: string,
  email: string, city: string, country: string, summary: string,
  company: string, role: string, bullets: string[], tech: string[],
  degree: string, school: string, year: string, skills: string[],
  projectName: string, projectDesc: string, cert: string, issuer: string
): Resume {
  return {
    id, title, templateId,
    updatedAt: "2026-12-20",
    archived: false,
    personal: {
      fullName, jobTitle, email,
      phone: "+91 98400 12345",
      city, country,
      linkedin: `linkedin.com/in/${id}`,
      github: `github.com/${id}`,
      portfolio: `https://${id}.dev`,
    },
    summary,
    experiences: [
      {
        id: `${id}-exp-1`, jobTitle: role, company, employmentType: "Full-time",
        location: `${city}, ${country}`, startDate: "2022-04", endDate: "Present", current: true,
        bullets, technologies: tech,
      },
    ],
    educations: [
      {
        id: `${id}-edu-1`, degree, institution: school, fieldOfStudy: jobTitle,
        graduationYear: year, gpa: "8.7 / 10", coursework: "Data Structures, Systems, Analytics",
      },
    ],
    skills,
    projects: [{ id: `${id}-proj-1`, name: projectName, description: projectDesc, technologies: tech.slice(0, 3), url: `https://github.com/${id}/${projectName.toLowerCase().replace(/\s+/g, "-")}` }],
    certifications: [{ id: `${id}-cert-1`, name: cert, issuer, date: "2025" }],
    achievements: ["Recognized as Top Performer of the Year 2025 for delivering high-impact initiatives."],
    languages: ["English (Fluent)", "Tamil (Native)"],
    sectionOrder: [...DEFAULT_ORDER],
    style: { accentColor: "#2563eb", fontFamily: "sans", spacing: "normal" },
  };
}

export const SAMPLE_RESUMES: Resume[] = [
  makeSample(
    "sample-software-engineer", "Software Engineer", "software-developer",
    "Arjun Krishnan", "Senior Software Engineer", "arjun.krishnan@example.com", "Chennai", "India",
    "Results-driven Software Engineer with 6+ years of experience designing scalable Java Spring Boot microservices and React/Next.js web applications. Proven track record of improving API latency by 42% and automating CI/CD pipelines across cloud-native environments.",
    "CloudScale Systems", "Senior Software Engineer",
    [
      "Architected Spring Boot 3 microservices handling 12M+ daily API requests with 99.98% uptime.",
      "Reduced PostgreSQL query latency by 42% through indexing, query tuning, and Valkey caching.",
      "Led migration of legacy monolith to Docker & Kubernetes, cutting deployment time by 60%."
    ],
    ["Java 21", "Spring Boot", "Next.js", "PostgreSQL", "Docker"],
    "B.E. Computer Science", "Anna University", "2020",
    ["Java 21", "Spring Boot", "TypeScript", "React", "Next.js", "PostgreSQL", "Docker", "Kubernetes", "Redis", "REST APIs"],
    "Distributed Task Scheduler", "Built a fault-tolerant job scheduler using Spring Boot and PostgreSQL supporting 50k concurrent jobs.",
    "AWS Certified Developer", "Amazon Web Services"
  ),
  makeSample(
    "sample-frontend-dev", "Frontend Developer", "modern-professional",
    "Priya Nair", "Senior Frontend Developer", "priya.nair@example.com", "Bengaluru", "India",
    "Creative Frontend Developer specializing in React, Next.js, TypeScript, and accessible design systems. Experienced in improving Core Web Vitals and collaborating with UX teams to ship high-converting SaaS interfaces.",
    "PixelCraft Labs", "Frontend Developer",
    [
      "Built a reusable shadcn/ui component library adopted by 6 product squads, cutting UI dev time by 35%.",
      "Improved Lighthouse performance score from 61 to 96 by optimizing bundle splitting and image loading.",
      "Implemented WCAG AA accessibility standards across 40+ interactive dashboard screens."
    ],
    ["React", "Next.js", "TypeScript", "Tailwind CSS"],
    "B.Tech Information Technology", "VIT University", "2021",
    ["React", "Next.js", "TypeScript", "Tailwind CSS", "Zustand", "Zod", "HTML5", "CSS3", "Jest", "Playwright"],
    "SaaS Design System", "Open-source accessible UI kit built with Tailwind CSS and Radix primitives.",
    "Meta Front-End Developer", "Meta"
  ),
  makeSample(
    "sample-backend-dev", "Backend Developer", "ats-friendly-simple",
    "Karthik Subramanian", "Backend Engineer", "karthik.sub@example.com", "Hyderabad", "India",
    "Backend Engineer focused on high-throughput distributed APIs, relational database optimization, and event-driven systems using Java, Spring Boot, Kafka, and PostgreSQL.",
    "FinCore Technologies", "Backend Developer",
    [
      "Designed idempotent payment processing APIs handling $45M+ in monthly transaction volume.",
      "Implemented OAuth2/JWT security with Keycloak RBAC for 150k+ enterprise users.",
      "Increased automated integration test coverage from 52% to 89% using JUnit 5 and Testcontainers."
    ],
    ["Java", "Spring Security", "PostgreSQL", "Kafka"],
    "B.E. Software Engineering", "PSG College of Technology", "2020",
    ["Java", "Spring Boot", "Spring Security", "PostgreSQL", "Flyway", "Keycloak", "Kafka", "Docker", "Linux", "Maven"],
    "API Gateway Rate Limiter", "Token-bucket distributed rate limiter built with Java and Valkey.",
    "Oracle Certified Java SE 21", "Oracle"
  ),
  makeSample(
    "sample-data-analyst", "Data Analyst", "business-analyst",
    "Meera Sundaram", "Senior Data Analyst", "meera.s@example.com", "Mumbai", "India",
    "Analytical Data Analyst with 5 years of experience transforming complex datasets into executive KPI dashboards and actionable revenue insights using SQL, Python, and Power BI.",
    "InsightIQ Analytics", "Data Analyst",
    [
      "Built automated SQL & Python ETL pipelines reducing weekly reporting effort by 18 hours.",
      "Identified customer churn drivers that helped retention teams reduce monthly churn by 14%.",
      "Created 12 executive Power BI dashboards tracking $20M ARR across 4 regions."
    ],
    ["SQL", "Python", "Power BI", "Excel"],
    "B.Sc. Statistics", "Loyola College", "2020",
    ["SQL", "Python", "Pandas", "Power BI", "Tableau", "Excel", "A/B Testing", "Statistics", "Data Visualization"],
    "Churn Prediction Model", "Logistic regression model predicting SaaS churn risk with 86% AUC.",
    "Google Data Analytics", "Google"
  ),
  makeSample(
    "sample-project-manager", "Project Manager", "executive",
    "Vikram Menon", "IT Project Manager", "vikram.menon@example.com", "Pune", "India",
    "PMP-certified Project Manager with 8+ years leading cross-functional Agile engineering teams to deliver enterprise SaaS programs on time and under budget.",
    "GlobalTech Delivery", "Project Manager",
    [
      "Delivered a $2.4M ERP modernization program 3 weeks ahead of schedule with 98% stakeholder satisfaction.",
      "Facilitated Scrum ceremonies across 4 squads (32 engineers), improving sprint velocity by 28%.",
      "Managed vendor SLAs, risk registers, and executive steering committee reporting."
    ],
    ["Jira", "Agile", "Scrum", "MS Project"],
    "MBA Operations", "IIM Indore", "2018",
    ["Project Management", "Agile", "Scrum", "Risk Management", "Budgeting", "Stakeholder Management", "Jira", "Confluence"],
    "Portfolio Health Tracker", "Automated RAG status dashboard for 14 concurrent IT initiatives.",
    "PMP Certified", "PMI"
  ),
  makeSample(
    "sample-business-analyst", "Business Analyst", "business-analyst",
    "Ananya Rao", "Lead Business Analyst", "ananya.rao@example.com", "Bengaluru", "India",
    "Detail-oriented Business Analyst bridging business stakeholders and engineering teams through clear BRDs, process mapping, user stories, and data-backed prioritization.",
    "Apex Consulting", "Business Analyst",
    [
      "Authored 60+ user stories and acceptance criteria accelerating development turnaround by 25%.",
      "Mapped end-to-end order-to-cash workflow identifying $320K in annual operational savings.",
      "Led UAT workshops with 40+ business users achieving zero critical post-launch defects."
    ],
    ["SQL", "BPMN", "Jira", "Tableau"],
    "B.Com & MBA Finance", "Christ University", "2019",
    ["Requirements Gathering", "BRD/FRD", "User Stories", "SQL", "Process Mapping", "UAT", "Jira", "Stakeholder Communication"],
    "Self-Service Onboarding Spec", "Redesigned customer onboarding requirements cutting setup time from 5 days to 1 day.",
    "CBAP Certified", "IIBA"
  ),
  makeSample(
    "sample-digital-marketing", "Digital Marketing Executive", "marketing-professional",
    "Divya Sharma", "Digital Marketing Lead", "divya.sharma@example.com", "Delhi", "India",
    "Performance-focused Digital Marketing Executive with 4+ years driving organic growth, paid acquisition ROI, and content funnels for B2B SaaS brands.",
    "GrowthWave Media", "Digital Marketing Executive",
    [
      "Scaled organic search traffic by 185% YoY through technical SEO and pillar content strategy.",
      "Managed $150K quarterly Google & LinkedIn Ads budget achieving a 3.4x ROAS.",
      "Increased email newsletter CTR from 2.1% to 5.8% through A/B tested segmentation."
    ],
    ["Google Analytics 4", "SEO", "Google Ads", "HubSpot"],
    "B.A. Mass Communication", "Delhi University", "2021",
    ["SEO", "SEM", "Google Ads", "GA4", "HubSpot", "Content Marketing", "Email Marketing", "Conversion Rate Optimization"],
    "B2B Lead Funnel Overhaul", "Built gated content funnel generating 1,400+ MQLs in Q3.",
    "Google Ads Search Certification", "Google"
  ),
  makeSample(
    "sample-ui-ux", "UI/UX Designer", "creative-designer",
    "Rohan Verma", "Senior UI/UX Designer", "rohan.verma@example.com", "Mumbai", "India",
    "Human-centered UI/UX Designer crafting intuitive web and mobile experiences grounded in user research, wireframing, interactive prototyping, and scalable design systems.",
    "StudioNova", "UI/UX Designer",
    [
      "Redesigned core checkout flow, lifting mobile conversion rate by 22% across 500K monthly users.",
      "Conducted 30+ moderated usability tests translating findings into prioritized Figma prototypes.",
      "Built multi-brand Figma variable token system synchronized with engineering CSS tokens."
    ],
    ["Figma", "Prototyping", "Design Systems", "User Research"],
    "B.Des Interaction Design", "NID Ahmedabad", "2020",
    ["Figma", "Wireframing", "Prototyping", "User Research", "Usability Testing", "Design Systems", "Accessibility", "Information Architecture"],
    "HealthTrack Mobile App", "End-to-end UX case study for a patient medication reminder app.",
    "NN/g UX Certification", "Nielsen Norman Group"
  ),
  makeSample(
    "sample-hr-manager", "HR Manager", "classic-corporate",
    "Kavitha Iyer", "HR Manager", "kavitha.iyer@example.com", "Chennai", "India",
    "Strategic HR Manager with 7+ years driving talent acquisition, employee engagement, performance frameworks, and HR compliance across fast-growing technology teams.",
    "PeopleFirst Corp", "HR Manager",
    [
      "Reduced average time-to-hire from 48 days to 26 days by streamlining technical interview loops.",
      "Launched structured onboarding program raising 90-day new-hire retention from 82% to 95%.",
      "Administered annual performance reviews and compensation benchmarking for 280+ employees."
    ],
    ["Workday", "BambooHR", "Talent Acquisition", "Employee Relations"],
    "MBA Human Resources", "XLRI Jamshedpur", "2019",
    ["Talent Acquisition", "Onboarding", "Employee Engagement", "Performance Management", "Labor Compliance", "HRIS", "Workday"],
    "Culture Pulse Framework", "Quarterly employee feedback loop improving eNPS by 19 points.",
    "SHRM-CP", "SHRM"
  ),
  makeSample(
    "sample-fresh-graduate", "Fresh Graduate", "fresh-graduate",
    "Siddharth Patel", "Graduate Software Trainee", "siddharth.p@example.com", "Ahmedabad", "India",
    "Motivated Computer Science graduate with strong foundations in Java, Python, React, and SQL. Passionate about building reliable software and eager to contribute to an engineering team.",
    "TechStart Solutions", "Software Engineering Intern",
    [
      "Developed RESTful CRUD endpoints in Spring Boot for an internal inventory dashboard.",
      "Built responsive React forms with Zod validation, reducing invalid submissions by 40%.",
      "Collaborated with 4 engineers using Git, pull requests, and weekly Agile standups."
    ],
    ["Java", "Python", "React", "SQL"],
    "B.Tech Computer Science", "NIRMA University", "2026",
    ["Java", "Python", "JavaScript", "React", "HTML/CSS", "SQL", "Git", "Data Structures", "Problem Solving"],
    "Campus Placement Portal", "Full-stack portal built with Next.js and PostgreSQL serving 1,200+ students.",
    "Oracle Foundations Associate", "Oracle"
  ),
];
