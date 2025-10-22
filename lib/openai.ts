// ------------------ Type Declarations ------------------
declare const process: {
  env: {
    OPENAI_API_KEY?: string;
    OPENAI_MODEL?: string;
    OPENAI_BASE_URL?: string;
    [key: string]: string | undefined;
  }
}

export type Resource = {
  title: string;
  description: string;
  url: string;
  source?: string;
  type?: string;
  difficulty?: string;
  is_free?: boolean;
  rating?: number;
  tags?: string[];
}

// ------------------ Constants ------------------
const OPENAI_API_KEY = process.env.OPENAI_API_KEY;
const OPENAI_BASE_URL = process.env.OPENAI_BASE_URL || 'https://api.openai.com/v1';

// ------------------ OpenAI Call ------------------
export async function callOpenAI(prompt: string) {
  if (!OPENAI_API_KEY) return { _fallback: true } as any;

  const body: any = {
    model: process.env.OPENAI_MODEL || 'gpt-4o-mini',
    messages: [
      { role: 'system', content:
        'You are StudyFlow, an academic assistant. Output ONLY valid JSON with requested top-level keys. No extra prose.' },
      { role: 'user', content: prompt }
    ],
    response_format: { type: 'json_object' },
    temperature: 0.2,
  }

  const apiUrl = `${OPENAI_BASE_URL.replace(/\/$/, '')}/chat/completions`;

  const res = await fetch(apiUrl, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${OPENAI_API_KEY}` },
    body: JSON.stringify(body),
  });

  if (!res.ok) {
    const text = await res.text().catch(() => '');
    throw new Error(`AI API error (${apiUrl}): ${res.status} ${text}`);
  }

  const data = await res.json();
  const content = data?.choices?.[0]?.message?.content ?? '{}';
  try {
    return JSON.parse(content);
  } catch {
    return { _fallback: true };
  }
}

// ------------------ Subject / Exam Resource Map ------------------
const subjectResourcesMap: Record<string, Resource[]> = {
  // --- Computer Science ---
  dsa: [
    { title: 'TakeUForward', description: 'DSA & competitive programming', url: 'https://www.takeuforward.com/', source: 'TakeUForward', type: 'course', difficulty: 'intermediate', is_free: true, rating: 4.8, tags: ['DSA', 'CP'] },
    { title: 'GeeksforGeeks DSA', description: 'DSA tutorials & problems', url: 'https://www.geeksforgeeks.org/', source: 'GeeksforGeeks', type: 'course', difficulty: 'beginner to advanced', is_free: true, rating: 4.7, tags: ['DSA'] },
  ],
  cn: [
    { title: 'GeeksforGeeks CN', description: 'Computer networks tutorials', url: 'https://www.geeksforgeeks.org/computer-network-tutorials/', source: 'GeeksforGeeks', type: 'course', difficulty: 'intermediate', is_free: true, rating: 4.7, tags: ['Networking'] },
    { title: 'NPTEL CN', description: 'University lectures', url: 'https://nptel.ac.in/', source: 'NPTEL', type: 'course', difficulty: 'intermediate', is_free: true, rating: 4.6, tags: ['Networking'] },
  ],
  os: [
    { title: 'GeeksforGeeks OS', description: 'Operating systems tutorials', url: 'https://www.geeksforgeeks.org/operating-systems/', source: 'GeeksforGeeks', type: 'course', difficulty: 'intermediate', is_free: true, rating: 4.7, tags: ['OS'] },
    { title: 'NPTEL OS', description: 'University OS lectures', url: 'https://nptel.ac.in/', source: 'NPTEL', type: 'course', difficulty: 'intermediate', is_free: true, rating: 4.6, tags: ['OS'] },
  ],
  dbms: [
    { title: 'GeeksforGeeks DBMS', description: 'Database tutorials', url: 'https://www.geeksforgeeks.org/dbms-tutorial/', source: 'GeeksforGeeks', type: 'course', difficulty: 'intermediate', is_free: true, rating: 4.7, tags: ['DBMS'] },
    { title: 'NPTEL DBMS', description: 'University DBMS lectures', url: 'https://nptel.ac.in/', source: 'NPTEL', type: 'course', difficulty: 'intermediate', is_free: true, rating: 4.6, tags: ['DBMS'] },
  ],
  ai: [
    { title: 'DeepLearning.AI', description: 'AI & ML courses', url: 'https://www.deeplearning.ai/', source: 'DeepLearning.AI', type: 'course', difficulty: 'intermediate', is_free: false, rating: 4.8, tags: ['AI', 'ML'] },
  ],
  data_science: [
    { title: 'Kaggle Learn', description: 'Data Science courses', url: 'https://www.kaggle.com/learn', source: 'Kaggle', type: 'course', difficulty: 'beginner to advanced', is_free: true, rating: 4.8, tags: ['Data Science'] },
  ],

  // --- ECE / EEE / ME ---
  control_systems: [
    { title: 'NPTEL Control Systems', description: 'Control Systems lectures', url: 'https://nptel.ac.in/', source: 'NPTEL', type: 'course', difficulty: 'intermediate', is_free: true, rating: 4.7, tags: ['Control Systems', 'EEE'] },
  ],
  thermodynamics: [
    { title: 'MIT OCW Thermodynamics', description: 'Thermodynamics lectures', url: 'https://ocw.mit.edu/', source: 'MIT OCW', type: 'course', difficulty: 'intermediate', is_free: true, rating: 4.7, tags: ['Thermodynamics', 'ME'] },
  ],
  fluid_mechanics: [
    { title: 'NPTEL Fluid Mechanics', description: 'Fluid Mechanics lectures', url: 'https://nptel.ac.in/', source: 'NPTEL', type: 'course', difficulty: 'intermediate', is_free: true, rating: 4.7, tags: ['Fluid Mechanics', 'ME', 'CE'] },
  ],

  // --- Competitive Exams ---
  jee: [
    { title: 'Vedantu JEE', description: 'JEE coaching & practice', url: 'https://www.vedantu.com/jee', source: 'Vedantu', type: 'course', difficulty: 'high', is_free: false, rating: 4.6, tags: ['JEE', 'Physics', 'Chemistry', 'Math'] },
    { title: 'Allen JEE', description: 'JEE coaching', url: 'https://www.allen.ac.in/', source: 'Allen', type: 'course', difficulty: 'high', is_free: false, rating: 4.7, tags: ['JEE'] },
  ],
  neet: [
    { title: 'Aakash NEET', description: 'NEET coaching', url: 'https://www.aakash.ac.in/', source: 'Aakash', type: 'course', difficulty: 'high', is_free: false, rating: 4.6, tags: ['NEET'] },
    { title: 'Allen NEET', description: 'NEET coaching', url: 'https://www.allen.ac.in/', source: 'Allen', type: 'course', difficulty: 'high', is_free: false, rating: 4.7, tags: ['NEET'] },
  ],
  upsc: [
    { title: 'Vision IAS', description: 'UPSC coaching', url: 'https://www.visionias.in/', source: 'Vision IAS', type: 'course', difficulty: 'high', is_free: false, rating: 4.6, tags: ['UPSC'] },
    { title: 'BYJU\'s IAS', description: 'UPSC coaching', url: 'https://byjus.com/ias/', source: 'BYJU\'s', type: 'course', difficulty: 'high', is_free: false, rating: 4.5, tags: ['UPSC'] },
  ],
  ssc: [
    { title: 'Adda247 SSC', description: 'SSC exam preparation', url: 'https://www.adda247.com/ssc/', source: 'Adda247', type: 'course', difficulty: 'medium', is_free: false, rating: 4.4, tags: ['SSC'] },
  ],
  banking: [
    { title: 'Banking Prep', description: 'Bank exams preparation', url: 'https://www.bankersadda.com/', source: 'Bankers Adda', type: 'course', difficulty: 'medium', is_free: false, rating: 4.5, tags: ['Banking'] },
  ],
  cat: [
    { title: 'Handa Ka Funda CAT', description: 'CAT coaching', url: 'https://handakafunda.com/', source: 'Handa Ka Funda', type: 'course', difficulty: 'high', is_free: false, rating: 4.5, tags: ['CAT'] },
  ],

  // --- School ---
  school: [
    { title: 'Khan Academy', description: 'LKG → 12th lessons', url: 'https://www.khanacademy.org/', source: 'Khan Academy', type: 'course', difficulty: 'beginner to intermediate', is_free: true, rating: 4.8, tags: ['school', 'CBSE', 'ICSE'] },
    { title: 'BYJU\'s', description: 'School & competitive exams', url: 'https://byjus.com/', source: 'BYJU\'s', type: 'course', difficulty: 'beginner to intermediate', is_free: false, rating: 4.6, tags: ['school', 'competitive exams'] },
  ],

  // --- General fallback ---
  general: [
    { title: 'Coursera', description: 'University online courses', url: 'https://coursera.org', source: 'Coursera', type: 'course', difficulty: 'intermediate', is_free: false, rating: 4.6, tags: ['MOOC'] },
    { title: 'edX', description: 'University online courses', url: 'https://www.edx.org', source: 'edX', type: 'course', difficulty: 'intermediate', is_free: true, rating: 4.6, tags: ['MOOC'] },
    { title: 'MIT OCW', description: 'University courses', url: 'https://ocw.mit.edu', source: 'MIT OCW', type: 'course', difficulty: 'intermediate', is_free: true, rating: 4.7, tags: ['university', 'open'] },
  ],
}

// ------------------ Topic Detection ------------------
function getTopicCategory(query: string): string {
  query = query.toLowerCase();
  if (/dsa|data structures|algorithms|dynamic programming|trees|graphs/.test(query)) return 'dsa';
  if (/cn|computer networks/.test(query)) return 'cn';
  if (/os|operating system/.test(query)) return 'os';
  if (/dbms|database/.test(query)) return 'dbms';
  if (/ai|artificial intelligence|machine learning/.test(query)) return 'ai';
  if (/data science|analytics/.test(query)) return 'data_science';
  if (/control systems/.test(query)) return 'control_systems';
  if (/thermodynamics/.test(query)) return 'thermodynamics';
  if (/fluid mechanics/.test(query)) return 'fluid_mechanics';
  if (/jee/.test(query)) return 'jee';
  if (/neet/.test(query)) return 'neet';
  if (/upsc|ias/.test(query)) return 'upsc';
  if (/ssc/.test(query)) return 'ssc';
  if (/banking/.test(query)) return 'banking';
  if (/cat/.test(query)) return 'cat';
  if (/school|cbse|icse/.test(query)) return 'school';
  return 'general';
}

// ------------------ AI Resources ------------------
export async function aiResources(query: string, category: string) {
  const topicCategory = getTopicCategory(query);
  const prompt = `Return JSON with keys { "resources": [...], "total_found": number, "search_summary": string }.
Each "resources" item MUST include: title, description, url, source, type, difficulty, is_free, rating (3.5-5), tags[].
Topic: "${query}". Category hint: "${category || 'any'}".
Prioritize credible platforms based on topic: ${topicCategory}. Only return valid URLs.`;

  const json: any = await callOpenAI(prompt);

  if (json?._fallback || !Array.isArray(json?.resources)) {
    return {
      resources: subjectResourcesMap[topicCategory] || subjectResourcesMap['general'],
      total_found: (subjectResourcesMap[topicCategory] || subjectResourcesMap['general']).length,
      search_summary: `fallback ${topicCategory} resources`,
    }
  }

  return json;
}
