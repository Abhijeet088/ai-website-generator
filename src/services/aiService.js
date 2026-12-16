const GEMINI_API_KEY = import.meta.env.VITE_GEMINI_API_KEY;
const GEMINI_ENDPOINT =
  'https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent';

const postApiJson = async (url, payload, timeoutMs = 45000) => {
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), timeoutMs);
  try {
    const response = await fetch(url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      signal: controller.signal,
      body: JSON.stringify(payload),
    });
    if (!response.ok) return null;
    return await response.json();
  } catch {
    return null;
  } finally {
    clearTimeout(timeout);
  }
};

const callGeminiText = async (prompt) => {
  if (!GEMINI_API_KEY) return null;

  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 20000);

  try {
    const response = await fetch(`${GEMINI_ENDPOINT}?key=${encodeURIComponent(GEMINI_API_KEY)}`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      signal: controller.signal,
      body: JSON.stringify({
        contents: [{ parts: [{ text: prompt }] }],
      }),
    });

    if (!response.ok) return null;
    const data = await response.json();
    const text = data?.candidates?.[0]?.content?.parts
      ?.map((part) => part.text || '')
      .join('\n')
      .trim();

    return text || null;
  } catch {
    return null;
  } finally {
    clearTimeout(timeout);
  }
};

const capitalizeTopic = (value) => {
  const clean = value.trim();
  if (!clean) return 'Modern Technology';
  return clean.charAt(0).toUpperCase() + clean.slice(1);
};

const buildLocalArticle = (topic, length) => {
  const title = capitalizeTopic(topic);
  const intro = `## ${title}: Key Insights, Practical Impact, and What Comes Next

**${title}** has rapidly moved from a niche discussion into a central priority for modern teams, creators, and decision-makers. Understanding how it works—and where it creates real value—makes it far easier to adopt effective strategies early.`;

  const coreSections = `
### Why ${title} Matters Right Now

Across industries, organizations are looking for faster workflows, clearer decision-making, and more resilient outcomes. ${title} addresses these pressures by turning complex processes into repeatable, measurable practices:

- **Higher Leverage:** Teams spend less time on repetitive setup and more time on high-impact problem solving.
- **Better Consistency:** Clear frameworks reduce avoidable errors and improve quality across projects.
- **Scalable Adoption:** Small pilots can expand into organization-wide capabilities without rebuilding from scratch.

### Core Principles to Get Started

1. **Start with a clear objective:** Define the specific bottleneck or user need ${title} is meant to solve before choosing tools.
2. **Measure early outcomes:** Track baseline metrics—such as turnaround time, error rate, or engagement—so improvements are concrete.
3. **Keep humans in the loop:** Combine automation or structured frameworks with domain judgment to maintain accuracy and trust.`;

  const mediumExpansion = `
### Common Pitfalls and How to Avoid Them

Even promising initiatives around ${title} can stall when execution gets ahead of clarity. Three frequent traps include:

- **Over-engineering on day one:** Trying to automate every edge case before validating the core workflow slows down delivery.
- **Ignoring team onboarding:** Tools and processes only deliver value when people understand how and when to apply them.
- **Neglecting feedback loops:** Without regular reviews, small friction points compound over time.`;

  const longExpansion = `
### Implementation Roadmap (30 / 60 / 90 Days)

- **Days 1–30 (Foundation):** Audit existing workflows related to ${title}, document pain points, and launch a focused pilot with clear success criteria.
- **Days 31–60 (Iteration):** Gather practitioner feedback, refine edge cases, and standardize reusable templates or playbooks.
- **Days 61–90 (Scale):** Expand adoption across adjacent teams, automate routine quality checks, and review ROI against your initial baseline.

### Looking Ahead

As best practices around ${title} mature, the teams that benefit most will not simply be the fastest adopters—they will be the ones that pair thoughtful execution with continuous learning.`;

  const conclusion = `
### Conclusion

Approaching **${title}** deliberately—starting small, measuring real outcomes, and iterating with feedback—turns an abstract trend into a dependable advantage.`;

  const parts = [intro, coreSections];
  if (length >= 1200) parts.push(mediumExpansion);
  if (length >= 1600) parts.push(longExpansion);
  parts.push(conclusion);

  return parts.join('\n');
};

