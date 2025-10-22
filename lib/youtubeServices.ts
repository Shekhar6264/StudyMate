// lib/youtubeService.ts
const YOUTUBE_API_KEY = process.env.YOUTUBE_API_KEY;
const YOUTUBE_API_URL = 'https://www.googleapis.com/youtube/v3/search';
const YOUTUBE_VIDEOS_URL = 'https://www.googleapis.com/youtube/v3/videos';

export interface YouTubeResource {
  id: string;
  title: string;
  description: string;
  thumbnail: string;
  url: string;
  channel: string;
  duration?: string;
  viewCount?: string;
  publishedAt?: string;
  difficulty?: 'Beginner' | 'Intermediate' | 'Advanced';
  category?: string;
  language?: string;
}

// Main search function
export const searchEducationalVideos = async (query: string): Promise<YouTubeResource[]> => {
  try {
    console.log('🔍 Searching for:', query);

    if (!YOUTUBE_API_KEY) {
      console.error('❌ YouTube API key not found');
      return getEnhancedFallbackResources(query);
    }

    const searchStrategies = [
      `${query} tutorial full course`,
      `${query} lectures university`,
      `${query} crash course`,
      `${query} for beginners`,
      `${query} advanced concepts`,
      `${query} examples projects`,
      `${query} problems solutions`,
      `${query} exam preparation`,
    ];

    let allResults: YouTubeResource[] = [];
    const seenVideoIds = new Set<string>();

    // Search with multiple strategies
    for (const searchQuery of searchStrategies) {
      if (allResults.length >= 20) break;

      try {
        const searchUrl = `${YOUTUBE_API_URL}?part=snippet&type=video&videoEmbeddable=true&maxResults=10&q=${encodeURIComponent(searchQuery)}&key=${YOUTUBE_API_KEY}`;
        const response = await fetch(searchUrl);

        if (response.ok) {
          const data = await response.json();
          const newResults: YouTubeResource[] = data.items
            .filter((item: any) => !seenVideoIds.has(item.id.videoId))
            .map((item: any) => {
              seenVideoIds.add(item.id.videoId);
              return {
                id: item.id.videoId,
                title: item.snippet.title,
                description: cleanDescription(item.snippet.description),
                thumbnail: item.snippet.thumbnails.medium?.url || item.snippet.thumbnails.default.url,
                url: `https://www.youtube.com/watch?v=${item.id.videoId}`,
                channel: item.snippet.channelTitle,
                publishedAt: item.snippet.publishedAt,
                difficulty: estimateDifficulty(item.snippet.title, item.snippet.description),
                category: detectCategory(item.snippet.title, query),
                language: 'English'
              };
            });

          allResults.push(...newResults);

          // Fetch extra video details for live validation
          const ids = newResults.map(v => v.id).join(',');
          const detailsRes = await fetch(`${YOUTUBE_VIDEOS_URL}?part=contentDetails,statistics&id=${ids}&key=${YOUTUBE_API_KEY}`);
          if (detailsRes.ok) {
            const detailsData = await detailsRes.json();
            detailsData.items.forEach((item: any) => {
              const video = allResults.find(v => v.id === item.id);
              if (video) {
                video.duration = item.contentDetails.duration;
                video.viewCount = item.statistics.viewCount;
              }
            });
          }
        }
      } catch (error) {
        console.warn('⚠️ Search failed for query:', searchQuery);
      }
    }

    // Remove duplicates and limit results
    const uniqueResults = removeDuplicates(allResults);

    if (uniqueResults.length === 0) {
      console.log('🎯 No live videos found, using fallback');
      return getEnhancedFallbackResources(query);
    }

    console.log('🎯 Returning', uniqueResults.length, 'videos');
    return uniqueResults.slice(0, 15);

  } catch (error) {
    console.error('🚨 YouTube API error:', error);
    return getEnhancedFallbackResources(query);
  }
};

// --------------------- Helper Functions ---------------------
const cleanDescription = (description: string): string => {
  if (!description) return 'Educational content for learning this topic';
  return description.replace(/\n\s*\n/g, '\n').substring(0, 200).trim() + (description.length > 200 ? '...' : '');
};

const estimateDifficulty = (title: string, description: string): 'Beginner' | 'Intermediate' | 'Advanced' => {
  const text = (title + ' ' + description).toLowerCase();
  if (text.includes('beginner') || text.includes('basic') || text.includes('introduction')) return 'Beginner';
  if (text.includes('advanced') || text.includes('expert') || text.includes('master')) return 'Advanced';
  if (text.includes('intermediate') || text.includes('complete guide')) return 'Intermediate';
  return 'Beginner';
};

const detectCategory = (title: string, query: string): string => {
  const lowerTitle = title.toLowerCase();
  if (lowerTitle.includes('crash course') || lowerTitle.includes('full course')) return 'Comprehensive Course';
  if (lowerTitle.includes('tutorial') || lowerTitle.includes('guide')) return 'Tutorial';
  if (lowerTitle.includes('lecture') || lowerTitle.includes('university')) return 'Academic Lecture';
  if (lowerTitle.includes('project') || lowerTitle.includes('build')) return 'Project-based';
  return 'Educational Content';
};

const removeDuplicates = (results: YouTubeResource[]): YouTubeResource[] => {
  const seen = new Set<string>();
  return results.filter(result => {
    if (seen.has(result.id)) return false;
    seen.add(result.id);
    return true;
  });
};

// --------------------- Fallback Resources ---------------------
const getEnhancedFallbackResources = (query: string): YouTubeResource[] => {
  // (Keep your previous fallback content here)
  // Only used if no live videos are found
  return [
    {
      id: 'generic1',
      title: `Learn ${query} - Complete Guide`,
      description: `Comprehensive educational content about ${query}. Perfect for students and learners.`,
      thumbnail: 'https://i.ytimg.com/vi/HfACrKJ_Y2w/mqdefault.jpg',
      url: 'https://www.youtube.com/results?search_query=' + encodeURIComponent(query + ' tutorial'),
      channel: 'Various Educators',
      difficulty: 'Beginner',
      category: 'Educational Content'
    }
  ];
};
