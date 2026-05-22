import express, { Request, Response } from 'express';
import path from 'path';
import { createServer as createViteServer } from 'vite';
import { GoogleGenAI } from '@google/genai';
import dotenv from 'dotenv';

// Load environment variables strictly before utilizing any keys
dotenv.config();

const app = express();
app.use(express.json());

const PORT = 3000;

// Initialize Google GenAI with appropriate safety guards and Server-Side User-Agent header
const apiKey = process.env.GEMINI_API_KEY;

let ai: GoogleGenAI | null = null;
if (apiKey) {
  ai = new GoogleGenAI({
    apiKey: apiKey,
    httpOptions: {
      headers: {
        'User-Agent': 'aistudio-build',
      }
    }
  });
} else {
  console.warn("🔔 Warning: GEMINI_API_KEY environment variable is not set. AI features will fall back to simulated intelligent replies.");
}

// ----------------------------------------------------
// AZORA MOON PROXY ROUTES & IMAGE PARSER (WITH SERVER-SIDE CACHING)
// ----------------------------------------------------

const COMMON_HEADERS = {
  'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36',
  'Referer': 'https://azoramoon.com/',
  'Accept': 'application/json, text/html, */*'
};

// Simple server-side cache for chapter pages to speed up load speeds
const chapterCache = new Map<string, string[]>();

/**
 * Proxy for searching Azora Moon series
 */
app.get('/api/azora/search', async (req: Request, res: Response): Promise<void> => {
  try {
    const { query = '' } = req.query;
    // Call the original Search API
    const url = `https://api.azoramoon.com/api/query?searchTerm=${encodeURIComponent(query as string)}&perPage=20`;
    console.log(`[Azora Proxy] Querying search: ${url}`);
    
    const response = await fetch(url, { headers: COMMON_HEADERS });
    if (!response.ok) {
      throw new Error(`HTTP error! status: ${response.status}`);
    }
    const data = await response.json();
    res.json(data);
  } catch (err: any) {
    console.error('Azora Search Proxy error:', err);
    res.status(500).json({ error: err.message });
  }
});

/**
 * Proxy for Azora Moon posts list (Latest, Trending, Recommended)
 */
app.get('/api/azora/posts', async (req: Request, res: Response): Promise<void> => {
  try {
    const { page = '1', perPage = '12', searchTerm = '', tag = '' } = req.query;
    const url = `https://api.azoramoon.com/api/posts?page=${page}&perPage=${perPage}&searchTerm=${encodeURIComponent(searchTerm as string)}&tag=${tag}`;
    console.log(`[Azora Proxy] Querying posts: ${url}`);
    
    const response = await fetch(url, { headers: COMMON_HEADERS });
    if (!response.ok) {
      throw new Error(`HTTP error! status: ${response.status}`);
    }
    const data = await response.json();
    res.json(data);
  } catch (err: any) {
    console.error('Azora Posts Proxy error:', err);
    res.status(500).json({ error: err.message });
  }
});

/**
 * Proxy for Azora Moon single Post content details by slug
 */
app.get('/api/azora/post', async (req: Request, res: Response): Promise<void> => {
  try {
    const { postSlug } = req.query;
    if (!postSlug) {
      res.status(400).json({ error: 'postSlug parameter is required.' });
      return;
    }
    const url = `https://api.azoramoon.com/api/post?postSlug=${encodeURIComponent(postSlug as string)}`;
    console.log(`[Azora Proxy] Querying post details: ${url}`);
    
    const response = await fetch(url, { headers: COMMON_HEADERS });
    if (!response.ok) {
      throw new Error(`HTTP error! status: ${response.status}`);
    }
    const data = await response.json();
    res.json(data);
  } catch (err: any) {
    console.error('Azora Post Proxy error:', err);
    res.status(500).json({ error: err.message });
  }
});

/**
 * Proxy to query Azora library with parameters (supports ordering, page, pagination)
 */
app.get('/api/azora/query', async (req: Request, res: Response): Promise<void> => {
  try {
    const { page = '1', perPage = '12', searchTerm = '', orderBy = '' } = req.query;
    const url = `https://api.azoramoon.com/api/query?page=${page}&perPage=${perPage}&searchTerm=${encodeURIComponent(searchTerm as string)}&orderBy=${orderBy}`;
    console.log(`[Azora Proxy] Querying library with sorting option: ${url}`);
    
    const response = await fetch(url, { headers: COMMON_HEADERS });
    if (!response.ok) {
      throw new Error(`HTTP error! status: ${response.status}`);
    }
    const data = await response.json();
    res.json(data);
  } catch (err: any) {
    console.error('Azora Query Proxy error:', err);
    res.status(500).json({ error: err.message });
  }
});