export const generateArticle = async ({ topic, lengthOption }) => {
  const serverResult = await postApiJson('/api/ai/generate-article', {
    topic,
    length: lengthOption.length,
    lengthLabel: lengthOption.text,
  });
  if (serverResult?.content) {
    return { content: serverResult.content, provider: serverResult.provider || 'openai' };
  }

  const prompt = `Write a well-structured, engaging Markdown article about "${topic}". Target length: ${lengthOption.text} (around ${lengthOption.length} words). Include a compelling title, clear subheadings, bullet points, and a concise conclusion.`;
  const geminiText = await callGeminiText(prompt);

  if (geminiText) {
    return { content: geminiText, provider: 'gemini' };
  }

  await new Promise((r) => setTimeout(r, 450));
  return {
    content: buildLocalArticle(topic, lengthOption.length),
    provider: 'local',
  };
};

const buildLocalBlogTitles = (keyword, category) => {
  const topic = capitalizeTopic(keyword);
  return `Here are 10 blog title ideas for **${topic}** in the **${category}** category:

**Actionable & How-To**
1. How to Master ${topic} in ${new Date().getFullYear()}: A Practical Step-by-Step Guide
2. Getting Started with ${topic}: Everything ${category} Teams Need to Know
3. The Complete Playbook for Using ${topic} Without Overcomplicating Your Workflow

**Listicles & Frameworks**
4. 7 Proven ${topic} Strategies That Deliver Measurable Results
5. 5 Common Mistakes People Make with ${topic} (And How to Fix Them)
6. Top 10 Tools and Habits for Succeeding in ${category} with ${topic}

**Deep Dives & Perspectives**
7. Why ${topic} Is Reshaping the Future of ${category}
8. Behind the Scenes: What Actually Works When Applying ${topic}
9. ${topic} Explained Simply: Core Principles, Real Examples, and Next Steps
10. From Beginner to Confident Practitioner: Your ${topic} Roadmap`;
};

export const generateBlogTitles = async ({ keyword, category }) => {
  const serverResult = await postApiJson('/api/ai/generate-blog-titles', {
    keyword,
    category,
  });
  if (serverResult?.content) {
    return { content: serverResult.content, provider: serverResult.provider || 'openai' };
  }

  const prompt = `Generate 10 catchy, SEO-friendly blog title ideas for the keyword "${keyword}" in the "${category}" category. Group them by style (How-To, Listicle, Deep Dive) in clean Markdown.`;
  const geminiText = await callGeminiText(prompt);

  if (geminiText) {
    return { content: geminiText, provider: 'gemini' };
  }

  await new Promise((r) => setTimeout(r, 350));
  return {
    content: buildLocalBlogTitles(keyword, category),
    provider: 'local',
  };
};

