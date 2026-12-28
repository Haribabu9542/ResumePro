-- Seed 12 professional resume templates
INSERT INTO resume_templates (slug, name, category, description, is_premium) VALUES
('modern-professional', 'Modern Professional', 'General', 'Clean layout with blue accent bar and balanced hierarchy.', false),
('classic-corporate', 'Classic Corporate', 'Corporate', 'Traditional serif headings suited for finance, law, and enterprise roles.', false),
('minimalist', 'Minimalist', 'Clean', 'Ultra-clean whitespace-driven single-column layout.', false),
('executive', 'Executive', 'Leadership', 'Bold top banner with executive summary prominence.', true),
('creative-designer', 'Creative Designer', 'Design', 'Distinctive purple accent sidebar for creative portfolios.', true),
('software-developer', 'Software Developer', 'Tech', 'Structured sections highlighting stack, GitHub, and projects.', false),
('fresh-graduate', 'Fresh Graduate', 'Entry Level', 'Education-first layout ideal for students and new grads.', false),
('business-analyst', 'Business Analyst', 'Business', 'Data-driven presentation emphasizing KPIs and impact.', true),
('marketing-professional', 'Marketing Professional', 'Marketing', 'Modern visual rhythm highlighting campaign metrics.', true),
('academic-cv', 'Academic CV', 'Academic', 'Detailed multi-section format for publications and research.', true),
('two-column-modern', 'Two-Column Modern', 'General', 'Compact sidebar for skills, languages, and contact info.', true),
('ats-friendly-simple', 'ATS-Friendly Simple', 'ATS', 'Maximum parser compatibility with pure single-column text flow.', false)
ON CONFLICT (slug) DO NOTHING;

-- Seed subscription plans
INSERT INTO subscription_plans (code, name, price_monthly, currency, max_resumes, features) VALUES
('FREE', 'Free', 0.00, 'USD', 2, '["2 resumes", "3 templates", "Limited AI analyses", "PDF export"]'::jsonb),
('PRO', 'Pro', 12.00, 'USD', 999, '["Unlimited resumes", "All 12 templates", "AI Resume Assistant", "ATS Score Analyzer", "Job Description Matcher", "PDF & DOCX export"]'::jsonb),
('PREMIUM', 'Premium', 24.00, 'USD', 999, '["All Pro features", "Advanced AI optimization", "Multiple resume versions", "Advanced analytics", "Priority support"]'::jsonb)
ON CONFLICT (code) DO NOTHING;