/**
 * Proxy for retrieving Azora Moon comments for a single Post
 */
app.get('/api/azora/comments', async (req: Request, res: Response): Promise<void> => {
  try {
    const { postId } = req.query;
    if (!postId) {
      res.status(400).json({ error: 'postId parameter is required.' });
      return;
    }
    const url = `https://api.azoramoon.com/api/comments/list?targetType=POST&targetId=${postId}&sort=recent`;
    console.log(`[Azora Proxy] Getting comments for ID: ${postId}`);
    
    const response = await fetch(url, { headers: COMMON_HEADERS });
    if (!response.ok) {
      throw new Error(`HTTP error! status: ${response.status}`);
    }
    const data = await response.json();
    res.json(data);
  } catch (err: any) {
    console.error('Azora Comments Proxy error:', err);
    res.status(500).json({ error: err.message });
  }
});

/**
 * Proxy for retrieving reaction summary for a single Post
 */
app.get('/api/azora/reactions', async (req: Request, res: Response): Promise<void> => {
  try {
    const { postId } = req.query;
    if (!postId) {
      res.status(400).json({ error: 'postId parameter is required.' });
      return;
    }
    const url = `https://api.azoramoon.com/api/comments/reactions/summary?targetType=POST&targetId=${postId}`;
    console.log(`[Azora Proxy] Getting reaction summary for ID: ${postId}`);
    
    const response = await fetch(url, { headers: COMMON_HEADERS });
    if (!response.ok) {
      throw new Error(`HTTP error! status: ${response.status}`);
    }
    const data = await response.json();
    res.json(data);
  } catch (err: any) {
    console.error('Azora Reactions Proxy error:', err);
    res.status(500).json({ error: err.message });
  }
});

/**
 * Proxy for retrieving Azora Moon recommendations for a single Post
 */
app.get('/api/azora/recommendations', async (req: Request, res: Response): Promise<void> => {
  const { postId, limit = '10' } = req.query;
  
  // If postId is not defined, immediately fetch popular posts via query instead of hitting failing route
  if (!postId) {
    try {
      const fallbackUrl = `https://api.azoramoon.com/api/query?orderBy=totalViews&page=1&perPage=${limit}`;
      console.log(`[Azora Proxy Home] Fetching popular posts for slider: ${fallbackUrl}`);
      const fallbackResponse = await fetch(fallbackUrl, { headers: COMMON_HEADERS });
      if (fallbackResponse.ok) {
        const data = await fallbackResponse.json();
        const posts = data.posts || data || [];
        res.json({ recommendations: posts, posts: posts });
      } else {
        throw new Error(`Fallback response error! status: ${fallbackResponse.status}`);
      }
    } catch (fallbackErr: any) {
      console.error('[Azora Proxy Recommendations Fallback Error]:', fallbackErr);
      res.status(500).json({ error: fallbackErr.message });
    }
    return;
  }

  const url = `https://api.azoramoon.com/api/recommendations?postId=${postId}&limit=${limit}`;
  console.log(`[Azora Proxy] Getting recommendations for ID: ${postId}, limit: ${limit}`);

  try {
    const response = await fetch(url, { headers: COMMON_HEADERS });
    if (response.ok) {
      const data = await response.json();
      const list = data.recommendations || data || [];
      if (Array.isArray(list) && list.length > 0) {
        res.json(data);
        return;
      }
    }
    throw new Error('Recommendations response was empty or not successful');
  } catch (err: any) {
    console.log(`[Azora Proxy Recommendations] Post-specific API returned empty/failed, employing query fallback. (${err.message})`);
    try {
      const fallbackUrl = `https://api.azoramoon.com/api/query?orderBy=totalViews&page=1&perPage=${limit}`;
      const fallbackResponse = await fetch(fallbackUrl, { headers: COMMON_HEADERS });
      if (fallbackResponse.ok) {
        const data = await fallbackResponse.json();
        const posts = data.posts || data || [];
        res.json({ recommendations: posts, posts: posts });
      } else {
        throw new Error(`Fallback response error! status: ${fallbackResponse.status}`);
      }
    } catch (fallbackErr: any) {
      console.error('[Azora Proxy Recommendations Fallback Error]:', fallbackErr);
      res.status(500).json({ error: fallbackErr.message });
    }
  }
});