const buildLocalResumeReview = ({ fileName, extractedText, pageCount, fileSizeKB }) => {
  const text = extractedText || '';
  const wordCount = text ? text.split(/\s+/).filter(Boolean).length : 0;

  if (!text || wordCount < 15) {
    return `## Resume Review: \`${fileName}\`

**File Metadata:** ${pageCount} page(s) • ${fileSizeKB} KB

> **Note:** Little or no selectable text could be extracted directly in the browser (this commonly happens with scanned/image-based PDFs or specialized font encodings). Below is a structured checklist to verify against your document:

### Key Review Checklist
- **Contact & Links:** Ensure your email, phone number, city/region, LinkedIn, and GitHub/portfolio URLs are clickable and clearly visible at the top.
- **Impact-Driven Bullets:** Start bullets with strong action verbs (*Built, Reduced, Designed, Led*) and include measurable metrics (%, latency, users, revenue).
- **ATS Compatibility:** Use standard headings (*Experience*, *Projects*, *Skills*, *Education*), avoid multi-column tables for critical text, and export with selectable text.
- **Keyword Alignment:** Mirror core technical skills and domain terms from your target job descriptions.
- **Conciseness:** Keep entry/mid-level resumes to 1 page and remove outdated or redundant filler.`;
  }

  const lower = text.toLowerCase();
  const hasEmail = /[a-z0-9._%+-]+@[a-z0-9.-]+\.[a-z]{2,}/i.test(text);
  const hasPhone = /(\+?\d[\d\s\-()]{7,}\d)/.test(text);
  const hasLinks = /(linkedin\.com|github\.com|https?:\/\/)/i.test(text);
  const hasExperience = /(experience|employment|work history|internship)/i.test(lower);
  const hasEducation = /(education|university|college|b\.tech|bachelor|master|degree)/i.test(lower);
  const hasSkills = /(skills|technologies|tech stack|languages|frameworks)/i.test(lower);
  const hasProjects = /(projects|portfolio)/i.test(lower);
  const metricMatches = text.match(/\b\d+(\.\d+)?(%|\+|x|k|m|ms|s)\b/gi) || [];

  let score = 45;
  if (hasEmail) score += 8;
  if (hasPhone) score += 5;
  if (hasLinks) score += 7;
  if (hasExperience) score += 10;
  if (hasEducation) score += 8;
  if (hasSkills) score += 7;
  if (hasProjects) score += 5;
  if (metricMatches.length >= 3) score += 5;
  score = Math.min(96, score);

  const strengths = [];
  const improvements = [];

  if (hasEmail && hasPhone) strengths.push('Clear contact information detected (email and phone).');
  else improvements.push('Make sure both a professional email and phone number are clearly listed in the header.');

  if (hasLinks) strengths.push('Includes external profile/portfolio links (GitHub/LinkedIn/web).');
  else improvements.push('Add clickable GitHub, LinkedIn, or portfolio links so reviewers can verify your work.');

  if (hasExperience && hasEducation && hasSkills) {
    strengths.push('Core ATS sections (Experience, Education, Skills) are present.');
  } else {
    const missing = [
      !hasExperience && 'Experience',
      !hasEducation && 'Education',
      !hasSkills && 'Skills',
    ].filter(Boolean);
    improvements.push(`Add or clearly label missing standard section(s): **${missing.join(', ')}**.`);
  }

  if (hasProjects) strengths.push('Includes a dedicated Projects section.');
  else improvements.push('Consider adding a **Projects** section highlighting 2–3 concrete builds with tech stacks.');

  if (metricMatches.length >= 3) {
    strengths.push(`Strong use of quantified metrics (${metricMatches.length} measurable figures detected).`);
  } else {
    improvements.push('Quantify more achievements with numbers (e.g., *"Reduced load time by 35%"*, *"Served 1,200+ users"*).');
  }

  if (wordCount > 750) {
    improvements.push(`Extracted length is ~${wordCount} words across ${pageCount} page(s); tighten verbose descriptions for quick recruiter skimming.`);
  } else {
    strengths.push(`Concise word count (~${wordCount} words across ${pageCount} page(s)).`);
  }

  return `## Resume Analysis: \`${fileName}\`

**Estimated ATS Readiness Score:** **${score} / 100**  
**Document Stats:** ${pageCount} page(s) • ~${wordCount} words extracted • ${fileSizeKB} KB

### What Is Working Well
${strengths.map((s) => `- ${s}`).join('\n')}

### Recommended Improvements
${improvements.map((imp) => `- ${imp}`).join('\n')}

### Quick Next Steps
1. Tailor the top **Skills** and **Summary** lines to match the exact role you are targeting.
2. Verify every bullet follows **Action Verb + What You Built + Measurable Outcome**.`;
};

export const reviewResume = async ({ fileName, extractedText, pageCount, fileSizeKB }) => {
  if (extractedText && extractedText.trim().length > 30) {
    const serverResult = await postApiJson('/api/ai/review-resume', {
      fileName,
      extractedText,
      pageCount,
    });
    if (serverResult?.content) {
      return { content: serverResult.content, provider: serverResult.provider || 'openai' };
    }

    const prompt = `Review this resume (${fileName}, ${pageCount} pages) and provide:
1. An estimated ATS readiness score out of 100
2. Key strengths
3. Specific, actionable improvements (clarity, impact metrics, structure, keywords)
Format in clean Markdown.

Resume text:
${extractedText.slice(0, 12000)}`;

    const geminiText = await callGeminiText(prompt);
    if (geminiText) {
      return { content: geminiText, provider: 'gemini' };
    }
  }

  await new Promise((r) => setTimeout(r, 450));
  return {
    content: buildLocalResumeReview({ fileName, extractedText, pageCount, fileSizeKB }),
    provider: 'local',
  };
};
