// app/api/rss/route.ts
import { NextResponse } from "next/server";
import Parser from "rss-parser";

// In-memory cache to avoid hitting NASA servers too frequently
let cachedData: any[] = [];
let lastFetchTime = 0;
const CACHE_DURATION = 10 * 60 * 1000; // 10 minutes in milliseconds

type CustomFeed = {
  title: string;
  link: string;
  contentSnippet?: string;
  content?: string;
  pubDate?: string;
  categories?: string[];
  enclosure?: {
    url?: string;
  };
};

type CustomItem = CustomFeed & {
  'media:content'?: {
    $: {
      url: string;
    };
  };
};

export async function GET() {
  // Check if we have cached data that's still fresh
  const now = Date.now();
  if (cachedData.length > 0 && (now - lastFetchTime) < CACHE_DURATION) {
    console.log('Returning cached NASA data');
    return NextResponse.json(cachedData);
  }

  console.log('Fetching fresh NASA data from RSS feeds');

  const parser = new Parser<{}, CustomItem>({
    customFields: {
      item: [
        ['media:content', 'media:content'],
      ],
    },
  });

  // NASA RSS Feeds - comprehensive list
  const feeds = [
    {
      url: "https://www.nasa.gov/rss/dyn/breaking_news.rss",
      category: "Breaking News",
      priority: 1
    },
    {
      url: "https://www.nasa.gov/rss/dyn/lg_image_of_the_day.rss",
      category: "Image of the Day",
      priority: 2
    },
    {
      url: "https://www.nasa.gov/rss/dyn/mission_pages/kepler/news/kepler-newsandfeatures-RSS.rss",
      category: "Space Exploration",
      priority: 3
    },
    {
      url: "https://www.nasa.gov/rss/dyn/educationnews.rss",
      category: "Education",
      priority: 4
    },
    {
      url: "https://www.nasa.gov/rss/dyn/shuttle_station.rss",
      category: "Human Spaceflight",
      priority: 2
    },
    {
      url: "https://www.nasa.gov/rss/dyn/earth.rss",
      category: "Earth Science",
      priority: 3
    },
    {
      url: "https://www.nasa.gov/rss/dyn/solar_system.rss",
      category: "Planetary Science",
      priority: 3
    },
    {
      url: "https://www.nasa.gov/rss/dyn/universe.rss",
      category: "Space Exploration",
      priority: 3
    },
    {
      url: "https://www.nasa.gov/rss/dyn/aeronautics.rss",
      category: "Technology",
      priority: 4
    },
  ];

  try {
    const results = await Promise.allSettled(
      feeds.map(async (feedConfig) => {
        try {
          const feed = await parser.parseURL(feedConfig.url);
          
          return (feed.items || []).slice(0, 10).map((item, i) => {
            // Extract image URL from various sources
            let imageUrl = item.enclosure?.url;
            if (!imageUrl && item['media:content']) {
              imageUrl = item['media:content'].$?.url;
            }
            
            // Clean and extract description
            let description = item.contentSnippet || item.content || "No description available.";
            description = description
              .replace(/<[^>]*>/g, '') // Remove HTML tags
              .replace(/\s+/g, ' ') // Normalize whitespace
              .trim()
              .substring(0, 500); // Limit length

            // Extract tags from categories or generate from title
            const tags = item.categories && item.categories.length > 0
              ? item.categories.slice(0, 5)
              : generateTagsFromTitle(item.title || "");

            return {
              id: `${feedConfig.url}-${i}-${Date.now()}`,
              title: item.title || "Untitled",
              source: feed.title || "NASA",
              date: item.pubDate ? formatDate(item.pubDate) : new Date().toISOString().split('T')[0],
              year: item.pubDate ? new Date(item.pubDate).getFullYear() : new Date().getFullYear(),
              category: feedConfig.category,
              description: description,
              link: item.link || "https://www.nasa.gov/",
              tags: tags,
              imageUrl: imageUrl,
              priority: feedConfig.priority
            };
          });
        } catch (error) {
          console.error(`Error fetching feed ${feedConfig.url}:`, error);
          return [];
        }
      })
    );

    // Flatten results and filter out failed fetches
    const allPublications = results
      .filter((result): result is PromiseFulfilledResult<any[]> => result.status === 'fulfilled')
      .flatMap(result => result.value)
      .filter(Boolean);

    // Sort by priority and date
    allPublications.sort((a, b) => {
      if (a.priority !== b.priority) {
        return a.priority - b.priority;
      }
      return new Date(b.date).getTime() - new Date(a.date).getTime();
    });

    // Remove duplicates based on title similarity
    const uniquePublications = removeDuplicates(allPublications);

    // Cache the results
    cachedData = uniquePublications.slice(0, 50);
    lastFetchTime = Date.now();

    return NextResponse.json(cachedData);
  } catch (err) {
    console.error("RSS fetch error:", err);
    return NextResponse.json(
      { error: "Failed to fetch RSS feeds", details: err instanceof Error ? err.message : "Unknown error" },
      { status: 500 }
    );
  }
}

// Helper function to format date consistently
function formatDate(dateString: string): string {
  try {
    const date = new Date(dateString);
    return date.toISOString().split('T')[0];
  } catch {
    return new Date().toISOString().split('T')[0];
  }
}

// Helper function to generate tags from title
function generateTagsFromTitle(title: string): string[] {
  const keywords = [
    "NASA", "Space", "Mars", "Moon", "ISS", "Hubble", "JWST", "Artemis",
    "Satellite", "Astronaut", "Launch", "Mission", "Research", "Discovery",
    "Planet", "Star", "Galaxy", "Telescope", "Rover", "Earth", "Climate"
  ];

  const tags = keywords.filter(keyword => 
    title.toLowerCase().includes(keyword.toLowerCase())
  );

  return tags.length > 0 ? tags.slice(0, 4) : ["NASA", "Space"];
}

// Helper function to remove duplicate publications
function removeDuplicates(publications: any[]): any[] {
  const seen = new Map<string, any>();
  
  for (const pub of publications) {
    // Create a normalized key from title (first 50 chars, lowercase, no special chars)
    const key = pub.title
      .toLowerCase()
      .substring(0, 50)
      .replace(/[^a-z0-9]/g, '');
    
    if (!seen.has(key)) {
      seen.set(key, pub);
    }
  }
  
  return Array.from(seen.values());
}