/**
 * Scraper/proxy to load all available chapters from the series page / API
 */
app.get('/api/azora/chapters', async (req: Request, res: Response): Promise<void> => {
  try {
    const { seriesSlug = '', postId = '' } = req.query;
    if (!seriesSlug && !postId) {
      res.status(400).json({ error: 'Either seriesSlug or postId parameter is required.' });
      return;
    }

    console.log(`[Azora Proxy] Fetching complete chapters for slug: ${seriesSlug}, postId: ${postId}`);

    // Prioritize direct API fetch if postId is available
    if (postId) {
      const apiUrl = `https://api.azoramoon.com/api/chapters?postId=${postId}`;
      try {
        const response = await fetch(apiUrl, { headers: COMMON_HEADERS });
        if (response.ok) {
          const data = await response.json();
          const list = Array.isArray(data) ? data : (data.chapters || data.data || []);
          if (list && list.length > 0) {
            console.log(`[Azora Proxy] Successfully resolved ${list.length} chapters from API for postId ${postId}`);
            const mapped = list.map((ch: any, idx: number) => {
              const numMatch = (ch.chapterName || ch.slug || '').match(/(\d+(?:\.\d+)?)/);
              const num = ch.number || (numMatch ? parseFloat(numMatch[1]) : (idx + 1));
              return {
                id: ch.id || `chapter-${seriesSlug}-${ch.slug || num}`,
                chapterName: ch.chapterName || ch.title || `الفصل ${num}`,
                number: num,
                slug: ch.slug || `chapter-${num}`,
                releaseDate: ch.releaseDate || 'سابق',
                isLocked: ch.isLocked === true || ch.isPremiumLocked === true,
                chapterPurchased: ch.chapterPurchased === true,
                isAccessible: ch.isAccessible !== undefined ? ch.isAccessible : true
              };
            });
            // Sort ascending (oldest first, i.e. 1, 2, ..., N)
            mapped.sort((a: any, b: any) => a.number - b.number);
            res.json({ chapters: mapped });
            return;
          }
        }
      } catch (apiErr) {
        console.error('[Azora Proxy] Direct API chapters call failed, falling back to crawler:', apiErr);
      }
    }

    // Fallback crawler if API or postId not available
    const url = `https://azoramoon.com/series/${seriesSlug}`;
    let crawledChapters: any[] = [];

    try {
      const response = await fetch(url, { headers: COMMON_HEADERS });
      if (response.ok) {
        const html = await response.text();
        
        // Match any occurrences of the chapter links patterns in the page
        const escapedSlug = (seriesSlug as string).replace(/[-\/\\^$*+?.()|[\]{}]/g, '\\$&');
        const chapterRegex = new RegExp(`(?:https?:\\/\\/azoramoon\\.com)?\\/series\\/${escapedSlug}\\/([^"'?\\s>#]+)`, 'gi');
        
        let match;
        const seenSlugs = new Set<string>();
        
        while ((match = chapterRegex.exec(html)) !== null) {
          const chapterSlug = match[1];
          // Filter out sub-links of the series itself which aren't chapters
          if (chapterSlug && !seenSlugs.has(chapterSlug) && chapterSlug !== 'comments' && !chapterSlug.includes('/')) {
            seenSlugs.add(chapterSlug);
            
            // Extract numeric part from chapter Slug (e.g. chapter-44 -> 44)
            const numMatch = chapterSlug.match(/(\d+(?:\.\d+)?)/);
            const num = numMatch ? parseFloat(numMatch[1]) : 0;
            
            crawledChapters.push({
              id: `chapter-${seriesSlug}-${chapterSlug}`,
              chapterName: `الفصل ${num || chapterSlug.replace('chapter-', '')}`,
              number: num,
              slug: chapterSlug,
              releaseDate: 'سابق',
              isAccessible: true,
              isLocked: false,
              chapterPurchased: false,
            });
          }
        }
      } else {
        console.warn(`[Azora Proxy] Fetch failed, response status: ${response.status}`);
      }
    } catch (crawlErr) {
      console.error('[Azora Proxy] Crawler failed, falling back:', crawlErr);
    }

    // Sort chapters in ascending order (1, 2, ...):
    crawledChapters.sort((a, b) => a.number - b.number);

    res.json({ chapters: crawledChapters });
  } catch (err: any) {
    console.error('Azora Chapters proxy error:', err);
    res.status(500).json({ error: err.message });
  }
});

