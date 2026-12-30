const RESUME_PROJECT_MAP: Record<string, string> = {
  'bestcem-ai-interviewer': '/resume/projects/bestcem-ai.html',
  'pmos-ai-workspace': '/resume/projects/pmos.html',
  'daily-report-workbench': '/resume/projects/daily-report.html',
  'lizhi-quiz': '/resume/projects/lizhi-quiz.html',
  'ccnu-xiaoya-ai': '/resume/projects/xiaoya-ai.html',
  'wifi-fingerprint-location': '/resume/projects/wifi-location.html',
  'zhijianghui-public-class': '/resume/projects/edu-digital.html',
  'wuhan-air-classroom': '/resume/projects/edu-digital.html',
  'feishu-agent-bridge': '/resume/projects/feishu-agent.html',
  'persona-sync-skill': '/resume/projects/persona-sync.html',
  'personality-test-lab': '/resume/projects/personality-lab.html',
  'yili-jiugong': '/resume/projects/yili-jiugong.html',
  'cursor-agent-workspace': '/resume/projects/agent-lab.html',
};

// Always keep main-site navigation inside the Astro galleryShell SPA (preserving ambient audio & dark mode)
export function getPortfolioHref(id: string): string {
  return `/portfolio/${id}`;
}

// Optional secondary deep-link to the verifiable bilingual /resume archive
export function getResumeProjectHref(id: string): string | null {
  return RESUME_PROJECT_MAP[id] || null;
}