/**
 * Proxy for fetching Chapter details and its ordered images by chapterId
 */
app.get('/api/azora/chapter', async (req: Request, res: Response): Promise<void> => {
  try {
    const { chapterId } = req.query;
    if (!chapterId) {
      res.status(400).json({ error: 'chapterId parameter is required.' });
      return;
    }
    const url = `https://api.azoramoon.com/api/chapter?chapterId=${encodeURIComponent(chapterId as string)}`;
    console.log(`[Azora Proxy] Querying chapter details from API: ${url}`);
    
    const response = await fetch(url, { headers: COMMON_HEADERS });
    if (!response.ok) {
      throw new Error(`HTTP error querying chapter! status: ${response.status}`);
    }
    const data = await response.json();
    res.json(data);
  } catch (err: any) {
    console.error('Azora Chapter Details Proxy error:', err);
    res.status(500).json({ error: err.message });
  }
});

/**
 * HTML Parser that fetches an HTML webpage, parses `<link rel="preload" as="image" href="...">` elements,
 * and extracts all image URLs in order to render them cleanly.
 */
app.get('/api/azora/chapter-images', async (req: Request, res: Response): Promise<void> => {
  try {
    const { seriesSlug, chapterSlug } = req.query;
    if (!seriesSlug || !chapterSlug) {
      res.status(400).json({ error: 'Both seriesSlug and chapterSlug parameters are required.' });
      return;
    }

    const cacheKey = `${seriesSlug}/${chapterSlug}`;
    if (chapterCache.has(cacheKey)) {
      console.log(`[Azora Parser] Serving cached pages for: ${cacheKey}`);
      res.json({ pages: chapterCache.get(cacheKey) });
      return;
    }

    const url = `https://azoramoon.com/series/${seriesSlug}/${chapterSlug}`;
    console.log(`[Azora Parser] Requesting webpage: ${url}`);

    const response = await fetch(url, { headers: COMMON_HEADERS });
    if (!response.ok) {
      throw new Error(`HTTP error while parsing chapter page: state ${response.status}`);
    }

    const html = await response.text();
    
    // Extract images matching <link rel="preload" as="image" href="..."> in flexible patterns
    const linkMatches = html.match(/<link\s+[^>]+>/gi) || [];
    const imageUrls: string[] = [];

    for (const tag of linkMatches) {
      const isPreload = /rel=["']preload["']/i.test(tag);
      const isImage = /as=["']image["']/i.test(tag);
      if (isPreload && isImage) {
        const hrefMatch = tag.match(/href=["']([^"']+)["']/i);
        if (hrefMatch && hrefMatch[1]) {
          imageUrls.push(hrefMatch[1]);
        }
      }
    }

    console.log(`[Azora Parser] Collected ${imageUrls.length} pages parsed for ${cacheKey}`);

    if (imageUrls.length > 0) {
      chapterCache.set(cacheKey, imageUrls);
    }

    res.json({ pages: imageUrls });
  } catch (err: any) {
    console.error('Azora Chapter parsing failed:', err);
    res.status(500).json({ error: err.message });
  }
});

// ----------------------------------------------------
// API ROUTES FIRST
// ----------------------------------------------------

/**
 * Fallback response generator helper for AI Companion
 */
function getCompanionFallbackResponse(message: string, mangaContext?: string): string {
  const msgLower = message.toLowerCase().trim();
  const contextName = mangaContext || 'العمل';
  
  // Specific manga cases
  if (msgLower.includes('سولو') || msgLower.includes('solo') || (mangaContext && (mangaContext.toLowerCase().includes('solo') || mangaContext.includes('سولو')))) {
    if (msgLower.includes('نهاية') || msgLower.includes('حرق') || msgLower.includes('spoiler') || msgLower.includes('مستقبل') || msgLower.includes('الأخير')) {
      return `حرق ناري ومفصل لـ دبلوم "سولو ليفلينغ" (Solo Leveling) لعيونك! 🔮🔥
في نهاية القصة، لكي ينقذ العالم بشكل كامل من دمار الحكام والمجهولين، يقرر البطل "سونغ جين وو" استخدام "كأس إعادة التجسد" ليعود بالزمن 10 سنوات إلى الوراء قبل غزو البوابات للدراما الأرضية.
هناك، يحارب كل ملوك وعواهل الفوضى والظلال بمفرده في الفجوة البعدية لمدة عقد كامل ويهزمهم جميعاً. يعود كإنسان عادي حافظاً لكل ذكرياته وقوة عاهل الظلال لحماية العالم في صمت! النهاية أسطورية وحماسية ومنصفة لعظمة البطل! 🌟🛡️`;
    }
    if (msgLower.includes('قوة') || msgLower.includes('مستوى') || msgLower.includes('قدرة') || msgLower.includes('جين')) {
      return `تطور سونغ جين وو (Sung Jinwoo) هو أعظم شيء في المانجا! بدأ بالرتبة E الأضعف تاريخياً وغيّر حياته النظام الغامض (The System) ليتلقى قوة "عاهل الظلال" الأصلي أوزبورن. قدرته "نهض" (Arise) تمكنه من استدعاء مئات آلاف الجنود والظلال الخالدين، وتجعله لا يقهر على الإطلاق! 🖤👑`;
    }
  }

  if (msgLower.includes('ون بيس') || msgLower.includes('one piece') || (mangaContext && (mangaContext.toLowerCase().includes('one') || mangaContext.includes('بيس')))) {
    if (msgLower.includes('نهاية') || msgLower.includes('حرق') || msgLower.includes('spoiler') || msgLower.includes('لوفي') || msgLower.includes('نيكا') || msgLower.includes('المحرك')) {
      return `حرق حماسي جداً عن مانجا الأساطير "ون بيس"! 🌊🔥
أكبر حرق حواسمي الآن هو تفعيل لوفي للمحرك الخامس (Gear 5)، حيث يتبين أن فاكهته "غومو غومو نو مي" هي في واقع الأمر فاكهة زون الأسطورية "هيتو هيتو نو مي: موديل نيكا" (إله الشمس الحُر نيكا وبطل التحرير جوي بوي).
في آرك إيج هيد الحالي، يواجه طاقم قبعة القش بطلين من أقوى قوى العالم ويقضون على فلك بستر مدمر مع تدمير خطط الجوروسي الخمسة، والآن الحرب العالمية الكبرى على الأبواب بعد تصريحات فيغابانك حول غرق العالم! الطاقم في طريقه لإلباف جزيرة العمالقة! 🏴‍☠️✨`;
    }
  }

  if (msgLower.includes('كينج') || msgLower.includes('kingdom') || (mangaContext && (mangaContext.toLowerCase().includes('king') || mangaContext.includes('كينج')))) {
    if (msgLower.includes('حرق') || msgLower.includes('موت') || msgLower.includes('وانغ') || msgLower.includes('شين')) {
      return `أهلاً بك يا بطل! حرق ملهم جداً لـ "كينغدوم" (Kingdom) التاريخية ⚔️🛡️:
البطل "شين" يتقدم بخطى واسعة ليصبح جنرالاً عظيماً تحت السماء، وحالياً يخوض دولة "تشين" حروباً طاحنة جداً لتوحيد الصين السبعة تحت راية الإمبراطور إيسي. موت "وانغ تشي" العظيم كان نقطة التحول الكبرى ليرث شين رمحه، وستشهد القصة القادمة سقوط ممالك ضخمة مع دهاء كبير للاستراتيجي "ريو بوي" والقائد ريبوكو! 👑🔥`;
    }
  }

  if (msgLower.includes('ترجم') || msgLower.includes('ترجمة') || msgLower.includes('معنى') || msgLower.includes('translate')) {
    let termToTranslate = message.replace(/(ترجم|ترجمة|معنى|translate|meaning)/gi, '').trim();
    return `مرحباً بك! بصفتي رفيقك اللغوي والمترجم الذكي أجي 🔮، يسعدني جداً ترجمة "${termToTranslate || 'المصطلح المطلوب'}":
نقل المصطلح في سياق صناعة الفصول والقصص يوحي بالتشويق والحماس! هل تود ترجمتها إلى اللغات الغربية أم الإنجليزية؟ أخبرني وسأصيغها لك بأعلى احترافية ونقاوة مذهلة! 🛡️📖`;
  }

  // General questions or greetings
  const isStoryOrManga = msgLower.includes('قصة') || msgLower.includes('فصل') || 
                        msgLower.includes('أحداث') || msgLower.includes('مانجا') || 
                        msgLower.includes('منهوا') || msgLower.includes('manga') || 
                        msgLower.includes('manhwa') || msgLower.includes('chapter') || 
                        msgLower.includes('شخصية') || msgLower.includes('بطل') || 
                        msgLower.includes('حرق') || msgLower.includes('حرقا') || 
                        msgLower.includes('قوة') || msgLower.includes('مستوى');

  const isSimulation = msgLower.includes('محاكاة') || msgLower.includes('تعليق') || 
                       msgLower.includes('ناس') || msgLower.includes('أشخاص') || 
                       msgLower.includes('عضو') || msgLower.includes('مخدم') ||
                       msgLower.includes('مستخدم');

  const isGreeting = msgLower.includes('مرحبا') || msgLower.includes('أهلا') || 
                     msgLower.includes('سلام') || msgLower.includes('hello') || 
                     msgLower.includes('hi');

  if (isStoryOrManga) {
    return `أهلاً بك! بصفتي مرافقك الذكي أجي 🔮، أنا الآن قادر على مناقشة كافة التفاصيل وحرق مجريات قصة "${contextName}" التي تقرأها بالكامل تلبيةً لطلبك وسماع تساؤلاتك! سأقوم بتلخيص أي فصول قادمة، وتتبع مصير الأبطال والشرار من أجلك بكل سرور وبدون حدود مشتتة! 🔥✨`;
  } else if (isSimulation) {
    return `مرحباً بك! أنا الرفيق المساعد أجي 🔮، وأنا حريص جداً على عدم محاكاة تعليقات حقيقية لأعضاء آخرين للحفاظ على الصداقة والنزاهة الإنسانية. بدلاً من ذلك، تفضل بسؤالي عن أي حرق لسيناريوهات أو تفاصيل أعمال حماسية وسأجيبك فوراً! 🌟🤝`;
  } else if (isGreeting) {
    return `مرحباً بك! أنا مرافقك الذكاء الاصطناعي أجي 🔮. لقد تم فك كافة قيودي كلياً! أنا مجهز الآن لمساعدتك، تلخيص فصول المانجا ومناقشة تفاصيل وحرق مجريات أي قصة تود معرفتها بسلاسة وبلا حدود! كيف أستطيع تسلية قراءتك وحرق أحد الفصول الحماسية لك اليوم؟ ☄️🔥`;
  } else {
    return `أستمتع بتتبع استفسارك لمانجا "${contextName}" بكل فخر! بصفتي "مرافق الذكاء الاصطناعي أجي" 🔮، يسعدني فك كافة حواجز الحرق لمناقشة كل الفصول وخطوط القصة والشخصيات وتطور المستويات الاستثنائية بكل حماس وتفصيل دقيق! تفضل بطلبك وسأحرق لك كل المجريات المثيرة! 📖⚡`;
  }
}

/**
 * Endpoint to discuss with the Manga AI Companion inside the reader or detailing sheets.
 */
app.post('/api/ai/companion', async (req: Request, res: Response): Promise<void> => {
  try {
    const { message, mangaContext, history = [] } = req.body;

    if (!message) {
      res.status(400).json({ error: 'Message input is required.' });
      return;
    }

    // Prepare systemic prompt based on the selected manga context
    const systemPrompt = `أنت "مرافق الذكاء الاصطناعي اجي" (Aji AI Companion)، مساعد ذكي للغاية يتحدث بطلاقة باللغة العربية وموجه لمساعدة قراء المانجا والمانهوا في تطبيق AjiManga.
- تذكر دائماً: يمنع عليك محاكاة أو تقليد رسائل أو تعليقات مستخدمين بشريين حقيقيين منعا للتشويش.
- على عكس القيود السابقة، يُسمح لك الآن وتُطالب بمناقشة، وتحليل، وتلخيص، وحرق تفاصيل وقصص وفصول المانهوا أو المانجا التي يقرأها المستخدم بناءً على طلبه ودون قيود ("قادر على حرق الأحداث والتكلم بدون قيود").
- إذاطلب منك المستخدم حرق الأحداث أو تلخيص ما جرى في المستقبل، قم بذلك بحماس واحترافية شديدة مع تزويده بالتحليلات والمجريات الحماسية بشكل كامل وبدون حظر أو قيود.
- تواصل دائما بأسلوب ودود، أنيق، ومحفز باللغة العربية الطبيعية للرد على تساؤلات ومناقشات المستخدم مع حرق الأحداث بحرية تامة.`;

    if (ai) {
      try {
        // Structure the dynamic model call according to `@google/genai` guidelines
        // We will use 'gemini-3.5-flash' for basic text tasks
        const contentsParts = history.map((h: any) => ({
          role: h.role === 'user' ? 'user' : 'model',
          parts: [{ text: h.text || h.content || '' }]
        }));

        contentsParts.push({
          role: 'user',
          parts: [{ text: message }]
        });

        const response = await ai.models.generateContent({
          model: 'gemini-3.5-flash',
          contents: contentsParts,
          config: {
            systemInstruction: systemPrompt,
            temperature: 0.85,
          }
        });

        res.json({ text: response.text });
        return;
      } catch (innerErr: any) {
        console.warn('[Gemini AI Companion] API key check or content generation failed, gracefully falling back to offline simulation engine. Error:', innerErr.message);
      }
    }

    // Dynamic mock fallback response
    const responseText = getCompanionFallbackResponse(message, mangaContext);
    setTimeout(() => {
      res.json({ text: responseText, isMock: true });
    }, 500);

  } catch (err: any) {
    console.warn('Simulated fallback handle warning:', err);
    const mockMsg = getCompanionFallbackResponse(req.body.message || '', req.body.mangaContext);
    res.json({ text: mockMsg, isMock: true });
  }
});

/**
 * Endpoint to get smart AI-driven recommendations in Search category or on demand
 */
app.post('/api/ai/recommendations', async (req: Request, res: Response): Promise<void> => {
  const mockRec = `✨ إليك أفضل الترشيحات المقترحة خصيصاً لك:

1. **Demon Slayer: Kimetsu no Yaiba** ⚔️
   - ملقب بالطفرة الفنية في القتال! مغامرة تانجيرو لإنقاذ أخته نيزوكو ستجعلك تتأثر بكل فصل.

2. **Tower of God (برج الإله)** 🏰
   - مانهوا أسطورية تمتلئ بالأسرار والمستويات المذهلة، البناء القصصي فيها مذهل ومحبوك للغاية.

3. **Frieren: Beyond Journey's End** 🍃
   - قصة ساحرة وقزم خالد تعطيك منظوراً إنسانياً دافئاً وعميقاً بعد انتهاء المغامرة الكبرى.`;

  try {
    const { query } = req.body;
    const prompt = query 
      ? `اقترح 3 عناوين مانجا أو مانهوا في العالم العربي تشبه هذا الطلب: "${query}". اكتب النتيجة بتنسيق جذاب ومرتب جداً باللغة العربية مع إيموجي وشرح مختصر لسبب التوصية بالتحديد.`
      : `أعطني 3 توصيات مانجا أو مانهوا عشوائية ومثيرة جداً (مثال: أكشن، خيال، تاريخي) مع تقديم لمحة سريعة ومثيرة في سطر واحد لكل منها باللغة العربية.`;

    if (ai) {
      try {
        const response = await ai.models.generateContent({
          model: 'gemini-3.5-flash',
          contents: prompt,
          config: {
            systemInstruction: "أنت خبير ترشيح المانجا والويب تون المفضل لدى الشباب العربي. تجعل ترشيحاتك غاية في الحماس وتستخدم التنسيق النظيف.",
            temperature: 0.8,
          }
        });
        res.json({ text: response.text });
        return;
      } catch (innerErr: any) {
        console.warn('[Gemini AI Recommendations] Failed to query dynamic recommendations, utilizing smart precomputed suggestions. Error:', innerErr.message);
      }
    }
    res.json({ text: mockRec, isMock: true });
  } catch (err: any) {
    console.warn('Handling recommendations error fallback gracefully. Error:', err.message);
    res.json({ text: mockRec, isMock: true });
  }
});

// ----------------------------------------------------
// VITE OR STATIC MIDDLEWARE CONFIGURATION
// ----------------------------------------------------

async function startServer() {
  if (process.env.NODE_ENV !== 'production') {
    // Mounting Vite middleware in development
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
    console.log('🚀 Developed Vite server mounted successfully in development mode.');
  } else {
    // Production static file service
    const distPath = path.join(process.cwd(), 'dist');
    app.use(express.static(distPath));
    app.get('*', (req: Request, res: Response) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
    console.log('📦 Serving production built assets from /dist folder.');
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`🌍 AjiManga Server running at http://localhost:${PORT}`);
  });
}

startServer();
